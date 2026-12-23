import { getColor } from "colorthief"
import { useEffect, useRef, useState } from "react"

import { normalizeHex } from "../utils/common"
import { hexToOklch, hueTurn } from "../components/Gradient/color"

const CACHE_MAX = 200
const colorCache = new Map()

const cacheGet = (key) => {
    if (!colorCache.has(key)) return undefined
    const value = colorCache.get(key)
    colorCache.delete(key)
    colorCache.set(key, value)
    return value
}

const cacheSet = (key, value) => {
    if (colorCache.size >= CACHE_MAX) {
        const firstKey = colorCache.keys().next().value
        colorCache.delete(firstKey)
    }
    colorCache.set(key, value)
}

let workerInstance = null
let workerSeq = 0
const workerPending = new Map()

const getWorker = () => {
    if (workerInstance !== null) return workerInstance || null
    if (typeof Worker === "undefined") {
        workerInstance = false
        return null
    }
    try {
        const worker = new Worker(
            new URL("./accentColorWorker.js", import.meta.url),
            { type: "module" }
        )
        worker.onmessage = (e) => {
            const { id, hex, error } = e.data
            const pending = workerPending.get(id)
            if (!pending) return
            workerPending.delete(id)
            if (error) pending.reject(new Error(error))
            else pending.resolve(hex)
        }
        worker.onerror = (err) => {
            for (const { reject } of workerPending.values()) reject(err)
            workerPending.clear()
        }
        workerInstance = worker
        return worker
    } catch {
        workerInstance = false
        return null
    }
}

const extractViaWorker = (bitmap, quality) => {
    const worker = getWorker()
    if (!worker) return null
    const id = ++workerSeq
    return new Promise((resolve, reject) => {
        workerPending.set(id, { resolve, reject })
        worker.postMessage({ id, bitmap, quality }, [bitmap])
    })
}

const extractFromBlobMainThread = async (blob, quality) => {
    const url = URL.createObjectURL(blob)
    try {
        const img = new Image()
        img.crossOrigin = "anonymous"
        img.decoding = "async"
        img.src = url
        await new Promise((resolve, reject) => {
            img.onload = resolve
            img.onerror = reject
        })
        const color = await getColor(img, { quality })
        return color.hex()
    } finally {
        URL.revokeObjectURL(url)
    }
}

// A logo's brand color is its most vivid hue, not its most frequent paint:
// many draw a white glyph or a black disc more often than the color itself.
// A gradient counts by its middle stops: a multi-hue sweep reads as its
// center, not its ends. Near-white and near-black paints are skipped.
// Logos shade that hue light to dark, so of the paints close to the most
// vivid one the mid-tone wins. A logo with no vivid paint at all falls back
// to its most frequent one.
const VIVID_CHROMA = 0.04
const MIN_L = 0.2
const MAX_L = 0.95
const SAME_HUE = 20
const SAME_CHROMA = 0.7
const MID_L = 0.65

const attr = (tag, name) =>
    tag.match(new RegExp(`\\s${name}=(?:"|')([^"']+)(?:"|')`))?.[1]

const parseOffset = (value = "0") =>
    value.endsWith("%") ? parseFloat(value) / 100 : parseFloat(value)

// The stops of each gradient that sit closest to its middle
const middleStops = (text) =>
    text
        .matchAll(/<(linear|radial)Gradient[\s\S]*?<\/\1Gradient>/g)
        .flatMap(([gradient]) => {
            const stops = gradient
                .matchAll(/<stop\b[^>]*>/g)
                .map(([tag]) => ({
                    color: attr(tag, "stop-color"),
                    gap: Math.abs(parseOffset(attr(tag, "offset")) - 0.5),
                }))
                .filter(({ color }) => color)
                .toArray()
            const closest = Math.min(...stops.map(({ gap }) => gap))
            return stops
                .filter(({ gap }) => gap - closest < 0.01)
                .map(({ color }) => color)
        })

const extractSvgAccent = (text) => {
    const paints = [
        ...text
            .matchAll(/(?:fill|stroke)=(?:"|')([^"']+)(?:"|')/g)
            .map((m) => m[1]),
        ...middleStops(text),
    ]
        .filter(
            (c) => c !== "none" && c !== "currentColor" && !c.startsWith("url(")
        )
        .map(normalizeHex)

    if (!paints.length) return null

    const vivid = paints
        .map((hex) => {
            const [l, c, h] = hexToOklch(hex)
            return { hex, l, c, h }
        })
        .filter(({ l, c }) => l >= MIN_L && l <= MAX_L && c >= VIVID_CHROMA)
        .toSorted((a, b) => b.c - a.c)
    if (vivid.length) {
        const [top] = vivid
        return vivid
            .filter(
                ({ c, h }) =>
                    c >= top.c * SAME_CHROMA &&
                    Math.abs(hueTurn(h, top.h)) <= SAME_HUE
            )
            .toSorted(
                (a, b) => Math.abs(a.l - MID_L) - Math.abs(b.l - MID_L)
            )[0].hex
    }

    const freq = {}
    paints.forEach((c) => (freq[c] = (freq[c] || 0) + 1))
    return Object.entries(freq).toSorted((a, b) => b[1] - a[1])[0][0]
}

export async function getAccentHex(source, quality = 10) {
    const cacheKey = `${source}_${quality}`
    const cached = cacheGet(cacheKey)
    if (cached) return cached

    let blob, mime
    if (source instanceof Blob) {
        blob = source
        mime = blob.type
    } else {
        const resp = await fetch(source, { mode: "cors" })
        blob = await resp.blob()
        mime = resp.headers.get("content-type") || ""
    }

    const isSvg =
        mime.includes("svg") ||
        (typeof source === "string" && source.endsWith(".svg"))

    if (isSvg) {
        const text = await blob.text()
        const accent = extractSvgAccent(text)
        if (accent) {
            cacheSet(cacheKey, accent)
            return accent
        }
    }

    if (typeof createImageBitmap === "function" && getWorker()) {
        try {
            const bitmap = await createImageBitmap(blob)
            const hex = await extractViaWorker(bitmap, quality)
            if (hex) {
                cacheSet(cacheKey, hex)
                return hex
            }
        } catch {
            // fall through to main-thread path
        }
    }

    const hex = await extractFromBlobMainThread(blob, quality)
    cacheSet(cacheKey, hex)
    return hex
}

export function useAccentColor(src, quality = 10) {
    const [hex, setHex] = useState(null)

    useEffect(() => {
        if (!src) {
            setHex(null)
            return
        }

        let canceled = false
        setHex(null)

        getAccentHex(src, quality)
            .then((c) => !canceled && setHex(c))
            .catch(() => !canceled && setHex(null))

        return () => {
            canceled = true
        }
    }, [src, quality])

    return src ? hex : null
}

export function useAccentColorLazy(src, quality = 10, options = {}) {
    const [hex, setHex] = useState(null)
    const [isVisible, setIsVisible] = useState(false)
    const elementRef = useRef(null)

    const { rootMargin = "50px", threshold = 0.01 } = options

    useEffect(() => {
        const node = elementRef.current
        if (!src || !node) return

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        setIsVisible(true)
                        observer.unobserve(entry.target)
                    }
                })
            },
            { rootMargin, threshold }
        )

        observer.observe(node)

        return () => {
            observer.unobserve(node)
        }
    }, [src, rootMargin, threshold])

    useEffect(() => {
        if (!src || !isVisible) {
            setHex(null)
            return
        }

        let canceled = false
        getAccentHex(src, quality)
            .then((c) => !canceled && setHex(c))
            .catch(() => !canceled && setHex(null))

        return () => {
            canceled = true
        }
    }, [src, quality, isVisible])

    const cached = src ? colorCache.get(`${src}_${quality}`) : undefined

    return { hex: src ? (hex ?? cached ?? null) : null, ref: elementRef }
}

import { useSyncExternalStore } from "react"

import { openQuoteStream } from "./tradingViewQuotes"

// TradingView's screener (`scanner.tradingview.com/<market>/scan`) defines a
// row universe in open-CORS requests; with `stream` on, live prices then
// arrive over the quote websocket and are flushed into the snapshot at most
// once per FLUSH_INTERVAL. Every market gets its own module-level store,
// shared by all subscribed screens; the snapshot persists between mounts so
// revisits paint instantly.
const SCAN_BASE = "https://scanner.tradingview.com"
const FLUSH_INTERVAL = 1_000
const IDLE_TEARDOWN = 30_000

// One screener request; resolves to its `{ s, d }` rows. No Content-Type
// header on purpose: the scanner's preflight rejects it, while a bare POST
// is a CORS simple request and the server parses the JSON body regardless.
export const scan = async (market, body) => {
    const response = await fetch(`${SCAN_BASE}/${market}/scan`, {
        method: "POST",
        body: JSON.stringify(body),
    })
    const { data } = await response.json()
    return data
}

const sameValue = (a, b) =>
    Array.isArray(a) && Array.isArray(b)
        ? a.length === b.length && a.every((item, i) => item === b[i])
        : Object.is(a, b)

const sameRow = (a, b) => {
    const keys = Object.keys(a)
    return (
        keys.length === Object.keys(b).length &&
        keys.every((key) => sameValue(a[key], b[key]))
    )
}

// `request` may be a function for time-dependent filters (date ranges);
// `mapRows` turns the scanner's `{ s, d }` rows into screen rows, which
// carry `quoteSymbol` when streamed. Feeds that join several requests pass
// `load` (async, resolves to screen rows) instead. Streamed `lp` / `chp`
// land on the CoinGecko field names the screens already consume.
export const createScannerStore = ({
    market,
    request,
    mapRows,
    load = async () =>
        mapRows(
            await scan(
                market,
                typeof request === "function" ? request() : request
            )
        ),
    interval = 60_000,
    stream: streamed = false,
}) => {
    let snapshot = { assets: null, updatedAt: null, error: null }
    let base = null // last scanner rows, before websocket ticks
    let baseAt = 0 // timestamp of the current scanner snapshot
    const ticks = new Map() // quoteSymbol -> latest streamed fields + `at`
    const subscribers = new Set()
    let scannerTimer = null
    let flushTimer = null
    let teardownTimer = null
    let stream = null
    let streamKey = ""
    let dirty = false

    const notify = () => subscribers.forEach((listener) => listener())

    // Live ticks win over scanner closes only while fresher than the current
    // snapshot: after an outage, or once a symbol goes quiet, the scanner
    // wins again until the symbol ticks anew.
    const applyTick = (row) => {
        const tick = ticks.get(row.quoteSymbol)
        if (!tick || tick.at < baseAt) return row
        return {
            ...row,
            current_price: tick.lp ?? row.current_price,
            price_change_percentage_24h:
                tick.chp ?? row.price_change_percentage_24h,
        }
    }

    const applyTicks = (rows, previous) => {
        const previousBySymbol = new Map(
            previous?.map((row) => [row.quoteSymbol, row])
        )
        let changed = rows.length !== previous?.length
        const next = rows.map((row, i) => {
            const fresh = applyTick(row)
            const prior = previousBySymbol.get(row.quoteSymbol)
            if (prior && sameRow(prior, fresh)) {
                if (previous[i] !== prior) changed = true
                return prior
            }
            changed = true
            return fresh
        })
        return changed ? next : previous
    }

    const onTick = (name, values) => {
        ticks.set(name, { ...ticks.get(name), ...values, at: Date.now() })
        dirty = true
    }

    // (Re)subscribe the quote stream when the universe actually changes.
    const ensureStream = () => {
        const key = base.map((row) => row.quoteSymbol).join(",")
        if (key === streamKey) return
        stream?.close()
        stream = openQuoteStream({
            symbols: base.map((row) => row.quoteSymbol),
            fields: ["lp", "chp"],
            onTick,
        })
        streamKey = key
    }

    const publish = () => {
        const assets = streamed ? applyTicks(base, snapshot.assets) : base
        if (assets === snapshot.assets) return
        snapshot = { assets, updatedAt: new Date(), error: null }
        notify()
    }

    const flush = () => {
        if (!dirty || !base) return
        dirty = false
        publish()
    }

    const refresh = async () => {
        try {
            const rows = await load()
            if (!scannerTimer) return
            base = rows
            baseAt = Date.now()
            if (streamed) ensureStream()
            publish()
        } catch (error) {
            // Keep serving the last good snapshot; surface the error only
            // when there is no data at all.
            if (!snapshot.assets) {
                snapshot = { assets: null, updatedAt: null, error }
                notify()
            }
        }
    }

    const teardown = () => {
        teardownTimer = null
        clearInterval(scannerTimer)
        clearInterval(flushTimer)
        scannerTimer = null
        flushTimer = null
        stream?.close()
        stream = null
        streamKey = ""
        ticks.clear() // drop the stale price cache; next mount refetches
    }

    const subscribe = (listener) => {
        subscribers.add(listener)
        clearTimeout(teardownTimer)
        teardownTimer = null
        if (!scannerTimer) {
            refresh()
            scannerTimer = setInterval(refresh, interval)
            if (streamed) flushTimer = setInterval(flush, FLUSH_INTERVAL)
        }
        return () => {
            subscribers.delete(listener)
            if (subscribers.size) return
            teardownTimer = setTimeout(teardown, IDLE_TEARDOWN)
        }
    }

    const getSnapshot = () => snapshot

    // `assets` stays null until the first response so screens can render
    // their skeleton in place.
    return function useScannerStore() {
        return useSyncExternalStore(subscribe, getSnapshot)
    }
}

// Icon URLs derive from the scanner's own `logoid` — never guessed from the
// ticker (HYPE != XTVCHYPE).
const LOGO_BASE = "https://s3-symbol-logo.tradingview.com"
export const logoUrl = (logoid) =>
    logoid ? `${LOGO_BASE}/${logoid}--big.svg` : null

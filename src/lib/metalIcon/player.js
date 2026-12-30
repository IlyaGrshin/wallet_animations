// Runs one icon on a canvas. Plain browser APIs, no framework.
import { attachGesture } from "./gesture"
import { createLoop } from "./loop"
import { getMotion } from "./motions"
import { toPose } from "./pose"
import { CANVAS, FRAME, drawIcon, getIcon } from "./renderer"
import { createSprings } from "./spring"

const MAX_PIXEL_RATIO = 3

/**
 * A tap plays the motion, a drag turns the icon and a flick lets it spin on.
 * The canvas stays blank until the first `update`. It has to sit in a button,
 * which takes the taps, and to be styled CANVAS / FRAME times the icon size.
 * @example
 * const player = createPlayer(canvas)
 * player.update({ icon: lock, autoPlay: true })
 * player.play()
 * player.destroy()
 */
export const createPlayer = (canvas) => {
    const ctx = canvas.getContext("2d")
    const springs = createSprings()
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")

    let icon = null
    let mode = "signature"
    let loop = null
    let frame = 0
    let previous = 0
    let isVisible = true
    // Stays blank until it is on screen, so it never shows before it enters.
    let isWaiting = false

    const isLoop = () => mode === "loop" && !motionQuery.matches

    const draw = () => {
        const pose = loop.addDrift(toPose(icon, springs.snapshot()))
        drawIcon(ctx, getIcon(icon), pose)
        // On the element: canvas alpha would let the layers show through.
        canvas.style.opacity = Math.min(1, pose.opacity ?? 1)
    }
    const tick = (now) => {
        const elapsed = (now - previous) / 1000
        const isLooping = loop.advance(elapsed, gesture.isDragging())
        // A loop never rests by itself, so it stops while out of view.
        const isMoving = springs.advance(elapsed) || isLooping
        previous = now
        draw()
        frame = isMoving && isVisible ? requestAnimationFrame(tick) : 0
    }
    const wake = () => {
        if (frame || !icon || !isVisible || isWaiting) return
        previous = performance.now()
        frame = requestAnimationFrame(tick)
    }

    const play = () => {
        if (!icon) return
        if (isLoop()) loop.play()
        else springs.play(getMotion(icon, mode, motionQuery.matches))
        wake()
    }
    const enter = () => {
        isWaiting = false
        loop.postpone()
        springs.play(getMotion(icon, "entrance", motionQuery.matches))
        draw()
    }

    /** Takes new options without cutting a motion that is running. */
    const update = (options) => {
        const { size = FRAME, autoPlay = false } = options
        if (!icon) isWaiting = autoPlay
        if (icon !== options.icon) {
            icon = options.icon
            loop = createLoop(icon, springs)
        }
        mode = options.mode ?? "signature"
        loop.toggle(isLoop())

        const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)
        const pixels = Math.round(size * (CANVAS / FRAME) * ratio)
        if (canvas.width !== pixels || canvas.height !== pixels) {
            canvas.width = pixels
            canvas.height = pixels
        }
        if (!isWaiting) draw()
        wake()
    }

    const onMotionChange = () => {
        if (!icon) return
        if (motionQuery.matches) {
            springs.reset()
            // A new one, as the old one would take a while to stop floating.
            loop = createLoop(icon, springs)
            if (!isWaiting) draw()
        }
        loop.toggle(isLoop())
        wake()
    }

    const gesture = attachGesture({
        canvas,
        springs,
        wake,
        shouldReduceMotion: () => motionQuery.matches,
        onTap: play,
    })
    const observer = new IntersectionObserver((entries) => {
        isVisible = entries.at(-1).isIntersecting
        if (isVisible && isWaiting) enter()
        wake()
    })
    observer.observe(canvas)
    motionQuery.addEventListener("change", onMotionChange)

    const destroy = () => {
        gesture.detach()
        observer.disconnect()
        motionQuery.removeEventListener("change", onMotionChange)
        cancelAnimationFrame(frame)
    }

    return { play, update, destroy }
}

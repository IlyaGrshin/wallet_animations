import { spring } from "./spring"

const TAP_SLOP = 6
const DEGREES_PER_PIXEL = 0.6
const MAX_PITCH = 50
const MAX_SPEED = 1800
// Seconds of the current speed a flick is expected to travel.
const PROJECTION = 0.3
// Only the last moments before release count as a flick.
const VELOCITY_WINDOW = 80
// A click this soon after a drag, in ms, is the end of that drag.
const CLICK_WINDOW = 50
const RELEASE = spring(0.8, 0.3)
const HELD = spring(0.12)

const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value))

/**
 * Lets a finger turn the icon, with taps passed on to `onTap`. Returns
 * `isDragging()` and `detach()`.
 */
export const attachGesture = ({
    canvas,
    springs,
    wake,
    shouldReduceMotion,
    onTap,
}) => {
    const button = canvas.parentElement
    let gesture = null
    let draggedAt = -Infinity

    // Drives the value itself, the spring only holds it in place.
    const hold = (key, value) =>
        Object.assign(springs.get(key), {
            value,
            target: value,
            velocity: 0,
            spring: HELD,
        })

    const onPointerDown = (event) => {
        if (gesture || !event.isPrimary) return
        // These open the context menu, which can swallow the release.
        if (event.button !== 0 || event.ctrlKey) return
        // A sheet around the icon must not follow the finger as well.
        event.stopPropagation()
        canvas.setPointerCapture(event.pointerId)
        gesture = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            samples: [],
        }
    }

    const onPointerMove = (event) => {
        if (event.pointerId !== gesture?.id) return
        // The release got lost.
        if (!event.buttons) return onPointerEnd(event)
        const { clientX, clientY, timeStamp } = event
        if (!gesture.isDragging) {
            const distance = Math.hypot(
                clientX - gesture.x,
                clientY - gesture.y
            )
            if (distance <= TAP_SLOP) return
            // Take over from here, so passing the slop does not make a jump.
            springs.release()
            Object.assign(gesture, {
                isDragging: true,
                x: clientX,
                y: clientY,
                yaw: springs.read("yaw"),
                pitch: springs.read("pitch"),
            })
        }
        const yaw = gesture.yaw + (clientX - gesture.x) * DEGREES_PER_PIXEL
        const pitch = clamp(
            gesture.pitch - (clientY - gesture.y) * DEGREES_PER_PIXEL,
            MAX_PITCH
        )
        hold("yaw", yaw)
        hold("pitch", pitch)
        gesture.samples.push({ yaw, pitch, time: timeStamp })
        wake()
    }

    const onPointerEnd = (event) => {
        if (event.pointerId !== gesture?.id) return
        const { isDragging, samples } = gesture
        gesture = null
        if (!isDragging) return
        draggedAt = event.timeStamp

        const recent = samples.filter(
            ({ time }) => event.timeStamp - time < VELOCITY_WINDOW
        )
        const first = recent[0]
        const last = recent.at(-1)
        // Only a real release throws it: a scroll that takes over does not.
        const isFlick = event.type === "pointerup" && first
        const seconds = isFlick ? (last.time - first.time) / 1000 : 0
        const speed = (key) =>
            seconds > 0
                ? clamp((last[key] - first[key]) / seconds, MAX_SPEED)
                : 0

        const yaw = springs.get("yaw")
        const velocity = speed("yaw")
        // Land on the full turn the flick was heading for.
        const landing = yaw.value + velocity * PROJECTION
        const target = Math.round(landing / 360) * 360
        Object.assign(yaw, { period: 360, target, velocity, spring: RELEASE })
        Object.assign(springs.get("pitch"), {
            target: 0,
            velocity: speed("pitch"),
            spring: RELEASE,
        })
        if (shouldReduceMotion()) {
            hold("yaw", 0)
            hold("pitch", 0)
        }
        wake()
    }

    // The click that follows a drag must not start a motion.
    const onClick = (event) => {
        if (event.timeStamp - draggedAt > CLICK_WINDOW) onTap()
    }

    const listeners = [
        [canvas, "pointerdown", onPointerDown],
        [canvas, "pointermove", onPointerMove],
        [canvas, "pointerup", onPointerEnd],
        [canvas, "pointercancel", onPointerEnd],
        [canvas, "lostpointercapture", onPointerEnd],
        [button, "click", onClick],
    ]
    for (const [target, type, fn] of listeners)
        target.addEventListener(type, fn)

    return {
        isDragging: () => Boolean(gesture?.isDragging),
        detach: () => {
            for (const [target, type, fn] of listeners) {
                target.removeEventListener(type, fn)
            }
        },
    }
}

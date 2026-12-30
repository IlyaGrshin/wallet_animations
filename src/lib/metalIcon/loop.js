import { isWipe } from "./motions"
import { spring } from "./spring"

// Seconds from one start of the motion to the next.
const PERIOD = 2.6
// The drift takes two motions to come around, so repeats do not look the same.
const DRIFT = (Math.PI * 2) / (PERIOD * 2)
// Seconds the drift takes to fade in and out.
const FADE = 0.6

const RETRACT = spring(0.3)
const RETRACT_TIME = 0.28

// Played once, a drawn line starts from nothing. On repeat it is still there,
// so the pen takes it back first.
const forRepeat = (steps) => {
    if (!steps.some(isWipe)) return steps
    return steps.map((step) =>
        isWipe(step)
            ? { ...step, action: "to", spring: RETRACT }
            : { ...step, at: (step.at ?? 0) + RETRACT_TIME }
    )
}

const phaseOf = (name) =>
    ([...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) * 0.618) % 1

/** Repeats the signature motion of an icon and lets it float in between. */
export const createLoop = ({ name, signature }, springs) => {
    const steps = forRepeat(signature)
    // Spread the icons over the period, so a grid does not move in unison.
    const phase = phaseOf(name)
    let isOn = false
    let untilNext = 0
    let time = phase * PERIOD * 2
    let strength = 0

    const play = () => {
        untilNext = PERIOD
        springs.play(steps)
    }

    return {
        play,
        /** Leaves a full pause before the next repeat. */
        postpone: () => {
            untilNext = PERIOD
        },
        toggle: (next) => {
            if (next && !isOn) untilNext = 0.2 + phase * PERIOD
            isOn = next
        },
        /** Returns false once the loop is off and the drift has faded out. */
        advance: (elapsed, isHeld) => {
            // The same cap as the springs: a pause must not make it jump.
            const frame = Math.min(elapsed, 1 / 15)
            const change = frame / FADE
            time += frame
            strength =
                isOn && !isHeld
                    ? Math.min(1, strength + change)
                    : Math.max(0, strength - change)
            if (isHeld) untilNext = PERIOD
            else untilNext -= frame
            if (isOn && untilNext <= 0) play()
            return isOn || strength > 0
        },
        addDrift: (pose) => {
            if (!strength) return pose
            const ease = strength * strength * (3 - 2 * strength)
            const angle = time * DRIFT
            return {
                ...pose,
                yaw: (pose.yaw ?? 0) + Math.sin(angle) * 9 * ease,
                pitch: (pose.pitch ?? 0) + Math.cos(angle) * 4 * ease,
                y: (pose.y ?? 0) + Math.sin(angle * 2) * 1.5 * ease,
            }
        },
    }
}

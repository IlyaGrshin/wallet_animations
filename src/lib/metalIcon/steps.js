// The vocabulary motions are written in: springs with a character and steps
// for `createSprings().play`.
import { SMOOTH, spring } from "./spring"

export const TURN = spring(0.68)
export const SPIN = spring(0.75, 0.2)
export const SWAY = spring(0.6, 0.45)
export const SHAKE = spring(0.26, 0.75)

const step =
    (action) =>
    (key, value, springOptions = SMOOTH, at = 0) => ({
        action,
        key,
        value,
        spring: springOptions,
        at,
    })

export const to = step("to") // move there and stay
export const nudge = step("nudge") // push out to a peak, the spring brings it back
export const spin = step("spin") // add a turn that ends looking the same
export const rest = (key, spring, at) => ({ action: "rest", key, spring, at })
export const set = (key, value, at) => ({ action: "set", key, value, at })
export const glint = (at = 0, duration = 0.8) => ({
    action: "tween",
    key: "glint",
    duration,
    at,
})
// A pen draws the outline from one end to the other.
export const write = (piece, duration, at) => [
    set(`${piece}.draw`, 0),
    to(`${piece}.draw`, 1, spring(duration), at),
]

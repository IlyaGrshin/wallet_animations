// Motions every icon has. Its own one is `signature` in icons/<name>.js.
import { BOUNCY, SNAPPY, spring } from "./spring"
import { SWAY, TURN, glint, nudge, rest, set, spin, to } from "./steps"

// Drawing starts by wiping the line away.
export const isWipe = ({ action, key }) =>
    action === "set" && key.endsWith(".draw")

const later = (steps, delay) =>
    steps.map((step) => ({ ...step, at: (step.at ?? 0) + delay }))

const arrive = [
    set("opacity", 0),
    set("scale", 0.7),
    set("yaw", -110),
    set("pitch", 18),
    to("opacity", 1, spring(0.3)),
    to("scale", 1, SNAPPY),
    to("yaw", 0, spring(0.7, 0.15)),
    to("pitch", 0, spring(0.7, 0.15)),
]

// The mark drops onto the face once the icon has nearly turned to the viewer.
const land = [
    set("glyph.scale", 0),
    set("glyph.lift", 26),
    rest("glyph.scale", SNAPPY, 0.25),
    rest("glyph.lift", BOUNCY, 0.25),
]

// How long the signature waits for the icon to arrive.
const AFTER_ARRIVAL = 0.55
// A drawn line has nothing to wait for: it is not there yet.
const AFTER_ARRIVAL_DRAWN = 0.22

/** Turns in from the side and goes straight into the signature motion. */
const entranceOf = ({ signature }) => {
    if (!signature.some(isWipe)) {
        return [...arrive, ...land, ...later(signature, AFTER_ARRIVAL)]
    }
    const wipes = signature.filter(isWipe)
    const others = signature.filter((step) => !isWipe(step))
    return [...arrive, ...wipes, ...later(others, AFTER_ARRIVAL_DRAWN)]
}

const shared = {
    turn: [spin("yaw", 360, TURN)],
    glint: [glint(0, 0.9), nudge("yaw", 9, SWAY)],
}

export const getMotion = (icon, mode, reduceMotion) => {
    // Light only, no movement.
    if (reduceMotion) return [glint(0, 0.6)]
    if (mode === "entrance") return entranceOf(icon)
    return shared[mode] || icon.signature
}

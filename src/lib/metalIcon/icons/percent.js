import art from "./art/percent.json"
import { to, nudge, spin, rest, glint, SPIN, SWAY } from "../steps"
import { BOUNCY, spring } from "../spring"

// Shrinks, swells past its size and settles.
const squeeze = (piece, at = 0) => [
    to(`${piece}.scale`, 0.62, spring(0.3), at),
    to(`${piece}.scale`, 1.18, spring(0.35), at + 0.2),
    rest(`${piece}.scale`, BOUNCY, at + 0.44),
]

export default {
    name: "percent",
    art,
    signature: [
        spin("pieces.1.roll", 180, SPIN),
        spin("pieces.2.roll", -180, SPIN, 0.1),
        ...squeeze("pieces.1"),
        ...squeeze("pieces.2", 0.1),
        nudge("yaw", 20, SWAY),
        glint(0.1),
    ],
}

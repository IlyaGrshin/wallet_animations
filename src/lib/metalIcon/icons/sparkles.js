import art from "./art/sparkles.json"
import { to, spin, rest, glint, SPIN } from "../steps"
import { BOUNCY, spring } from "../spring"

const twinkle = (piece, turn, at = 0) => [
    to(`${piece}.scale`, 0.35, spring(0.3), at),
    spin(`${piece}.roll`, turn, SPIN, at),
    rest(`${piece}.scale`, BOUNCY, at + 0.18),
]

export default {
    name: "sparkles",
    art,
    parts: { large: "pieces.0", small: "pieces.1" },
    signature: [
        ...twinkle("large", 90),
        ...twinkle("small", -90, 0.12),
        glint(0.1),
    ],
}

import art from "./art/puzzle.json"
import { to, nudge, rest } from "../steps"
import { SNAPPY, BOUNCY } from "../spring"

export default {
    name: "puzzle",
    art,
    // Slides in from the side and clicks into place.
    signature: [
        to("x", -12, SNAPPY),
        to("yaw", 32, SNAPPY),
        rest("x", BOUNCY, 0.26),
        rest("yaw", BOUNCY, 0.26),
        nudge("glyphPieces.0.lift", 12, BOUNCY, 0.4),
        nudge("glyphPieces.1.lift", 18, BOUNCY, 0.46),
    ],
}

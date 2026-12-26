import art from "./art/personPuzzlepiece.json"
import { to, nudge, rest } from "../steps"
import { SNAPPY, BOUNCY } from "../spring"

export default {
    name: "personPuzzlepiece",
    art,
    parts: { shoulders: "glyphPieces.0", head: "glyphPieces.1" },
    // Slides in from the side and clicks into place.
    signature: [
        to("x", -12, SNAPPY),
        to("yaw", 32, SNAPPY),
        rest("x", BOUNCY, 0.26),
        rest("yaw", BOUNCY, 0.26),
        nudge("shoulders.lift", 12, BOUNCY, 0.4),
        nudge("head.lift", 18, BOUNCY, 0.46),
    ],
}

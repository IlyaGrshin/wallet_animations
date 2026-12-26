import art from "./art/personTextRectangle.json"
import { nudge, SWAY } from "../steps"
import { BOUNCY } from "../spring"

export default {
    name: "personTextRectangle",
    art,
    parts: {
        text: "glyphPieces.0",
        shoulders: "glyphPieces.1",
        head: "glyphPieces.2",
    },
    signature: [
        nudge("yaw", 20, SWAY),
        nudge("head.lift", 16, BOUNCY),
        nudge("shoulders.lift", 16, BOUNCY, 0.09),
        nudge("text.lift", 16, BOUNCY, 0.18),
    ],
}

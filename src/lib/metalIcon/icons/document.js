import art from "./art/document.json"
import { nudge, SWAY } from "../steps"
import { BOUNCY } from "../spring"

export default {
    name: "document",
    art,
    signature: [
        nudge("yaw", 20, SWAY),
        nudge("glyphPieces.2.lift", 16, BOUNCY),
        nudge("glyphPieces.1.lift", 16, BOUNCY, 0.09),
        nudge("glyphPieces.0.lift", 16, BOUNCY, 0.18),
    ],
}

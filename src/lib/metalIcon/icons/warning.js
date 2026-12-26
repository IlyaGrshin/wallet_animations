import art from "./art/warning.json"
import { nudge, SHAKE } from "../steps"
import { BOUNCY } from "../spring"

export default {
    name: "warning",
    art,
    pivots: { glyph: [0, 0] },
    signature: [
        nudge("body.roll", 5, SHAKE),
        nudge("glyph.roll", 5, SHAKE),
        nudge("glyphPieces.1.lift", 20, BOUNCY),
        nudge("glyphPieces.0.lift", 20, BOUNCY, 0.1),
    ],
}

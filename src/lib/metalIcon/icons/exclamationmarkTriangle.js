import art from "./art/exclamationmarkTriangle.json"
import { nudge, SHAKE } from "../steps"
import { BOUNCY } from "../spring"

export default {
    name: "exclamationmarkTriangle",
    art,
    parts: { dot: "glyphPieces.0", bar: "glyphPieces.1" },
    pivots: { glyph: [0, 0] },
    signature: [
        nudge("body.roll", 5, SHAKE),
        nudge("glyph.roll", 5, SHAKE),
        nudge("bar.lift", 20, BOUNCY),
        nudge("dot.lift", 20, BOUNCY, 0.1),
    ],
}

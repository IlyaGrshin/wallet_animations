import art from "./art/bag.json"
import { nudge, SWAY } from "../steps"

export default {
    name: "bag",
    art,
    // The handle.
    pivots: { body: [0, -45], glyph: [0, -45] },
    // Hangs from its handle, front pocket included.
    signature: [
        nudge("body.roll", 13, SWAY),
        nudge("glyph.roll", 13, SWAY),
        nudge("yaw", 24, SWAY),
    ],
}

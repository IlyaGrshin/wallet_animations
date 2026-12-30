import art from "./art/clock.json"
import { nudge, spin, SPIN, SWAY } from "../steps"

export default {
    name: "clock",
    art,
    pivots: { glyph: [0, 0] },
    signature: [spin("glyph.roll", 360, SPIN), nudge("yaw", 12, SWAY)],
}

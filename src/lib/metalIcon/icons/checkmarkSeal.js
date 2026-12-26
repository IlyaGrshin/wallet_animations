import art from "./art/checkmarkSeal.json"
import { nudge, spin, glint, SPIN } from "../steps"
import { BOUNCY } from "../spring"

export default {
    name: "checkmarkSeal",
    art,
    signature: [
        spin("body.roll", 90, SPIN),
        nudge("glyph.lift", 14, BOUNCY),
        glint(),
    ],
}

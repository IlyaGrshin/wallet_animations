import art from "./art/gem.json"
import { nudge, spin, glint, SWAY } from "../steps"
import { spring } from "../spring"
import { facetShape } from "../facet"

export default {
    name: "gem",
    art,
    parts: { stone: "pieces.0" },
    reshape: facetShape,
    // The cut facet leaves on the right and comes back from the left.
    signature: [
        spin("stone.facet", 1, spring(0.95)),
        nudge("yaw", 18, SWAY),
        glint(0.15),
    ],
}

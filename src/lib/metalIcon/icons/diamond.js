import art from "./art/diamond.json"
import { nudge, spin, glint, SWAY } from "../steps"
import { spring } from "../spring"
import { facetShape } from "../facet"

export default {
    name: "diamond",
    art,
    reshape: facetShape,
    // The cut facet leaves on the right and comes back from the left.
    signature: [
        spin("pieces.0.facet", 1, spring(0.95)),
        nudge("yaw", 18, SWAY),
        glint(0.15),
    ],
}

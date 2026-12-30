import art from "./art/nosign.json"
import { nudge, spin, SPIN, SWAY } from "../steps"

export default {
    name: "nosign",
    art,
    signature: [spin("body.roll", 180, SPIN), nudge("yaw", 18, SWAY)],
}

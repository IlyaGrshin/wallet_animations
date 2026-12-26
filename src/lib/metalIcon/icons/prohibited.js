import art from "./art/prohibited.json"
import { nudge, spin, SPIN, SWAY } from "../steps"

export default {
    name: "prohibited",
    art,
    signature: [spin("body.roll", 180, SPIN), nudge("yaw", 18, SWAY)],
}

import art from "./art/lock.json"
import { nudge, SWAY, SHAKE } from "../steps"

export default {
    name: "lock",
    art,
    signature: [nudge("body.roll", -8, SHAKE), nudge("yaw", -18, SWAY)],
}

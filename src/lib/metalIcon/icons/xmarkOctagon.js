import art from "./art/xmarkOctagon.json"
import { nudge, SHAKE } from "../steps"

export default {
    name: "xmarkOctagon",
    art,
    signature: [nudge("x", 8, SHAKE), nudge("yaw", 14, SHAKE)],
}

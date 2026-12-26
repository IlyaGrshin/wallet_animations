import art from "./art/error.json"
import { nudge, SHAKE } from "../steps"

export default {
    name: "error",
    art,
    signature: [nudge("x", 8, SHAKE), nudge("yaw", 14, SHAKE)],
}

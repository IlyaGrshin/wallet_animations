import art from "./art/personCircle.json"
import { to, nudge, rest, SWAY } from "../steps"
import { SNAPPY, BOUNCY } from "../spring"

export default {
    name: "personCircle",
    art,
    signature: [
        to("yaw", 40, SNAPPY),
        rest("yaw", BOUNCY, 0.3),
        nudge("pitch", -9, SWAY),
    ],
}

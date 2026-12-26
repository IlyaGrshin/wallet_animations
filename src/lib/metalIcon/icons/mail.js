import art from "./art/mail.json"
import { to, nudge, rest, SWAY } from "../steps"
import { SNAPPY, BOUNCY } from "../spring"

export default {
    name: "mail",
    art,
    // The top edge, which the flap swings around.
    hinge: -36.98,
    // The flap swings open a little and falls shut.
    signature: [
        to("pieces.1.tilt", 58, SNAPPY),
        rest("pieces.1.tilt", BOUNCY, 0.36),
        nudge("yaw", 16, SWAY),
        nudge("y", -5, SWAY),
    ],
}

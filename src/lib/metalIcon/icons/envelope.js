import art from "./art/envelope.json"
import { to, nudge, rest, SWAY } from "../steps"
import { SNAPPY, BOUNCY } from "../spring"

export default {
    name: "envelope",
    art,
    parts: { flap: "pieces.1" },
    // The top edge, which the flap swings around.
    hinge: -36.98,
    // The flap swings open a little and falls shut.
    signature: [
        to("flap.tilt", 58, SNAPPY),
        rest("flap.tilt", BOUNCY, 0.36),
        nudge("yaw", 16, SWAY),
        nudge("y", -5, SWAY),
    ],
}

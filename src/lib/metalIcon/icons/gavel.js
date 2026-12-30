import art from "./art/gavel.json"
import { to, nudge, rest, SHAKE } from "../steps"
import { BOUNCY, spring } from "../spring"

// Angle at which the head meets the block.
const STRIKE = -14

export default {
    name: "gavel",
    art,
    parts: { block: "pieces.0", hammer: "pieces.1" },
    // The far end of the grip.
    pivots: { hammer: [46, 28] },
    signature: [
        to("hammer.roll", 24, spring(0.4)),
        to("hammer.roll", STRIKE, spring(0.2), 0.28),
        nudge("block.y", 3, SHAKE, 0.38),
        nudge("y", 3, SHAKE, 0.38),
        rest("hammer.roll", BOUNCY, 0.42),
    ],
}

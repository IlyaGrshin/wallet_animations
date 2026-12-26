import art from "./art/gavel.json"
import { to, nudge, rest, SHAKE } from "../steps"
import { BOUNCY, spring } from "../spring"

// Angle at which the head meets the block.
const STRIKE = -14

export default {
    name: "gavel",
    art,
    // The far end of the grip.
    pivots: { pieces: [undefined, [46, 28]] },
    signature: [
        to("pieces.1.roll", 24, spring(0.4)),
        to("pieces.1.roll", STRIKE, spring(0.2), 0.28),
        nudge("pieces.0.y", 3, SHAKE, 0.38),
        nudge("y", 3, SHAKE, 0.38),
        rest("pieces.1.roll", BOUNCY, 0.42),
    ],
}

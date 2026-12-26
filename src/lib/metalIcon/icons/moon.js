import art from "./art/moon.json"
import { to, spin, rest, glint } from "../steps"
import { SNAPPY, spring } from "../spring"
import { moonShape } from "../moon"

// How far the shadow, the star and the view swing out for the full moon.
const MOON_PEAK = {
    "pieces.0.full": 1.25,
    "pieces.1.x": -14,
    "pieces.1.y": -10,
    yaw: 14,
}

export default {
    name: "moon",
    art,
    reshape: moonShape,
    // The shadow slips off and turns back while it still moves, so the full
    // moon is a soft peak and not a stop. Everything rides the same two springs.
    signature: [
        ...Object.entries(MOON_PEAK).flatMap(([key, value]) => [
            to(key, value, spring(0.56)),
            rest(key, spring(0.58), 0.31),
        ]),
        to("pieces.1.scale", 0, spring(0.26)),
        rest("pieces.1.scale", SNAPPY, 0.42),
        spin("pieces.1.roll", 90, spring(0.56), 0.36),
        glint(0.14, 0.7),
    ],
}

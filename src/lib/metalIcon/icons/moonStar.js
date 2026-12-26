import art from "./art/moonStar.json"
import { to, spin, rest, glint } from "../steps"
import { SNAPPY, spring } from "../spring"
import { moonShape } from "../moon"

// How far the shadow, the star and the view swing out for the full moon.
const MOON_PEAK = {
    "moon.full": 1.25,
    "star.x": -14,
    "star.y": -10,
    yaw: 14,
}

export default {
    name: "moonStar",
    art,
    parts: { moon: "pieces.0", star: "pieces.1" },
    reshape: moonShape,
    // The shadow slips off and turns back while it still moves, so the full
    // moon is a soft peak and not a stop. Everything rides the same two springs.
    signature: [
        ...Object.entries(MOON_PEAK).flatMap(([key, value]) => [
            to(key, value, spring(0.56)),
            rest(key, spring(0.58), 0.31),
        ]),
        to("star.scale", 0, spring(0.26)),
        rest("star.scale", SNAPPY, 0.42),
        spin("star.roll", 90, spring(0.56), 0.36),
        glint(0.14, 0.7),
    ],
}

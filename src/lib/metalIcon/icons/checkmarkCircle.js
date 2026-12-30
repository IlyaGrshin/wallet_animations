import art from "./art/checkmarkCircle.json"
import { nudge, glint, SWAY, write } from "../steps"
import { strokeShape } from "../stroke"

export default {
    name: "checkmarkCircle",
    art,
    parts: { check: "glyphPieces.0" },
    reshape: strokeShape([
        [-15.08, -0.2, -22.24, 5.37],
        [-4.2, 13.2, -7.41, 23.65],
        [-4.2, 13.2, 0.01, 23.36],
        [19.86, -22.63, 27.54, -17.64],
    ]),
    signature: [
        ...write("check", 0.55, 0.08),
        nudge("yaw", 14, SWAY),
        glint(0.2),
    ],
}

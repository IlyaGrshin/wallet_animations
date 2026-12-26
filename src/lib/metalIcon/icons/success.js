import art from "./art/success.json"
import { nudge, glint, SWAY, write } from "../steps"
import { strokeShape } from "../stroke"

export default {
    name: "success",
    art,
    reshape: strokeShape([
        [-15.08, -0.2, -22.24, 5.37],
        [-4.2, 13.2, -7.41, 23.65],
        [-4.2, 13.2, 0.01, 23.36],
        [19.86, -22.63, 27.54, -17.64],
    ]),
    signature: [
        ...write("glyphPieces.0", 0.55, 0.08),
        nudge("yaw", 14, SWAY),
        glint(0.2),
    ],
}

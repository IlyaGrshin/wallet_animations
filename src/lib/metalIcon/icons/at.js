import art from "./art/at.json"
import { nudge, SWAY, write } from "../steps"
import { strokeShape } from "../stroke"

export default {
    name: "at",
    art,
    parts: { line: "pieces.0" },
    // In from the tail, round the ring, up the stem, then round the bowl.
    reshape: strokeShape([
        [23.93, 44.99, 19.7, 37.04],
        [-36.97, 35.09, -30.44, 28.89],
        [-43.69, -26.26, -35.97, -21.62],
        [13.61, -49.11, 11.21, -40.44],
        [50.96, 0, 41.96, 0],
        [47.19, 16.78, 39.56, 12],
        [32.69, 24.36, 32.69, 15.35],
        [20.2, 19.3, 26.6, 12.96],
        [17.85, 16.31, 23.97, 5.53],
        [14.93, 0.22, 23.97, 5.53],
        [14.93, 0.22, 14.97, -18.64],
        [0, -14.94, 0, -23.94],
        [-14.94, 0.22, -23.95, 0.22],
        [0, 15.38, 0, 24.38],
        [14.93, 0.22, 17.85, 16.31],
    ]),
    signature: [...write("line", 0.85, 0.05), nudge("yaw", 14, SWAY)],
}

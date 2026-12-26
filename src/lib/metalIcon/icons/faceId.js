import art from "./art/faceId.json"
import { to, nudge, rest, glint, SWAY } from "../steps"
import { SNAPPY, BOUNCY } from "../spring"

// Corners of the frame and the way to the middle.
const CORNERS = [
    ["bottomLeft", 1, -1],
    ["bottomRight", -1, -1],
    ["topLeft", 1, 1],
    ["topRight", -1, 1],
]
const moveFrame = (distance, at) =>
    CORNERS.flatMap(([corner, x, y]) => [
        to(`${corner}.x`, x * distance, SNAPPY, at),
        to(`${corner}.y`, y * distance, SNAPPY, at),
    ])

export default {
    name: "faceId",
    art,
    parts: {
        bottomLeft: "pieces.0",
        bottomRight: "pieces.1",
        topLeft: "pieces.6",
        topRight: "pieces.7",
    },
    signature: [
        to("yaw", -16, SNAPPY),
        to("yaw", 18, SNAPPY, 0.28),
        rest("yaw", BOUNCY, 0.58),
        nudge("pitch", 5, SWAY),
        ...moveFrame(4, 0),
        ...moveFrame(-2, 0.26),
        ...moveFrame(0, 0.54),
        glint(0.1),
    ],
}

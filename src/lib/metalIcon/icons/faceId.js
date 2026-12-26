import art from "./art/faceId.json"
import { to, nudge, rest, glint, SWAY } from "../steps"
import { SNAPPY, BOUNCY } from "../spring"

// Frame corners of Face ID: piece index and the way to the middle.
const CORNERS = [
    [0, 1, -1],
    [1, -1, -1],
    [7, 1, 1],
    [8, -1, 1],
]
const moveFrame = (distance, at) =>
    CORNERS.flatMap(([index, x, y]) => [
        to(`pieces.${index}.x`, x * distance, SNAPPY, at),
        to(`pieces.${index}.y`, y * distance, SNAPPY, at),
    ])

export default {
    name: "faceId",
    art,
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

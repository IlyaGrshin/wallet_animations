import art from "./art/arrowsCirclepath.json"
import { spin, SPIN } from "../steps"

export default {
    name: "arrowsCirclepath",
    art,
    signature: [spin("body.roll", 360, SPIN)],
}

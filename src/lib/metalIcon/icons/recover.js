import art from "./art/recover.json"
import { spin, SPIN } from "../steps"

export default {
    name: "recover",
    art,
    signature: [spin("body.roll", 360, SPIN)],
}

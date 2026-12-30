import art from "./art/magnifyingglass.json"
import { spin, TURN } from "../steps"

export default {
    name: "magnifyingglass",
    art,
    signature: [spin("orbit", 1, TURN)],
}

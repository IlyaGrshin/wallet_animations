import art from "./art/search.json"
import { spin, TURN } from "../steps"

export default {
    name: "search",
    art,
    signature: [spin("orbit", 1, TURN)],
}

// Brightness of the flat parts of an icon, by the way they face the light. All
// of it is relative to the rest view, where the artwork already has its light.
import { createView } from "./view"

// Where the light of the walls and of the faces comes from: left, below and
// towards the viewer. The artwork lights its walls from below.
const WALL_LIGHT = [-0.3, 0.62, 0.72]
const FACE_LIGHT = [-0.4, -0.5, 0.77]
// Share of the light or dark colour mixed in per unit of brightness.
const WALL_STRENGTH = 0.3
const FACE_STRENGTH = 0.5
// The flash of a polished wall: which way it has to look, how tight and how
// bright it is.
const SHINE = { towards: [0.08, -0.3, 0.95], power: 14, strength: 0.6 }
// Walls are painted in steps, so neighbours of the same step share a path.
const STEPS = 80

const REST = createView()

const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0)

const wallLight = ({ projection, away }, [x, y], toViewer) => {
    const { a, b, c, d } = projection
    const depth = toViewer ?? -(away[0] * x + away[1] * y)
    const direction = [a * x + c * y, b * x + d * y, depth]
    const shine = Math.max(0, dot(direction, SHINE.towards)) ** SHINE.power
    return dot(direction, WALL_LIGHT) * WALL_STRENGTH + shine * SHINE.strength
}

/** Brightness step of a wall in view, 0 for no change. */
export const wallShade = (view) => (normal) => {
    const { a, b, c, d } = view.projection
    const [x, y] = normal
    const flat = Math.hypot(a * x + c * y, b * x + d * y)
    // What is painted faces the viewer, so the sign is known.
    const toViewer = Math.sqrt(Math.max(0, 1 - flat * flat))
    const change = wallLight(view, normal, toViewer) - wallLight(REST, normal)
    return Math.round(change * STEPS)
}

export const amountOf = (step) => step / STEPS

const faceLight = ({ axis }) => {
    const toViewer = Math.sqrt(Math.max(0, 1 - Math.hypot(...axis) ** 2))
    return [-axis[0], -axis[1], toViewer]
}

/** How much a face darkens, or lightens if above 0. */
export const faceShade = (view) => {
    const [x, y, z] = faceLight(view)
    // The back is a face as well, looking the other way.
    const side = view.isFront ? 1 : -1
    const now = dot([x * side, y * side, z], FACE_LIGHT)
    return (now - dot(faceLight(REST), FACE_LIGHT)) * FACE_STRENGTH
}

const channels = (hex) =>
    [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))

/** Mixes a hex colour towards another one. */
export const mix = (from, to, share) => {
    const target = channels(to)
    const mixed = channels(from).map((v, i) => v + (target[i] - v) * share)
    return `rgb(${mixed.map(Math.round).join(" ")})`
}

// Runs the cut-out of the diamond across its face.
import { lerp, toPolygon } from "./geometry"

// Middle of the facet at a given height.
const middleAt = (polygon, y) => {
    const xs = []
    polygon.forEach((a, i) => {
        const b = polygon[(i + 1) % polygon.length]
        if (a[1] > y !== b[1] > y) {
            xs.push(lerp(a, b, (y - a[1]) / (b[1] - a[1]))[0])
        }
    })
    return (Math.min(...xs) + Math.max(...xs)) / 2
}

const prepareFacet = ([outer, hole]) => {
    const polygon = toPolygon(hole)
    const ys = polygon.map(([, y]) => y)
    const top = Math.min(...ys) + 0.5
    const bottom = Math.max(...ys) - 0.5
    const middle = (y) => middleAt(polygon, Math.min(bottom, Math.max(top, y)))
    return {
        outer,
        hole: hole.map((s) => s.map(([x, y]) => [x, y, middle(y)])),
    }
}

// Closes at the right edge, opens again at the left one and crosses over.
const LEAVE = 0.15
const drawFacet = ({ outer, hole }, run) => {
    const share = ((run % 1) + 1) % 1
    const crossing = (share - LEAVE) / (1 - LEAVE)
    const side = crossing < 0 ? 1 : crossing * 2 - 1
    const open = crossing < 0 ? 1 - share / LEAVE : Math.min(1, crossing / 0.25)
    if (open < 0.03) return [outer]
    return [
        outer,
        hole.map((s) =>
            s.map(([x, y, middle]) => [middle * side + (x - middle) * open, y])
        ),
    ]
}

const facets = new WeakMap()

/** `reshape` for a piece with one hole: `facet` runs from 0 to 1. */
export const facetShape = (piece, { facet = 0 }) => {
    if (!facet) return piece.contours
    if (!facets.has(piece)) facets.set(piece, prepareFacet(piece.contours))
    return drawFacet(facets.get(piece), facet)
}

// Shaded walls: every stretch of an outline gets its own brightness from the
// way it faces, so the sides of a turned icon read as separate facets.
import { addRibbon, cutsAtTangents, isFacing, splitAt } from "./geometry"

// Curves are cut this fine, in artwork units, so a round wall shades smoothly.
const PART_LENGTH = 2.5
const MAX_PARTS = 28
// Neighbours overlap by this much, or the seam between them would show.
const OVERLAP = 0.2

const evenCuts = ([from, , , to]) => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1])
    const count = Math.min(MAX_PARTS, Math.ceil(length / PART_LENGTH))
    return Array.from({ length: count - 1 }, (_, i) => (i + 1) / count)
}

// Outward direction. The material is always on the same side of a segment, see
// `parsePieces`.
const normalOf = (part) => {
    const [from, to] = [part[0], part.at(-1)]
    const [x, y] = [to[1] - from[1], from[0] - to[0]]
    const length = Math.hypot(x, y) || 1
    return [x / length, y / length]
}

// A short line that leads into the start of a part.
const leadIn = (part) => {
    const [from, to] = [part[0], part.at(-1)]
    const [x, y] = [to[0] - from[0], to[1] - from[1]]
    const reach = OVERLAP / (Math.hypot(x, y) || 1)
    return [[from[0] - x * reach, from[1] - y * reach], from]
}

/**
 * Cuts the visible walls of a contour into facets, `{ path, shade, depth }`.
 * `flat` is the contour in the plane of the icon and `contour` the same one on
 * screen. `shadeOf` turns an outward normal into a brightness step.
 */
export const toFacets = (flat, contour, { sweep, mirrored, away, shadeOf }) => {
    if (Math.hypot(...sweep) < 0.05) return []
    const parts = contour.flatMap((segment, i) => {
        const cuts =
            segment.length > 2
                ? [
                      ...cutsAtTangents(segment, sweep),
                      ...evenCuts(flat[i]),
                  ].sort((a, b) => a - b)
                : []
        const flatParts = splitAt(flat[i], cuts)
        return splitAt(segment, cuts).map((part, j) => ({
            part,
            flatPart: flatParts[j],
            isVisible: isFacing(part, sweep, mirrored),
        }))
    })

    const facets = []
    let run = null
    parts.forEach(({ part, flatPart, isVisible }, i) => {
        if (!isVisible) {
            run = null
            return
        }
        const shade = shadeOf(normalOf(flatPart))
        if (run?.shade !== shade) {
            run = { path: new Path2D(), shade, depths: [] }
            facets.push(run)
            if (parts.at(i - 1).isVisible) {
                addRibbon(run.path, leadIn(part), sweep)
            }
        }
        addRibbon(run.path, part, sweep)
        for (const [x, y] of [flatPart[0], flatPart.at(-1)]) {
            run.depths.push(x * away[0] + y * away[1])
        }
    })
    return facets.map(({ path, shade, depths }) => ({
        path,
        shade,
        depth: depths.reduce((sum, depth) => sum + depth, 0) / depths.length,
    }))
}

/** Paints facets from the far ones to the near ones. */
export const drawFacets = (ctx, facets, paintOf) => {
    // Nothing differs from the plain walls, which are already there.
    if (facets.every(({ shade }) => shade === 0)) return
    for (const { path, shade } of facets.toSorted(
        (a, b) => b.depth - a.depth
    )) {
        ctx.fillStyle = paintOf(shade)
        ctx.fill(path)
    }
}

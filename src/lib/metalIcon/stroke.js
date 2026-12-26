// Draws an outline from one end of its stroke to the other, along the real
// edges of the shape.
import { lerp, reverse, splitCubic } from "./geometry"

const CAP_REACH = 4.5

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const isSame = (a, b) => distance(a, b) < 0.05

// The outline from one of its points to another, or a straight line if they
// are not on the same contour.
const between = (contours, from, to) => {
    if (isSame(from, to)) return []
    for (const contour of contours) {
        const start = contour.findIndex(([point]) => isSame(point, from))
        if (start < 0) continue
        const run = [...contour.slice(start), ...contour.slice(0, start)]
        const end = run.findIndex((segment) => isSame(segment.at(-1), to))
        if (end >= 0) return run.slice(0, end + 1)
    }
    return [[from, to]]
}

const lengthOf = (segments) =>
    segments.reduce((sum, s) => sum + distance(s[0], s.at(-1)), 0)

const cut = (segments, share) => {
    let left = lengthOf(segments) * share
    const kept = []
    for (const segment of segments) {
        const length = lengthOf([segment])
        if (left >= length) {
            kept.push(segment)
            left -= length
            continue
        }
        const t = left / length
        kept.push(
            segment.length === 2
                ? [segment[0], lerp(...segment, t)]
                : splitCubic(segment, t)[0]
        )
        break
    }
    return kept
}

const prepareStroke = (contours, knots) => {
    const pairs = knots.map(([a, b, c, d]) => [
        [a, b],
        [c, d],
    ])
    const sections = pairs.slice(1).map(([along, against], i) => {
        const sides = [
            between(contours, pairs[i][0], along),
            reverse(between(contours, against, pairs[i][1])),
        ]
        return { sides, length: Math.max(...sides.map(lengthOf)) }
    })
    // A line between the last two points: the stroke runs back into itself. An
    // open one ends in a cap of its own.
    const isClosing = between(contours, ...pairs.at(-1))[0].length === 2
    return {
        isClosing,
        start: pairs[0],
        tail: between(contours, pairs[0][1], pairs[0][0]),
        sections,
        total: sections.reduce((sum, { length }) => sum + length, 0),
    }
}

const drawStroke = (stroke, share) => {
    const { isClosing, start, tail, sections, total } = stroke
    const sides = [[], []]
    let left = total * share
    for (const section of sections) {
        const part = Math.min(1, left / section.length)
        section.sides.forEach((side, i) => sides[i].push(...cut(side, part)))
        left -= section.length
        if (left <= 0) break
    }
    const [a, b] = sides.map((side, i) => side.at(-1)?.at(-1) ?? start[i])
    // A round tip. It flattens where the stroke is about to close.
    const width = distance(a, b) || 1
    const room = isClosing ? total * (1 - share) : CAP_REACH
    const reach = (Math.min(width / 2, CAP_REACH, room) * 4) / 3 / width
    const ahead = [(a[1] - b[1]) * -reach, (a[0] - b[0]) * reach]
    const tip = [
        a,
        [a[0] + ahead[0], a[1] + ahead[1]],
        [b[0] + ahead[0], b[1] + ahead[1]],
        b,
    ]
    return [[...tail, ...sides[0], tip, ...reverse(sides[1])]]
}

/**
 * Makes `reshape` for a piece that can be drawn, by `draw` from 0 to 1. `knots`
 * are pairs of outline points, [x, y, x, y], that sit across the stroke from
 * each other, in the order a pen would pass them. The first point of a pair is
 * on the side where the outline runs along with the pen, the second where it
 * runs against it.
 */
export const strokeShape = (knots) => {
    const strokes = new WeakMap()
    return (piece, { draw = 1 }) => {
        if (draw <= 0) return []
        if (draw > 0.999) return piece.contours
        if (!strokes.has(piece)) {
            strokes.set(piece, prepareStroke(piece.contours, knots))
        }
        return drawStroke(strokes.get(piece), draw)
    }
}

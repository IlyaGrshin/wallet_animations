// Outline math for the metal icons: parses the flat outlines and sweeps them
// along the projected depth vector. The sweep is a port of the Icon Extrude 3D
// Figma plugin that produced the original artwork.

export const lerp = (a, b, t) => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]]
const cross = (a, b) => a[0] * b[1] - a[1] * b[0]

// Only the commands the icon data uses: absolute M, L, C, Z.
const parseContours = (d) =>
    d
        .split("M")
        .filter(Boolean)
        .map((source) => {
            const contour = []
            const tokens = `M${source}`.match(/[MLCZ][^MLCZ]*/g)
            let start
            let current
            for (const token of tokens) {
                const n = (
                    token.slice(1).match(/-?[\d.]+(?:e-?\d+)?/g) || []
                ).map(Number)
                const points = []
                for (let i = 0; i < n.length; i += 2) {
                    points.push([n[i], n[i + 1]])
                }
                if (token[0] === "M") {
                    start = points[0]
                    current = start
                    continue
                }
                const end = token[0] === "Z" ? start : points.at(-1)
                const isCurve = token[0] === "C"
                if (isCurve || Math.hypot(...sub(end, current)) > 0.01) {
                    contour.push(
                        isCurve ? [current, ...points] : [current, end]
                    )
                }
                current = end
            }
            return contour
        })

const cubicPoint = ([p0, p1, p2, p3], t) => {
    const a = lerp(p0, p1, t)
    const b = lerp(p1, p2, t)
    const c = lerp(p2, p3, t)
    return lerp(lerp(a, b, t), lerp(b, c, t), t)
}

export const toPolygon = (contour) =>
    contour.flatMap((segment) =>
        segment.length === 2
            ? [segment[0]]
            : [0, 0.25, 0.5, 0.75].map((t) => cubicPoint(segment, t))
    )

const signedArea = (polygon) =>
    polygon.reduce(
        (sum, point, i) =>
            sum + cross(point, polygon[(i + 1) % polygon.length]) / 2,
        0
    )

const contains = (polygon, [x, y]) => {
    let inside = false
    polygon.forEach(([ax, ay], i) => {
        const [bx, by] = polygon[(i + 1) % polygon.length]
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) {
            inside = !inside
        }
    })
    return inside
}

const boundsCenter = (polygon) => {
    const xs = polygon.map(([x]) => x)
    const ys = polygon.map(([, y]) => y)
    return [
        (Math.min(...xs) + Math.max(...xs)) / 2,
        (Math.min(...ys) + Math.max(...ys)) / 2,
    ]
}

export const reverse = (contour) =>
    contour.map((segment) => segment.toReversed()).toReversed()

/**
 * Splits an outline into solid pieces, each an outer contour with its holes.
 * Outer contours run clockwise and holes counter-clockwise, so the material is
 * always on the same side of a segment.
 */
export const parsePieces = (d) => {
    const contours = parseContours(d)
        .map((segments) => ({ segments, polygon: toPolygon(segments) }))
        .filter(({ polygon }) => Math.abs(signedArea(polygon)) > 1)

    const parentsOf = (item) =>
        contours.filter(
            (other) =>
                other !== item && contains(other.polygon, item.polygon[0])
        )
    const orient = ({ segments, polygon }, clockwise) =>
        signedArea(polygon) > 0 === clockwise ? segments : reverse(segments)

    return contours
        .filter((item) => parentsOf(item).length % 2 === 0)
        .map((outer) => {
            const holes = contours.filter((item) => {
                const parents = parentsOf(item)
                return parents.length % 2 === 1 && parents.includes(outer)
            })
            return {
                center: boundsCenter(outer.polygon),
                contours: [
                    orient(outer, true),
                    ...holes.map((hole) => orient(hole, false)),
                ],
            }
        })
}

export const splitCubic = ([p0, p1, p2, p3], t) => {
    const a = lerp(p0, p1, t)
    const b = lerp(p1, p2, t)
    const c = lerp(p2, p3, t)
    const ab = lerp(a, b, t)
    const bc = lerp(b, c, t)
    const middle = lerp(ab, bc, t)
    return [
        [p0, a, ab, middle],
        [middle, bc, c, p3],
    ]
}

/** Where a curve runs parallel to the sweep. */
export const cutsAtTangents = (segment, sweep) => {
    if (segment.length === 2) return []
    const [k0, k1, k2] = [0, 1, 2].map((i) =>
        cross(sub(segment[i + 1], segment[i]), sweep)
    )
    const a = k0 - 2 * k1 + k2
    const b = 2 * (k1 - k0)
    const root = Math.sqrt(b * b - 4 * a * k0)
    const roots =
        Math.abs(a) < 1e-9
            ? [-k0 / b]
            : [(-b - root) / (2 * a), (-b + root) / (2 * a)]
    return roots.filter((t) => t > 0.002 && t < 0.998).sort((x, y) => x - y)
}

/** Cuts a segment at rising positions between 0 and 1. */
export const splitAt = (segment, cuts) => {
    const parts = []
    let rest = segment
    let previous = 0
    for (const cut of cuts) {
        const [head, tail] = splitCubic(rest, (cut - previous) / (1 - previous))
        parts.push(head)
        rest = tail
        previous = cut
    }
    return [...parts, rest]
}

export const mapContour = ({ a, b, c, d, e, f }, contour) =>
    contour.map((segment) =>
        segment.map(([x, y]) => [a * x + c * y + e, b * x + d * y + f])
    )

const lineOrCurve = (path, points) =>
    points.length === 1
        ? path.lineTo(...points[0])
        : path.bezierCurveTo(...points.flat())

/** Adds a closed contour to a Path2D. */
export const traceContour = (path, contour) => {
    path.moveTo(...contour[0][0])
    for (const segment of contour) lineOrCurve(path, segment.slice(1))
    path.closePath()
}

/**
 * Whether the wall behind a part faces the viewer. The chord is enough for a
 * part that does not turn past the sweep.
 */
export const isFacing = (part, sweep, mirrored) => {
    const facing = cross(sub(part.at(-1), part[0]), sweep)
    return mirrored ? facing > 0 : facing < 0
}

/** Adds the area a part covers when it moves along the sweep. */
export const addRibbon = (path, part, sweep) => {
    const back = (point) => [point[0] + sweep[0], point[1] + sweep[1]]
    path.moveTo(...part[0])
    path.lineTo(...back(part[0]))
    lineOrCurve(path, part.slice(1).map(back))
    path.lineTo(...part.at(-1))
    lineOrCurve(path, part.toReversed().slice(1))
    path.closePath()
}

/** Adds the walls a contour sweeps along `sweep` that face the viewer. */
export const traceWalls = (path, contour, sweep, mirrored) => {
    if (Math.hypot(...sweep) < 0.05) return
    for (const segment of contour) {
        // Cut at the tangents, so no ribbon folds over itself.
        const parts = splitAt(segment, cutsAtTangents(segment, sweep))
        for (const part of parts) {
            if (isFacing(part, sweep, mirrored)) addRibbon(path, part, sweep)
        }
    }
}

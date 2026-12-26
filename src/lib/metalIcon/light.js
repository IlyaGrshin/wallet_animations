// How the light answers a turn away from the rest view. The light itself stays
// where it is, what changes is how the icon meets it. Same model and numbers as
// the seal on the landing page (wallet-landing, sealExtrude.js).
import { toPolygon } from "./geometry"
import { amountOf, faceShade, mix } from "./shade"

const RADIANS = Math.PI / 180

// Share of a gradient's span it slides per degree a face turns towards its
// light: towards, the light end grows.
const SLIDE = 0.011
// Eases off towards this share. The landing only tilts, but here an icon turns
// right round, and a gradient that slid out of the face would leave it flat.
const SLIDE_LIMIT = 0.28
// Degrees the rim highlight runs round the edge per degree of yaw and pitch.
const RIM_YAW = -2.4
const RIM_PITCH = 1.6
// A soft band across the face: absent at rest, sliding against the turn.
const SHEEN = { degrees: 120, reach: 0.024, fade: 24, peak: 0.2 }
const SHEEN_STOPS = [
    [0, 0],
    [0.22, 0],
    [0.36, 0.35],
    [0.5, 1],
    [0.64, 0.35],
    [0.78, 0],
    [1, 0],
]
// The played flash is the same band, brighter, swept over the whole face.
const GLINT_PEAK = 0.55

const PAINTS = ["side", "sideStroke", "face", "faceStroke", "rim"]

const direction = (degrees) => [
    Math.cos(degrees * RADIANS),
    Math.sin(degrees * RADIANS),
]

const extent = ({ width, height }, [x, y]) =>
    Math.abs(x) * width + Math.abs(y) * height

// A gradient line as an angle and a span across the box, and back.
const toSpan = ({ line: [x1, y1, x2, y2], stops }, box) => {
    const degrees = Math.atan2(y2 - y1, x2 - x1) / RADIANS
    const along = direction(degrees)
    const at = (x, y) =>
        0.5 +
        ((x - box.x) * along[0] + (y - box.y) * along[1]) / extent(box, along)
    // Off the middle by this much across, so the way back is exact.
    const middle = [(x1 + x2) / 2 - box.x, (y1 + y2) / 2 - box.y]
    const across = middle[1] * along[0] - middle[0] * along[1]
    return { stops, degrees, span: [at(x1, y1), at(x2, y2)], across }
}

const toLine = (box, degrees, span, across = 0) => {
    const along = direction(degrees)
    const length = extent(box, along)
    return span.flatMap((share) => [
        box.x + along[0] * (share - 0.5) * length - along[1] * across,
        box.y + along[1] * (share - 0.5) * length + along[0] * across,
    ])
}

/** Prepares the paints of a part for `relight`. */
export const prepareLight = (part, pieces, center) => {
    const points = pieces.flatMap(({ contours }) => toPolygon(contours[0]))
    const xs = points.map(([x]) => x)
    const ys = points.map(([, y]) => y)
    const [left, right] = [Math.min(...xs), Math.max(...xs)]
    const [top, bottom] = [Math.min(...ys), Math.max(...ys)]
    const box = {
        x: center[0] + (left + right) / 2,
        y: center[1] + (top + bottom) / 2,
        width: right - left,
        height: bottom - top,
    }
    const paints = PAINTS.filter((key) => part[key]).map((key) => [
        key,
        toSpan(part[key], box),
    ])
    // Colours the parts shade towards: the light and the deep end of the face,
    // and for walls their own dark end.
    const light = part.face.stops[0][1]
    const deep = part.face.stops.at(-1)[1]
    const dark = part.side.stops[0][1]
    return { box, paints, light, deep, dark }
}

const fill = (ctx, line, stops) => {
    const result = ctx.createLinearGradient(...line)
    for (const [offset, color] of stops) result.addColorStop(offset, color)
    return result
}

const band = (ctx, box, middle, peak) =>
    fill(
        ctx,
        toLine(box, SHEEN.degrees, [middle - 0.5, middle + 0.5]),
        SHEEN_STOPS.map(([offset, alpha]) => [
            offset,
            `rgb(255 255 255 / ${alpha * peak})`,
        ])
    )

/**
 * Canvas gradients of a part for a pose. `bands` go over the face: the sheen
 * of the turn and, while it plays, the glint.
 */
export const relight = (
    ctx,
    { box, paints, light, deep, dark },
    pose,
    view
) => {
    // Degrees for small turns, and back to rest after a full one.
    const x = Math.sin((pose.yaw ?? 0) * RADIANS) / RADIANS
    const y = Math.sin((pose.pitch ?? 0) * RADIANS) / RADIANS

    const result = { bands: [] }
    for (const [key, { stops, degrees, span, across }] of paints) {
        if (key === "rim") {
            const turned = degrees + x * RIM_YAW + y * RIM_PITCH
            result.rim = fill(ctx, toLine(box, turned, span, across), stops)
            continue
        }
        const along = direction(degrees)
        // The gradient starts at its light end, so the light lies behind it.
        const reach = (x * along[0] - y * along[1]) * SLIDE
        const slide = -SLIDE_LIMIT * Math.tanh(reach / SLIDE_LIMIT)
        const slid = span.map((share) => share + slide)
        const line = toLine(box, degrees, slid, across)
        const shaded = (amount) =>
            fill(
                ctx,
                line,
                stops.map(([offset, color]) => [
                    offset,
                    mix(
                        color,
                        amount > 0 ? light : key === "face" ? deep : dark,
                        Math.abs(amount)
                    ),
                ])
            )
        if (key === "side") result.sideAt = (step) => shaded(amountOf(step))
        const amount = key === "face" ? faceShade(view) : 0
        result[key] = amount ? shaded(amount) : fill(ctx, line, stops)
    }

    const turn = Math.min(1, Math.hypot(x, y) / SHEEN.fade)
    if (turn > 0.01) {
        const along = direction(SHEEN.degrees)
        const middle = 0.5 - (x * along[0] - y * along[1]) * SHEEN.reach
        result.bands.push(band(ctx, box, middle, turn * SHEEN.peak))
    }
    const { glint = 0 } = pose
    if (glint > 0 && glint < 1) {
        result.bands.push(band(ctx, box, glint * 1.6 - 0.3, GLINT_PEAK))
    }
    return result
}

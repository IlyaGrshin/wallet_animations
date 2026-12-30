// Sorts the painted shapes into slabs and undoes the projection of the plugin,
// so that the engine gets flat outlines and can turn them itself.
import { boundsOf, formatPath, parsePath } from "./outline.js"
import { toColor } from "./svg.js"

// The angles the plugin renders with, the same as REST_YAW and REST_PITCH in
// src/lib/metalIcon/view.js.
const YAW = (-15 * Math.PI) / 180
const PITCH = (5 * Math.PI) / 180
// Where a point goes on screen when it moves one unit away from the viewer.
const AXIS = [-Math.sin(YAW), Math.cos(YAW) * Math.sin(PITCH)]

// What the plugin gives the body and the glyph. The export doubles it and may
// expand it to a shape, so it is not read from there.
const STROKE_WIDTHS = [0.7, 0.4]

const round = (value) => Math.round(value * 100) / 100

const isTransparent = ({ stops }) => stops[0][1].startsWith("rgb")
// The plugin repeats the outline of the face in its strokes.
const isSameOutline = (a, b) => a.slice(0, 14) === b?.slice(0, 14)

/**
 * The plugin paints a slab as walls, their stroke, the face and its stroke. A
 * glyph on top of the body is a second slab, and a flat translucent shadow
 * announces it. The rim light of the body can come after the glyph.
 */
const toSlabs = (shapes) => {
    const slabs = [{ walls: [] }]
    for (const { d, paint, isStroke, opacity, blend } of shapes) {
        const slab = slabs.at(-1)
        if (typeof paint === "string") {
            // Anything flat before the body is the screen behind the icon.
            if (opacity === 1 || !slabs[0].outline) continue
            const shadow = toColor(paint, opacity)
            if (slabs.length === 1) slabs.push({ walls: [], shadow })
            continue
        }
        if (!isStroke) {
            if (slab.sideStroke) {
                slab.face ??= paint
                slab.outline ??= d
            } else {
                slab.side ??= paint
                slab.walls.push(d)
            }
            continue
        }
        if (isTransparent(paint)) {
            const lit = slabs.find((s) => isSameOutline(d, s.outline))
            if (lit && !lit.rim) Object.assign(lit, { rim: paint, blend })
        } else if (slab.outline) slab.faceStroke ??= paint
        else slab.sideStroke ??= paint
    }
    return slabs
}

const REQUIRED = ["side", "sideStroke", "face", "faceStroke"]

const rightOf = (outlines) =>
    Math.max(...outlines.map((d) => boundsOf(parsePath(d))[2]))

/** Artwork for icons/art/<name>.json. `at` is where the export sits in the frame. */
export const toArt = (shapes, [left, top]) => {
    const slabs = toSlabs(shapes)
    slabs.forEach((slab, index) => {
        const missing = REQUIRED.filter((key) => !slab[key])
        if (!missing.length) return
        const part = index ? "glyph" : "body"
        throw new Error(
            `the ${part} has no ${missing.join(", ")}. ` +
                "Is it an icon made with Icon Extrude 3D?"
        )
    })

    const [x1, y1, x2, y2] = boundsOf(parsePath(slabs[0].outline))
    const center = [(x1 + x2) / 2 + left, (y1 + y2) / 2 + top]
    const place = ({ line, stops }) => ({
        line: line.map((v, i) => round(v + (i % 2 ? top : left))),
        stops,
    })

    const [body, glyph] = slabs.map((slab, index) => {
        // The walls reach past the face by the depth.
        const reach = rightOf(slab.walls) - rightOf([slab.outline])
        const depth = reach / AXIS[0]
        // The glyph stands on the face of the body, this much closer.
        const lift = index ? depth : 0
        const flatten = ([px, py]) => {
            const x = px + left - center[0] + lift * AXIS[0]
            const y = py + top - center[1] + lift * AXIS[1]
            const flatX = x / Math.cos(YAW)
            const flatY =
                (y - Math.sin(YAW) * Math.sin(PITCH) * flatX) / Math.cos(PITCH)
            // `+ 0` turns a negative zero into a plain one.
            return `${round(flatX) + 0} ${round(flatY) + 0}`
        }
        return {
            ...(slab.shadow && { shadow: slab.shadow }),
            side: place(slab.side),
            sideStroke: place(slab.sideStroke),
            face: place(slab.face),
            faceStroke: place(slab.faceStroke),
            ...(slab.rim && { rim: place(slab.rim) }),
            d: formatPath(parsePath(slab.outline), flatten),
            depth: round(depth),
            strokeWidth: STROKE_WIDTHS[index],
            ...(index === 0 && { rimBlend: slab.blend ?? "soft-light" }),
        }
    })
    return { center: center.map(round), body, ...(glyph && { glyph }) }
}

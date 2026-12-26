import { mapContour, parsePieces, traceContour, traceWalls } from "./geometry"
import { prepareLight, relight } from "./light"
import { withMaterial } from "./materials"
import { wallShade } from "./shade"
import {
    createView,
    planeMatrix,
    screenMatrix,
    thicknessAt,
    tiltView,
} from "./view"
import { drawFacets, toFacets } from "./walls"

// Artwork space is the 112 x 112 Figma frame. The canvas is larger so a
// turning icon is not cut off at the frame edge.
export const FRAME = 112
export const CANVAS = 168

const SHADOW_OFFSET = [1.77, 2.21]
// The shadow slides with the depth of the mark as the icon turns.
const SHADOW_REACH = 1.49

const REST_AXIS = createView().axis

const cache = new WeakMap()

/** Parses an icon from icons/ once and returns it ready for `drawIcon`. */
export const getIcon = (icon) => {
    if (!cache.has(icon)) {
        const { center } = icon.art
        const prepare = (name) => {
            const part = withMaterial(icon.art, name)
            if (!part) return undefined
            const pieces = parsePieces(part.d).map((piece, index) => ({
                ...piece,
                index,
            }))
            return {
                ...part,
                pieces,
                light: prepareLight(part, pieces, center),
            }
        }
        cache.set(icon, {
            center,
            body: prepare("body"),
            glyph: prepare("glyph"),
            reshape: icon.reshape,
        })
    }
    return cache.get(icon)
}

// Below this scale only the walls are left, a speck without a face.
const MIN_SCALE = 0.08
const contoursOf = ({ reshape }, piece, pose) => {
    if ((pose.scale ?? 1) < MIN_SCALE) return []
    return reshape ? reshape(piece, pose) : piece.contours
}

// `rim` is the full sweep and `walls` stops a stroke short of it. Painted in
// that order, only the visible far edge of the slab keeps the rim colour.
const buildPart = (part, place, mirrored) => {
    const face = new Path2D()
    const rim = new Path2D()
    const walls = new Path2D()
    const facets = []
    for (const piece of part.pieces) {
        const { view, origin, z, depth, pose, contours } = place(piece)
        const plane = planeMatrix(piece, pose)
        const screen = screenMatrix(view, origin, z)
        const sweep = view.axis.map((v) => v * depth * (mirrored ? -1 : 1))
        const length = Math.hypot(...sweep)
        const shorten = Math.max(0, 1 - part.strokeWidth / (length || 1))
        const shortSweep = sweep.map((v) => v * shorten)
        const shadeOf = wallShade(view)
        for (const source of contours) {
            const flat = mapContour(plane, source)
            const contour = mapContour(screen, flat)
            traceContour(face, contour)
            traceWalls(rim, contour, sweep, mirrored)
            traceWalls(walls, contour, shortSweep, mirrored)
            const options = { mirrored, shadeOf, away: view.away }
            facets.push(
                ...toFacets(flat, contour, { ...options, sweep: shortSweep })
            )
        }
    }
    return { face, rim, walls, facets }
}

const drawPart = (ctx, part, paths, pose, view) => {
    const light = relight(ctx, part.light, pose, view)
    ctx.fillStyle = light.sideStroke
    ctx.fill(paths.rim)
    ctx.fillStyle = light.side
    ctx.fill(paths.walls)
    drawFacets(ctx, paths.facets, light.sideAt)

    ctx.fillStyle = light.face
    ctx.fill(paths.face)

    ctx.save()
    ctx.clip(paths.face)
    for (const band of light.bands) {
        ctx.fillStyle = band
        ctx.fillRect(-CANVAS, -CANVAS, CANVAS * 3, CANVAS * 3)
    }
    // Twice the width: the clip keeps the inner half, like an inside stroke.
    ctx.lineWidth = part.strokeWidth * 2
    ctx.strokeStyle = light.faceStroke
    ctx.stroke(paths.face)
    if (part.rim) {
        ctx.globalCompositeOperation = part.rimBlend || "source-over"
        ctx.strokeStyle = light.rim
        ctx.stroke(paths.face)
    }
    ctx.restore()
}

/**
 * Draws one frame. `pose` angles are degrees relative to the rest view, so an
 * empty pose draws the icon exactly as designed.
 */
export const drawIcon = (ctx, icon, pose) => {
    const { width } = ctx.canvas
    const unit = width / CANVAS
    const margin = (CANVAS - FRAME) / 2
    const { center, body, glyph } = icon

    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, width, width)
    ctx.setTransform(unit, 0, 0, unit, margin * unit, margin * unit)
    const scale = pose.scale ?? 1
    ctx.translate(center[0] + (pose.x ?? 0), center[1] + (pose.y ?? 0))
    ctx.scale(scale, scale)
    ctx.translate(-center[0], -center[1])

    const view = createView(pose.yaw, pose.pitch)
    const { axis, isFront } = view
    // Turn around the middle of the slab, not around its front face.
    const half = body.depth / 2
    const origin = [0, 1].map(
        (i) => center[i] + (REST_AXIS[i] - axis[i]) * half
    )

    // From behind, the back plane is the visible face and the walls run forward.
    const placeBody = (piece) => {
        const own = { ...pose.body, ...pose.pieces?.[piece.index] }
        const depth = body.depth * thicknessAt(own.tilt)
        return {
            view: tiltView(view, own),
            origin,
            z: (own.z ?? 0) + (isFront ? 0 : depth),
            depth,
            pose: own,
            contours: contoursOf(icon, piece, own),
        }
    }
    // The glyph stands on the face; `lift` raises it towards the viewer.
    const placeGlyph = (isShadow) => (piece) => {
        const own = { ...pose.glyph, ...pose.glyphPieces?.[piece.index] }
        // A piece can hop while the whole mark is still landing.
        const lift =
            (pose.glyph?.lift ?? 0) +
            (pose.glyphPieces?.[piece.index]?.lift ?? 0)
        const reach = 1 + lift / glyph.depth
        const slide = glyph.depth * SHADOW_REACH
        const at = origin.map(
            (v, i) =>
                v +
                (SHADOW_OFFSET[i] + (axis[i] - REST_AXIS[i]) * slide) * reach
        )
        return {
            view,
            origin: isShadow ? at : origin,
            z: (isFront ? -glyph.depth : 0) - (isShadow ? 0 : lift),
            depth: glyph.depth,
            pose: own,
            contours: contoursOf(icon, piece, own),
        }
    }
    const drawGlyph = () => {
        const paths = buildPart(glyph, placeGlyph(false), !isFront)
        drawPart(ctx, glyph, paths, pose, view)
    }

    // Near the edge-on view it still sticks out from behind the slab.
    if (glyph && !isFront) drawGlyph()

    // A swung piece overlaps its neighbours, so it is painted on its own.
    const isSwung = ({ index }) => Boolean(pose.pieces?.[index]?.tilt)
    const swung = body.pieces.filter(isSwung)
    const still = body.pieces.filter((piece) => !isSwung(piece))
    const layers = swung.length ? [still, swung] : [still]
    if (!isFront) layers.reverse()
    const face = new Path2D()
    for (const pieces of layers) {
        const paths = buildPart({ ...body, pieces }, placeBody, !isFront)
        drawPart(ctx, body, paths, pose, view)
        face.addPath(paths.face)
    }
    if (!glyph || !isFront) return

    const shadow = buildPart(glyph, placeGlyph(true), false)
    shadow.face.addPath(shadow.rim)
    ctx.save()
    // It falls on the face only, not on the walls or past the edge.
    ctx.clip(face)
    ctx.fillStyle = glyph.shadow
    ctx.fill(shadow.face)
    ctx.restore()
    drawGlyph()
}

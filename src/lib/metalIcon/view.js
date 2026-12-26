// Placing one piece in the picture: projection, depth and its own pose.

// The angles the plugin rendered every icon with. Recovered from the exported
// artwork: at these values the output matches Figma.
const REST_YAW = -15
const REST_PITCH = 5
const RADIANS = Math.PI / 180

/**
 * The view for angles relative to the rest one. `axis` is where a point goes on
 * screen when it moves one unit away, `away` how far a point of the icon plane
 * is from the viewer.
 */
export const createView = (yawDegrees = 0, pitchDegrees = 0) => {
    const yaw = (REST_YAW + yawDegrees) * RADIANS
    const pitch = (REST_PITCH + pitchDegrees) * RADIANS
    const [sinYaw, cosYaw] = [Math.sin(yaw), Math.cos(yaw)]
    const [sinPitch, cosPitch] = [Math.sin(pitch), Math.cos(pitch)]
    return {
        projection: new DOMMatrix([
            cosYaw,
            sinYaw * sinPitch,
            0,
            cosPitch,
            0,
            0,
        ]),
        axis: [-sinYaw, cosYaw * sinPitch],
        away: [sinYaw * cosPitch, -sinPitch],
        isFront: cosYaw * cosPitch >= 0,
    }
}

// A swung flap thins out to a sheet, or it would show the whole slab edge-on.
const SHEET = 0.2
const SHEET_TILT = 30
export const thicknessAt = (tilt = 0) => {
    const t = Math.min(1, Math.abs(tilt) / SHEET_TILT)
    return 1 - (1 - SHEET) * t * (2 - t)
}

/** Flat outline to its place in the plane of the icon. */
export const planeMatrix = (piece, pose) => {
    const { x = 0, y = 0, roll = 0, scale = 1, pivot } = pose
    const [px, py] = pivot || piece.center
    const [cx, cy] = piece.center
    return (
        new DOMMatrix([1, 0, 0, 1, px + x, py + y])
            .rotate(roll)
            // Turns around the pivot, but always grows from its own middle.
            .translate(cx - px, cy - py)
            .scale(Math.max(scale, 0.001))
            .translate(-cx, -cy)
    )
}

/** Plane of the icon to screen. */
export const screenMatrix = ({ projection, axis }, origin, z = 0) =>
    new DOMMatrix([1, 0, 0, 1, ...origin])
        .translate(axis[0] * z, axis[1] * z)
        .multiply(projection)

/**
 * Swings a piece towards the viewer around a level line, like a flap. Returns
 * the view as seen from the swung piece.
 */
export const tiltView = (view, { tilt, hinge = 0 }) => {
    if (!tilt) return view
    const { projection, axis } = view
    const cos = Math.cos(tilt * RADIANS)
    const sin = Math.sin(tilt * RADIANS)
    const { a, b, c, d } = projection
    const down = [c * cos - axis[0] * sin, d * cos - axis[1] * sin]
    return {
        ...view,
        projection: new DOMMatrix([
            a,
            b,
            ...down,
            (c - down[0]) * hinge,
            (d - down[1]) * hinge,
        ]),
        axis: [axis[0] * cos + c * sin, axis[1] * cos + d * sin],
    }
}

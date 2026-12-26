/** Turns flat spring values ("glyph.lift") into the pose the renderer draws. */
export const toPose = (icon, values) => {
    const { orbit = 0, ...channels } = values
    const { pivots, hinge } = icon
    const pose = {
        body: { pivot: pivots?.body ?? [0, 0] },
        glyph: pivots?.glyph ? { pivot: pivots.glyph } : {},
    }
    for (const [key, raw] of Object.entries(channels)) {
        const path = key.split(".")
        const leaf = path.pop()
        let node = pose
        for (const part of path) node = node[part] ??= {}
        // A mark cannot sink into the face, nor a flap into the envelope: they
        // bounce off.
        node[leaf] = leaf === "lift" || leaf === "tilt" ? Math.abs(raw) : raw
    }
    // Pieces turn around themselves, not around the middle of the icon.
    for (const [index, piece] of Object.entries(pose.pieces ?? {})) {
        piece.pivot = pivots?.pieces?.[index]
        piece.hinge = hinge
    }
    if (orbit) {
        const angle = orbit * Math.PI * 2
        pose.x = (pose.x ?? 0) + Math.sin(angle) * 9
        pose.y = (pose.y ?? 0) + (Math.cos(angle) - 1) * 6
        pose.yaw = (pose.yaw ?? 0) + Math.sin(angle) * 22
    }
    return pose
}

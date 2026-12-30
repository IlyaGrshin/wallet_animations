// The crescent is a disc with a round shadow over it. Both circles, and the
// radius of the rounded horns, are read off the designed outline.
const DISC = { center: [-2.73, -0.47], radius: 51.14 }
const SHADOW = { center: [-22.85, -14.9], radius: 43.21 }
const HORN = 2.05

const OFFSET = SHADOW.center.map((v, i) => v - DISC.center[i])
const REST = Math.hypot(...OFFSET)
const AWAY = OFFSET.map((v) => v / REST)
const CLEAR = DISC.radius + SHADOW.radius
// Closer than this the shadow would sit inside the disc and cut a hole.
const CLOSEST = DISC.radius - SHADOW.radius + 6

const TURN = Math.PI * 2
const angle = (from, to) => Math.atan2(to[1] - from[1], to[0] - from[0])

// Cubics for an arc. `direction` is 1 for clockwise on screen, -1 against.
const arc = ([x, y], radius, from, to, direction) => {
    const span = ((((to - from) * direction) % TURN) + TURN) % TURN
    const count = Math.max(1, Math.ceil(span / (Math.PI / 2)))
    const step = (span / count) * direction
    const k = (4 / 3) * Math.tan(step / 4) * radius
    const at = (a, side) => [
        x + Math.cos(a) * radius - Math.sin(a) * side,
        y + Math.sin(a) * radius + Math.cos(a) * side,
    ]
    return Array.from({ length: count }, (_, i) => {
        const a = from + step * i
        const b = a + step
        return [at(a, 0), at(a, k), at(b, -k), at(b, 0)]
    })
}

// Outline of the moon with the shadow moved off by `full`, from 0 to 1.
const drawMoon = (full) => {
    const gap = Math.max(CLOSEST, REST + (CLEAR - REST) * full)
    const { center, radius } = DISC
    if (gap >= CLEAR - 0.01) return [arc(center, radius, 0, TURN - 1e-6, 1)]

    const shadow = center.map((v, i) => v + AWAY[i] * gap)
    // A horn is a small circle that touches the disc from inside and the
    // shadow from outside.
    const inner = radius - HORN
    const outer = SHADOW.radius + HORN
    const along = (gap * gap + inner * inner - outer * outer) / (2 * gap)
    const across = Math.sqrt(Math.max(0, inner * inner - along * along))
    const hornAt = (side) => [
        center[0] + AWAY[0] * along - AWAY[1] * across * side,
        center[1] + AWAY[1] * along + AWAY[0] * across * side,
    ]
    const top = hornAt(1)
    const bottom = hornAt(-1)

    return [
        [
            ...arc(
                center,
                radius,
                angle(center, top),
                angle(center, bottom),
                1
            ),
            ...arc(
                bottom,
                HORN,
                angle(center, bottom),
                angle(bottom, shadow),
                1
            ),
            ...arc(
                shadow,
                SHADOW.radius,
                angle(shadow, bottom),
                angle(shadow, top),
                -1
            ),
            ...arc(top, HORN, angle(top, shadow), angle(center, top), 1),
        ],
    ]
}

/**
 * `reshape` of the crescent. Drawn from the circles at rest too: swapping in
 * the designed outline, a hair different, would show as a jump once it stops.
 */
export const moonShape = (piece, { full = 0 }) =>
    piece.index === 0 ? drawMoon(full) : piece.contours

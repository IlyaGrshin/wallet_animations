// Path data as a list of [command, points], with absolute M, L, C and Z only.

const SIZES = { M: 2, L: 2, H: 1, V: 1, C: 6, Z: 0 }

export const parsePath = (d) => {
    const path = []
    let current = [0, 0]
    let start = current
    for (const [, letter, rest] of d.matchAll(
        /([A-Za-z])([^A-DF-Za-df-z]*)/g
    )) {
        const size = SIZES[letter]
        if (size === undefined) throw new Error(`unknown command ${letter}`)
        if (letter === "Z") {
            path.push(["Z", []])
            current = start
            continue
        }
        const numbers = (
            rest.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? []
        ).map(Number)
        for (let i = 0; i < numbers.length; i += size) {
            const values = numbers.slice(i, i + size)
            if (letter === "H") values.push(current[1])
            if (letter === "V") values.unshift(current[0])
            const points = []
            for (let j = 0; j < values.length; j += 2) {
                points.push([values[j], values[j + 1]])
            }
            current = points.at(-1)
            // Extra pairs after a move are lines.
            const isMove = letter === "M" && i === 0
            if (isMove) start = current
            path.push([isMove ? "M" : letter === "C" ? "C" : "L", points])
        }
    }
    return path
}

const CURVE_STEPS = 20

/** `[left, top, right, bottom]` of the outline itself, not of its handles. */
export const boundsOf = (path) => {
    const points = []
    let current
    for (const [command, own] of path) {
        if (command === "C") {
            const [a, b, c, d] = [current, ...own]
            for (let i = 0; i <= CURVE_STEPS; i++) {
                const t = i / CURVE_STEPS
                const s = 1 - t
                points.push(
                    [0, 1].map(
                        (k) =>
                            s ** 3 * a[k] +
                            3 * s * s * t * b[k] +
                            3 * s * t * t * c[k] +
                            t ** 3 * d[k]
                    )
                )
            }
        } else points.push(...own)
        current = own.at(-1) ?? current
    }
    const xs = points.map(([x]) => x)
    const ys = points.map(([, y]) => y)
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
}

export const formatPath = (path, format) =>
    path
        .map(([command, points]) => command + points.map(format).join(" "))
        .join("")

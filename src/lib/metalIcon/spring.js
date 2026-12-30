// Springs in Apple's terms: `duration` is the perceived length in seconds and
// `bounce` goes from 0 (no overshoot) towards 1. Same maths as SwiftUI.
export const spring = (duration, bounce = 0) => ({
    omega: (2 * Math.PI) / duration,
    zeta: 1 - bounce,
})

export const SMOOTH = spring(0.5)
export const SNAPPY = spring(0.5, 0.15)
export const BOUNCY = spring(0.5, 0.3)

// Speed that makes a resting spring swing out to `peak` before it returns.
const kickFor = (peak, { omega, zeta }) => {
    if (zeta >= 1) return peak * omega * Math.E
    const damped = Math.sqrt(1 - zeta * zeta)
    return peak * omega * Math.exp((zeta / damped) * Math.acos(zeta))
}

const STEP = 1 / 240
const MAX_FRAME = 1 / 15
const EPSILON = 0.001

const restOf = (key) => (/(scale|opacity|draw)$/.test(key) ? 1 : 0)

/**
 * A set of named values, each on its own spring. Values keep their velocity
 * when they get a new target, so a motion can be interrupted at any moment.
 */
export const createSprings = () => {
    const channels = new Map()
    let queue = []
    let tweens = []

    const get = (key) => {
        if (!channels.has(key)) {
            const rest = restOf(key)
            channels.set(key, {
                value: rest,
                velocity: 0,
                target: rest,
                rest,
                spring: SMOOTH,
                // Spinning values look the same every `period`.
                period: key === "yaw" ? 360 : 0,
            })
        }
        return channels.get(key)
    }

    const nearestRest = ({ rest, period }, value) =>
        period ? Math.round(value / period) * period : rest

    const actions = {
        set: (key, { value }) =>
            Object.assign(get(key), { value, target: value, velocity: 0 }),
        to: (key, { value, spring: next }) => {
            const channel = get(key)
            // Counted from the turn it is on, so a spinning icon goes on from
            // there and does not unwind.
            const turns = channel.period
                ? nearestRest(channel, channel.target)
                : 0
            channel.target = turns + value
            channel.spring = next
        },
        rest: (key, { spring: next }) => {
            const channel = get(key)
            channel.target = nearestRest(channel, channel.target)
            channel.spring = next
        },
        nudge: (key, { value, spring: next }) => {
            const channel = get(key)
            channel.velocity += kickFor(value, next)
            channel.spring = next
        },
        spin: (key, { value, spring: next }) => {
            const channel = get(key)
            channel.period = Math.abs(value)
            // Quick taps add turns, but never more than two ahead.
            const ahead = Math.abs(channel.target - channel.value)
            if (ahead < channel.period * 1.5) channel.target += value
            channel.spring = next
        },
        tween: (key, { duration }) => {
            tweens = tweens.filter((tween) => tween.key !== key)
            tweens.push({ key, duration, time: 0 })
        },
    }

    const run = ({ action, key, ...options }) => actions[action](key, options)

    /** Drops scheduled steps and sends every value home from where it is. */
    const release = () => {
        queue = []
        for (const channel of channels.values()) {
            channel.target = nearestRest(channel, channel.target)
        }
    }

    /** Stops everything at once, at rest. */
    const reset = () => {
        queue = []
        tweens = []
        channels.clear()
    }

    const play = (steps) => {
        release()
        for (const { at = 0, ...step } of steps) {
            if (at) queue.push({ ...step, time: at })
            else run(step)
        }
    }

    /** Moves time forward. Returns false once everything has come to rest. */
    const advance = (elapsed) => {
        const frame = Math.min(elapsed, MAX_FRAME)
        for (const step of queue) step.time -= frame
        const due = queue.filter(({ time }) => time <= 0)
        queue = queue.filter(({ time }) => time > 0)
        due.forEach(run)

        for (const tween of tweens) tween.time += frame
        tweens = tweens.filter(({ time, duration }) => time < duration)

        const steps = Math.max(1, Math.round(frame / STEP))
        const dt = frame / steps
        let isMoving = queue.length > 0 || tweens.length > 0
        for (const channel of channels.values()) {
            const { omega, zeta } = channel.spring
            for (let i = 0; i < steps; i++) {
                const pull = omega * omega * (channel.target - channel.value)
                const drag = 2 * zeta * omega * channel.velocity
                channel.velocity += (pull - drag) * dt
                channel.value += channel.velocity * dt
            }
            const isResting =
                Math.abs(channel.velocity) < EPSILON * omega &&
                Math.abs(channel.target - channel.value) < EPSILON
            if (!isResting) {
                isMoving = true
                continue
            }
            channel.velocity = 0
            // Fold finished turns away, so the next one starts from zero.
            if (channel.period) channel.target %= channel.period
            channel.value = channel.target
        }
        return isMoving
    }

    const read = (key) => channels.get(key)?.value ?? restOf(key)

    const snapshot = () => {
        const values = {}
        for (const [key, { value }] of channels) values[key] = value
        for (const { key, time, duration } of tweens) {
            values[key] = time / duration
        }
        return values
    }

    return { get, read, play, release, reset, advance, snapshot }
}

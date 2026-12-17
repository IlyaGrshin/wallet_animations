import {
    hexToOklch,
    hueTurn,
    shiftOklch,
} from "../../../components/Gradient/color"

export const DEFAULT_ACCENT = "#30a1f5"

// The Figma card lights the accent with blend modes: two accent glows at
// plus-lighter (40% and 32%) under black at soft-light 80%. Worked through
// for #30a1f5 that gives the base #1172ed and glow peaks #1cccff and #19b8ff;
// these are the same moves as OKLCH offsets, so any accent gets them evenly
// instead of however its sRGB channels happen to clip.
const SHIFTS = {
    base: { dl: -0.113, cScale: 1.29, turn: 12 },
    glowLeft: { dl: 0.102, cScale: 0.92, turn: 21 },
    glowTop: { dl: 0.055, cScale: 0.98, turn: 10 },
}

// Which way the hue turns depends on the hue, as it did in the blend: the
// darker base leans to the nearest deep hue (red, blue) and the glows to the
// nearest bright one (yellow, cyan), never past it. On #30a1f5 that is the
// Figma +12 / -21 / -10; on gold it is amber under yellow, not olive under
// peach. Hues far from any anchor (greens for the base) barely turn: the
// full turn holds within NEAR degrees and fades out by FAR.
const DEEP_HUES = [29, 264]
const BRIGHT_HUES = [110, 195]
const NEAR = 60
const FAR = 120

const turnToward = (hue, anchors, turn) => {
    const [delta] = anchors
        .map((anchor) => hueTurn(hue, anchor))
        .toSorted((a, b) => Math.abs(a) - Math.abs(b))
    const distance = Math.abs(delta)
    const reach = Math.min(1, Math.max(0, (FAR - distance) / (FAR - NEAR)))
    return Math.sign(delta) * Math.min(turn, distance) * reach
}

const shift = (accent, hue, { turn, ...rest }, anchors) =>
    shiftOklch(accent, { ...rest, dh: turnToward(hue, anchors, turn) })

// White text needs a mid-tone card: a white accent would turn it pale grey
// and a black one into a void, so the accent's lightness is held in this
// range first. #30a1f5 (L 0.687) passes through untouched. A colorless
// accent comes from a black-and-white logo, so its card goes graphite
// instead of mid grey.
const MIN_L = 0.45
const MAX_L = 0.75
const NEUTRAL_CHROMA = 0.04
const NEUTRAL_L = 0.38

const clampLightness = (hex) => {
    const [l, c] = hexToOklch(hex)
    const target =
        c < NEUTRAL_CHROMA ? NEUTRAL_L : Math.min(MAX_L, Math.max(MIN_L, l))
    return target === l ? hex : shiftOklch(hex, { dl: target - l })
}

export const cardColors = (input) => {
    const accent = clampLightness(input)
    const [, , hue] = hexToOklch(accent)
    return {
        "--accent": accent,
        "--base": shift(accent, hue, SHIFTS.base, DEEP_HUES),
        "--glow-left": shift(accent, hue, SHIFTS.glowLeft, BRIGHT_HUES),
        "--glow-top": shift(accent, hue, SHIFTS.glowTop, BRIGHT_HUES),
    }
}

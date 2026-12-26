// The metals icons are made of: the colours of every paint, from the start of
// its gradient to the end. Where a gradient runs is up to the artwork, in
// icons/art. The glyph stands on the body and is lighter, to read against it.
const RIM = ["rgb(88 111 146 / 0)", "#fbfdfe", "rgb(226 240 255 / 0)"]

export const MATERIALS = {
    steel: {
        body: {
            side: ["#304e71", "#a7c8fa"],
            sideStroke: ["#537199", "#96b6e6"],
            face: ["#ebf1fc", "#a6b9db", "#87afec"],
            faceStroke: ["#586f92", "#b8d7ff", "#e2f0ff"],
            rim: RIM,
        },
        glyph: {
            shadow: "rgb(21 58 102 / 0.1)",
            side: ["#304e71", "#a7c8fa"],
            sideStroke: ["#537199", "#96b6e6"],
            face: ["#f8faff", "#bbcceb", "#87afec"],
            faceStroke: ["#586f92", "#b8d7ff", "#e2f0ff"],
            rim: RIM,
        },
    },
    red: {
        body: {
            side: ["#53000a", "#ff8284"],
            sideStroke: ["#3f000a", "#f5615a"],
            face: ["#ff9b94", "#990013", "#de0111"],
            faceStroke: ["#7d2231", "#c4151c", "#ffd4d5"],
            rim: RIM,
        },
        glyph: {
            shadow: "rgb(107 19 26 / 0.3)",
            side: ["#53000a", "#ff8c84"],
            sideStroke: ["#380009", "#dd706b"],
            face: ["#fff5f4", "#e796a0"],
            faceStroke: ["#7d2231", "#c4151c", "#fee4e5"],
            rim: ["rgb(146 88 111 / 0)", "#fbfdfe", "rgb(226 240 255 / 0)"],
        },
    },
}

export const PAINTS = ["side", "sideStroke", "face", "faceStroke", "rim"]

/**
 * Puts the colours of a material on the `body` or the `glyph` of an artwork.
 * A paint with `colors` of its own keeps them.
 */
export const withMaterial = (art, name) => {
    const part = art[name]
    if (!part) return undefined
    const material = MATERIALS[art.material][name]
    const paints = PAINTS.filter((key) => part[key]).map((key) => {
        const { line, at, colors = material[key] } = part[key]
        return [key, { line, stops: at.map((v, i) => [v, colors[i]]) }]
    })
    return { ...part, shadow: material.shadow, ...Object.fromEntries(paints) }
}

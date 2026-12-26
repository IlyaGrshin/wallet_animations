// Swaps the colours of an export for the name of the metal they belong to.
import { MATERIALS, PAINTS } from "../../src/lib/metalIcon/materials.js"

const colorsOf = ({ stops }) => stops.map(([, color]) => color)
const isSame = (a, b) => a.join() === b.join()

const findMaterial = ({ side }) => {
    const found = Object.entries(MATERIALS).find(([, { body }]) =>
        isSame(body.side, colorsOf(side))
    )
    if (found) return found
    throw new Error(
        `no metal has walls of ${colorsOf(side).join(" and ")}. ` +
            "Add it to src/lib/metalIcon/materials.js"
    )
}

/** A paint keeps `colors` only where Figma departs from the metal. */
const strip = (part, material) => {
    const { shadow, ...rest } = part
    if (shadow !== material.shadow) {
        throw new Error(`the shadow is ${shadow}, not ${material.shadow}`)
    }
    for (const key of PAINTS.filter((name) => part[name])) {
        const colors = colorsOf(part[key])
        rest[key] = {
            line: part[key].line,
            at: part[key].stops.map(([offset]) => offset),
            ...(!isSame(colors, material[key]) && { colors }),
        }
    }
    return rest
}

export const toMaterial = ({ center, body, glyph }) => {
    const [name, material] = findMaterial(body)
    return {
        center,
        material: name,
        body: strip(body, material.body),
        ...(glyph && { glyph: strip(glyph, material.glyph) }),
    }
}

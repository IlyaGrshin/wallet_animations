// Reads the painted shapes out of a Figma SVG export. Not a general SVG parser:
// it knows the flat, transform-free markup Figma writes and nothing else.

const TAG = /<(\/?)([\w:]+)([^>]*?)(\/?)>/g
const ATTRIBUTE = /([\w:-]+)="([^"]*)"/g
const attributesOf = (source) =>
    Object.fromEntries(
        [...source.matchAll(ATTRIBUTE)].map(([, name, value]) => [name, value])
    )

const round = (value) => Math.round(value * 100) / 100

/** "#153A66" and an opacity to the notation the engine reads. */
export const toColor = (hex, opacity = 1) => {
    if (opacity === 1) return hex.toLowerCase()
    const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    return `rgb(${channels.join(" ")} / ${opacity})`
}

const readNodes = (source) => {
    const root = { tag: "root", attributes: {}, children: [] }
    const stack = [root]
    const byId = new Map()
    for (const [, isClosing, tag, rest, isEmpty] of source.matchAll(TAG)) {
        if (isClosing) {
            stack.pop()
            continue
        }
        const node = { tag, attributes: attributesOf(rest), children: [] }
        stack.at(-1).children.push(node)
        if (node.attributes.id) byId.set(node.attributes.id, node)
        if (!isEmpty) stack.push(node)
    }
    return { svg: root.children.find(({ tag }) => tag === "svg"), byId }
}

const toGradient = ({ attributes, children }) => ({
    line: ["x1", "y1", "x2", "y2"].map((key) => Number(attributes[key])),
    stops: children.map(({ attributes: stop }) => [
        round(Number(stop.offset ?? 0)),
        toColor(stop["stop-color"], Number(stop["stop-opacity"] ?? 1)),
    ]),
})

/**
 * Every path in paint order as `{ d, paint, isStroke, opacity, blend }`, where
 * `paint` is a colour or a `{ line, stops }` gradient.
 */
export const readShapes = (source) => {
    const { svg, byId } = readNodes(source)
    if (!svg) throw new Error("not an SVG file")
    const paintOf = (value) => {
        if (!value?.startsWith("url(")) return value
        return toGradient(byId.get(value.slice(5, -1)))
    }

    const shapes = []
    const visit = (node, inherited) => {
        const { tag, attributes } = node
        if (tag === "defs" || tag === "mask") return
        const own = {
            opacity:
                inherited.opacity *
                Number(attributes.opacity ?? 1) *
                Number(attributes["fill-opacity"] ?? 1),
            blend:
                attributes.style?.match(/mix-blend-mode:\s*([\w-]+)/)?.[1] ??
                inherited.blend,
            // Figma draws an inside stroke through a mask.
            isMasked: inherited.isMasked || Boolean(attributes.mask),
        }
        const d =
            attributes.d ??
            byId.get(attributes["xlink:href"]?.slice(1))?.attributes.d
        const { fill, stroke } = attributes
        const paint = paintOf(stroke ?? fill)
        if (d && paint) {
            shapes.push({
                d,
                paint,
                isStroke: Boolean(stroke) || own.isMasked,
                opacity: own.opacity,
                blend: own.blend,
            })
        }
        for (const child of node.children) visit(child, own)
    }
    visit(svg, { opacity: 1, blend: "source-over", isMasked: false })

    const [, , width, height] = svg.attributes.viewBox.split(" ").map(Number)
    return { width, height, shapes }
}

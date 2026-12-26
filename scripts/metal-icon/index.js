// Turns an SVG export of the Icon Extrude 3D Figma plugin into the flat artwork
// the MetalIcon engine extrudes again. Figma stays the source of truth: export
// and re-run after the icon changes there.
//
//   1. Select the whole 112 x 112 icon frame in Figma and export it as SVG.
//   2. yarn icons:metal path/to/lock.svg [more.svg ...]
//
// The file name becomes the icon name. Name what is drawn, not where it is used,
// in SF Symbols words: checkmarkCircle, not success.
//
// If only the group inside the frame can be exported, add its position in the
// frame: --at 14.15,6.25
import { access, readFile, writeFile } from "node:fs/promises"
import { basename, dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"
import { toArt } from "./art.js"
import { toMaterial } from "./material.js"
import { readShapes } from "./svg.js"

const ICONS_DIR = join(
    dirname(fileURLToPath(import.meta.url)),
    "../../src/lib/metalIcon/icons"
)
const FRAME = 112

// A gentle sway to start from. The rest of the vocabulary is in steps.js.
const starter = (name) => `import art from "./art/${name}.json"
import { nudge, SWAY } from "../steps"

export default {
    name: "${name}",
    art,
    signature: [nudge("yaw", 16, SWAY)],
}
`

const exists = (path) =>
    access(path).then(
        () => true,
        () => false
    )

const convert = async (file, at) => {
    const name = basename(file, ".svg")
    if (!/^[a-z][A-Za-z0-9]*$/.test(name)) {
        throw new Error("name the file in camelCase, like faceId.svg")
    }
    const { width, height, shapes } = readShapes(await readFile(file, "utf8"))
    // Frames in the file are a hair larger, and the export rounds them up.
    const isFrame = [width, height].every((v) => Math.abs(v - FRAME) <= 1)
    if (!isFrame && !at) {
        throw new Error(
            `expected a ${FRAME} x ${FRAME} frame, got ${width} x ${height}. ` +
                "Export the whole frame or pass --at x,y"
        )
    }
    const art = toMaterial(toArt(shapes, at ?? [0, 0]))
    await writeFile(
        join(ICONS_DIR, "art", `${name}.json`),
        `${JSON.stringify(art)}\n`
    )
    const depths = [art.body, art.glyph]
        .filter(Boolean)
        .map(({ depth }) => depth)
    console.log(
        `${name.padEnd(24)} ${art.material}, depth ${depths.join(" + ")}`
    )

    const module = join(ICONS_DIR, `${name}.js`)
    if (await exists(module)) return
    await writeFile(module, starter(name))
    console.log(
        `${" ".repeat(25)}new icon: write its motion in icons/${name}.js and ` +
            "add it to ICONS in src/pages/prototypes/MetalIcons/index.jsx"
    )
}

const { values, positionals } = parseArgs({
    options: { at: { type: "string" } },
    allowPositionals: true,
})
const at = values.at?.split(",").map(Number)
const isBadAt = at && (at.length !== 2 || !at.every(Number.isFinite))
if (!positionals.length || isBadAt || (at && positionals.length > 1)) {
    console.error(
        "Usage: yarn icons:metal <icon.svg ...> | <icon.svg> --at x,y"
    )
    process.exit(1)
}
for (const file of positionals) {
    try {
        await convert(file, at)
    } catch (error) {
        console.error(`${basename(file)}: ${error.message}`)
        process.exitCode = 1
    }
}

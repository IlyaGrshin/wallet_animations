import PropTypes from "prop-types"

import { HeatmapTile, SkeletonTile, MAP_ASPECT } from "./HeatmapTile"
import { squarify } from "./treemap"

import * as styles from "./MarketHeatmap.module.scss"

const SKELETON_COUNT = 25

const SKELETON_ROWS = Array.from({ length: SKELETON_COUNT }, (_, i) => ({
    symbol: `s${i}`,
    weight: 0.8 ** i,
}))

// Squarify must see the rendered proportions: lay out in map units, then
// convert the vertical axis back to percentages. `areaExponent` compresses
// the weight spread so the market leaders do not swallow the map.
const layoutRows = (rows, areaExponent) => {
    const height = 100 / MAP_ASPECT
    return squarify(
        rows.map((row) => row.weight ** areaExponent),
        100,
        height
    ).map((rect) => ({
        x: rect.x,
        y: (rect.y / height) * 100,
        w: rect.w,
        h: (rect.h / height) * 100,
    }))
}

// Diverging scale in three tiers per side; `steps` are the absolute
// percent moves where tiers 2 and 3 begin, tuned to each market's volatility.
const toneOf = (change, [mid, strong]) => {
    const move = Math.abs(change)
    const strength = move >= strong ? 3 : move >= mid ? 2 : 1
    return `${change < 0 ? "loss" : "gain"}${strength}`
}

/**
 * Squarified heatmap for any market. Tiles are sized by `weight` (volume,
 * market cap...) and toned by `change`; `rows` stays null while loading and
 * the map paints a skeleton in place.
 */
const Heatmap = ({ rows, areaExponent = 0.5, toneSteps = [1, 3] }) => {
    const loading = !rows
    const tiles = rows ?? SKELETON_ROWS
    const rects = layoutRows(tiles, areaExponent)

    return (
        <div className={styles.map}>
            <div className={styles.tiles}>
                {tiles.map((row, index) =>
                    loading ? (
                        <SkeletonTile
                            key={row.symbol}
                            x={rects[index].x}
                            y={rects[index].y}
                            w={rects[index].w}
                            h={rects[index].h}
                        />
                    ) : (
                        <HeatmapTile
                            key={row.symbol}
                            symbol={row.symbol}
                            change={row.change}
                            tone={toneOf(row.change, toneSteps)}
                            x={rects[index].x}
                            y={rects[index].y}
                            w={rects[index].w}
                            h={rects[index].h}
                        />
                    )
                )}
            </div>
        </div>
    )
}

Heatmap.propTypes = {
    rows: PropTypes.arrayOf(
        PropTypes.shape({
            symbol: PropTypes.string.isRequired,
            change: PropTypes.number.isRequired,
            weight: PropTypes.number.isRequired,
        })
    ),
    areaExponent: PropTypes.number,
    toneSteps: PropTypes.arrayOf(PropTypes.number),
}

export default Heatmap

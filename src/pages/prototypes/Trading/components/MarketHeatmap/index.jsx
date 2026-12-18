import { useRef, useState } from "react"

import SectionHeader from "../../../../../components/SectionHeader"
import SegmentedControl from "../../../../../components/SegmentedControl"
import TabContent from "../../../../../components/Tabs/TabContent"

import { useSkin } from "../../../../../hooks/DeviceProvider"
import useSquircleClip from "../../../../../hooks/useSquircleClip"

import useAssets from "../../../../../hooks/useAssets"
import useXStocks from "../../../../../hooks/useXStocks"

import Heatmap from "./Heatmap"
import { cryptoTiles, stockTiles, CRYPTO_MAP, STOCK_MAP } from "./markets"

import * as styles from "./MarketHeatmap.module.scss"

const MARKETS = ["Crypto", "Stocks"]

const UPDATED_AT_FORMAT = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
})

const formatUpdatedAt = (date) => `Today at ${UPDATED_AT_FORMAT.format(date)}`

// SectionList's corner shape, so the map reads as one of its cards.
const APPLE_RADIUS = 26
const MATERIAL_RADIUS = 16
const SMOOTHING = 0.6

// One section, one map per market: the title keeps its place and a compact
// segmented control on the header's trailing edge picks the market. Both
// feeds stay subscribed while the section is mounted, so switching never
// flashes the skeleton. The maps slide like Tabs content inside a card:
// the rounded viewport stays put and clips, so corners never shear.
const MarketHeatmap = () => {
    const [marketIndex, setMarketIndex] = useState(0)
    const crypto = useAssets()
    const stocks = useXStocks()
    const { updatedAt } = marketIndex === 0 ? crypto : stocks
    const { isApple } = useSkin()
    const viewportRef = useRef(null)
    useSquircleClip(viewportRef, {
        radius: isApple ? APPLE_RADIUS : MATERIAL_RADIUS,
        smoothing: SMOOTHING,
    })

    return (
        <section data-header="" data-footer="">
            <div className={styles.header}>
                <SectionHeader title="Market heatmap" />
                <div className={styles.switcher}>
                    <SegmentedControl
                        segments={MARKETS}
                        onChange={setMarketIndex}
                        size="small"
                    />
                </div>
            </div>
            <div ref={viewportRef} className={styles.viewport}>
                <TabContent activeIndex={marketIndex}>
                    {marketIndex === 0 ? (
                        <Heatmap
                            rows={
                                crypto.assets
                                    ? cryptoTiles(crypto.assets)
                                    : null
                            }
                            {...CRYPTO_MAP}
                        />
                    ) : (
                        <Heatmap
                            rows={
                                stocks.assets ? stockTiles(stocks.assets) : null
                            }
                            {...STOCK_MAP}
                        />
                    )}
                </TabContent>
            </div>
            <SectionHeader
                type="Footer"
                title={
                    updatedAt ? formatUpdatedAt(updatedAt) : "Today at 00:00"
                }
            />
        </section>
    )
}

export default MarketHeatmap

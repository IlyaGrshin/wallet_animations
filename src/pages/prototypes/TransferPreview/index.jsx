import { useState } from "react"

import Page from "../../../components/Page"
import { BackButton } from "../../../lib/twa"
import useAssets from "../../../hooks/useAssets"

import TransferCard from "./TransferCard"
import AssetPreview from "./AssetPreview"
import Tile from "./Tile"
import VirtualGrid from "./VirtualGrid"
import useXStocks from "./useXStocks"
import { DEFAULT_ACCENT } from "./colors"

import * as styles from "./TransferPreview.module.scss"

const PLACEHOLDER_COUNT = 3

// The Figma card first, then the same card for every asset Color Asset Page
// lists and for the xStocks, to see how the accent-driven colors hold up
// across hues. The feed streams prices; the cards keep the first snapshot
// and never change after.
export default function TransferPreview() {
    const { assets } = useAssets()
    const stocks = useXStocks()
    const [snapshot, setSnapshot] = useState(null)
    if (!snapshot && assets) setSnapshot(assets)
    const rows = snapshot
        ? [...snapshot, ...(stocks ?? [])]
        : Array.from({ length: PLACEHOLDER_COUNT }, () => null)

    const renderTile = (index) => {
        if (index === 0) {
            return (
                <Tile key="gram" caption={`Gram · ${DEFAULT_ACCENT}`}>
                    <TransferCard amount="16.5" fiat="$50.32" />
                </Tile>
            )
        }
        const asset = rows[index - 1]
        return <AssetPreview key={asset?.quoteSymbol ?? index} asset={asset} />
    }

    return (
        <>
            <BackButton />
            <Page>
                <div className={styles.page}>
                    <VirtualGrid count={rows.length + 1}>
                        {renderTile}
                    </VirtualGrid>
                </div>
            </Page>
        </>
    )
}

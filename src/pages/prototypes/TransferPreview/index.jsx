import { useState } from "react"

import Page from "../../../components/Page"
import { BackButton } from "../../../lib/twa"
import useAssets from "../../../hooks/useAssets"

import AssetPreview from "./AssetPreview"
import VirtualGrid from "./VirtualGrid"
import useXStocks from "./useXStocks"

import * as styles from "./TransferPreview.module.scss"

const PLACEHOLDER_COUNT = 3

// The transfer card for every asset Color Asset Page lists and for the
// xStocks, to see how the accent-driven colors hold up across hues. The
// feed streams prices; the cards keep the first snapshot and never change
// after.
export default function TransferPreview() {
    const { assets } = useAssets()
    const stocks = useXStocks()
    const [snapshot, setSnapshot] = useState(null)
    if (!snapshot && assets) setSnapshot(assets)
    const rows = snapshot
        ? [...snapshot, ...(stocks ?? [])]
        : Array.from({ length: PLACEHOLDER_COUNT }, () => null)

    return (
        <>
            <BackButton />
            <Page>
                <div className={styles.page}>
                    <VirtualGrid count={rows.length}>
                        {(index) => (
                            <AssetPreview
                                key={rows[index]?.quoteSymbol ?? index}
                                asset={rows[index]}
                            />
                        )}
                    </VirtualGrid>
                </div>
            </Page>
        </>
    )
}

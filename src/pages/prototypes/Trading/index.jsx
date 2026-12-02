import Text from "../../../components/Text"
import Page from "../../../components/Page"
import SectionList from "../../../components/SectionList"

import MarketHeatmap from "./components/MarketHeatmap"
import EarningsCalendar from "./components/EarningsCalendar"
import AssetList from "./components/AssetList"

import useAssets from "../../../hooks/useAssets"

import * as styles from "./Trading.module.scss"

function Trading() {
    const { error } = useAssets()

    if (error) {
        return (
            <Page>
                <div className={`${styles.center} ${styles.error}`}>
                    <Text variant="body">Error loading assets</Text>
                </div>
            </Page>
        )
    }

    return (
        <Page>
            <SectionList>
                <MarketHeatmap />
                <EarningsCalendar />
                <AssetList />
            </SectionList>
        </Page>
    )
}

export default Trading

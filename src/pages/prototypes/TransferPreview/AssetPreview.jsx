import PropTypes from "prop-types"
import cx from "clsx"

import { useRedactionClassName, waveRef } from "../../../components/Skeleton"
import { useAccentColor } from "../../../hooks/useAccentColor"

import TransferCard from "./TransferCard"
import Tile from "./Tile"

import * as styles from "./TransferPreview.module.scss"

// Every asset gets the same transfer, so the cards differ only by color.
const FIAT = 50.32

const usd = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
})

const coins = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 4 })

// One asset from the Color Asset Page feed, its accent taken from the logo
// the same way that page does. The card waits as a skeleton until the
// accent is known, so it never flashes the default blue.
export default function AssetPreview({ asset }) {
    const hex = useAccentColor(asset?.image)
    const placeholder = useRedactionClassName(true)

    return (
        <Tile caption={asset ? `${asset.name} · ${hex ?? "…"}` : "…"}>
            {asset && hex ? (
                <TransferCard
                    amount={coins.format(FIAT / asset.current_price)}
                    fiat={usd.format(FIAT)}
                    accent={hex}
                    icon={asset.image}
                    currency={asset.name}
                />
            ) : (
                <div className={styles.frame}>
                    <div
                        ref={waveRef}
                        className={cx(styles.placeholder, placeholder)}
                    />
                </div>
            )}
        </Tile>
    )
}

AssetPreview.propTypes = {
    asset: PropTypes.shape({
        image: PropTypes.string,
        name: PropTypes.string,
        current_price: PropTypes.number,
    }),
}

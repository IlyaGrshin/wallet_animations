import PropTypes from "prop-types"

import FitText from "../../../components/FitText"

import logo from "./assets/logo.svg"

import { cardColors } from "./colors"

import * as styles from "./TransferPreview.module.scss"

// The number keeps a thin space from the coin and 16px from each card edge
const THIN_SPACE = "\u2009"
const AMOUNT_ROW_SHARE = 220 / 252

// The picture a transfer shows in a Telegram message (Figma 1744:2438): the
// amount on the coin, its value in dollars below. Drawn at 252 x 157.5 and
// scaled to the width of its container, like an image would be. Every color
// on it comes from `accent` (see colors.js); `icon` is the asset's logo.
export default function TransferCard({ amount, fiat, accent, icon, currency }) {
    return (
        <div className={styles.frame}>
            <div
                className={styles.card}
                role="img"
                aria-label={`${amount} ${currency}, ${fiat}`}
                style={cardColors(accent)}
            >
                <span className={styles.glowLeft} />
                <span className={styles.glowTop} />

                <img className={styles.logo} src={logo} alt="" />

                <FitText
                    className={styles.amountRow}
                    minScale={0.3}
                    fill={AMOUNT_ROW_SHARE}
                >
                    <span className={styles.coin}>
                        <img className={styles.coinIcon} src={icon} alt="" />
                    </span>
                    <span className={styles.amount}>
                        {THIN_SPACE}
                        {amount}
                    </span>
                </FitText>

                <span className={styles.fiat}>{fiat}</span>
            </div>
        </div>
    )
}

TransferCard.propTypes = {
    amount: PropTypes.string.isRequired,
    fiat: PropTypes.string.isRequired,
    accent: PropTypes.string.isRequired,
    icon: PropTypes.string.isRequired,
    currency: PropTypes.string.isRequired,
}

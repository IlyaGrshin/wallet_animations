import PropTypes from "prop-types"

import Text from "../../../components/Text"

import * as styles from "./TransferPreview.module.scss"

// A grid cell: the card, and under it what it was drawn from
export default function Tile({ caption, children }) {
    return (
        <div className={styles.tile}>
            {children}
            <div className={styles.caption}>
                <Text variant="subheadline2" weight="medium">
                    {caption}
                </Text>
            </div>
        </div>
    )
}

Tile.propTypes = {
    caption: PropTypes.string.isRequired,
    children: PropTypes.node.isRequired,
}

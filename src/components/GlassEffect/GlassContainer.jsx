import PropTypes from "prop-types"
import cx from "clsx"
import * as styles from "./GlassContainer.module.scss"

/**
 * iOS 27 glass surface: a backdrop filter for the material and a shadow stack
 * for the lit edges, contour and drop shadow. With children it wraps them; with
 * none it renders the layer into a positioned parent. Tuned through the
 * `--glass-surface-*` tokens. A host with filter, opacity, clip-path or mask
 * blanks the backdrop. An element that scales takes the `glass` mixin instead.
 * @example
 * <GlassContainer className={styles.bar}>{children}</GlassContainer>
 */
const GlassContainer = ({ children, className = "", style = {}, ...rest }) => {
    const glass = <div className={styles.glass} aria-hidden="true" />

    if (!children) return glass

    return (
        <div className={cx(styles.root, className)} style={style} {...rest}>
            {glass}
            {children}
        </div>
    )
}

GlassContainer.propTypes = {
    children: PropTypes.node,
    className: PropTypes.string,
    style: PropTypes.object,
}

export default GlassContainer

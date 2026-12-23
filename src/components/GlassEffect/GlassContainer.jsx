import PropTypes from "prop-types"
import cx from "clsx"
import * as styles from "./GlassContainer.module.scss"

/**
 * iOS 27 glass surface in two layers: a wide translucent blur, then the
 * material, a backdrop filter with a shadow stack for the lit edges, contour
 * and drop shadow. With children it wraps them; with none it renders the layers
 * into a positioned parent. Tuned through the `--glass-surface-*` tokens. A
 * host with filter, opacity, clip-path or mask blanks the backdrop.
 * @example
 * <GlassContainer className={styles.bar}>{children}</GlassContainer>
 */
const GlassContainer = ({ children, className = "", style = {}, ...rest }) => {
    const glass = (
        <>
            <div className={styles.diffusion} aria-hidden="true" />
            <div className={styles.glass} aria-hidden="true" />
        </>
    )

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

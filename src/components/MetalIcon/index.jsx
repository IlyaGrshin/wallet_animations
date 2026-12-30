import PropTypes from "prop-types"

import { CANVAS, FRAME } from "../../lib/metalIcon/renderer"

import { useMetalIcon } from "./useMetalIcon"
import * as styles from "./MetalIcon.module.scss"

/**
 * Extruded metal illustration rendered in real 3D. Tap plays the motion, drag
 * turns the icon. The ref exposes `play()`.
 * @param {object} props.icon Default export of lib/metalIcon/icons/<name>.js.
 * @param {string} props.label Accessible name.
 * @param {"signature"|"entrance"|"turn"|"glint"|"loop"} [props.mode]
 *   What a tap plays. `loop` repeats the signature motion by itself.
 * @param {number} [props.size] Side of the 112-unit artwork frame, in px.
 * @param {boolean} [props.autoPlay] Enter with a motion once on screen.
 * @example
 * import lock from "../../lib/metalIcon/icons/lock"
 * <MetalIcon icon={lock} label="Lock" autoPlay />
 */
const MetalIcon = ({
    ref,
    icon,
    label,
    mode = "signature",
    size = 112,
    autoPlay = false,
}) => {
    const canvasRef = useMetalIcon({ ref, icon, mode, size, autoPlay })

    return (
        <button
            type="button"
            className={styles.root}
            aria-label={label}
            style={{
                "--icon-size": `${size}px`,
                "--icon-canvas": CANVAS / FRAME,
            }}
        >
            <canvas ref={canvasRef} className={styles.canvas} />
        </button>
    )
}

MetalIcon.propTypes = {
    ref: PropTypes.oneOfType([PropTypes.func, PropTypes.object]),
    icon: PropTypes.shape({
        name: PropTypes.string.isRequired,
        art: PropTypes.object.isRequired,
        signature: PropTypes.array.isRequired,
    }).isRequired,
    label: PropTypes.string.isRequired,
    mode: PropTypes.oneOf(["signature", "entrance", "turn", "glint", "loop"]),
    size: PropTypes.number,
    autoPlay: PropTypes.bool,
}

export default MetalIcon

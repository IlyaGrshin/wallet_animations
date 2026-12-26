import PropTypes from "prop-types"

import { RegularButton } from "../../../components/Button"
import MetalIcon from "../../../components/MetalIcon"
import ModalView from "../../../components/ModalView"
import StartView from "../../../components/StartView"

import * as styles from "./MetalIcons.module.scss"

/** One icon the way a product screen shows it: it enters and plays once. */
const ScreenPreview = ({ isOpen, onClose, icon, title }) => (
    <ModalView isOpen={isOpen} onClose={onClose} aria-label={title}>
        <div className={styles.screen}>
            {icon && <MetalIcon icon={icon} label={title} autoPlay />}
            <StartView
                title={title ?? ""}
                description="The icon enters with the screen and plays once."
            />
            <RegularButton
                variant="filled"
                label="Continue"
                onClick={onClose}
                isFill
            />
        </div>
    </ModalView>
)

ScreenPreview.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    icon: PropTypes.object,
    title: PropTypes.string,
}

export default ScreenPreview

import { useRef, useState } from "react"

import Page from "../../../components/Page"
import MetalIcon from "../../../components/MetalIcon"
import SegmentedControl from "../../../components/SegmentedControl"
import Tappable from "../../../components/Tappable"
import Text from "../../../components/Text"
import { RegularButton } from "../../../components/Button"
import useModal from "../../../hooks/useModal"
import { BackButton } from "../../../lib/twa"

import ScreenPreview from "./ScreenPreview"
import * as styles from "./MetalIcons.module.scss"

// The catalog shows them all. A screen imports the one file it needs.
const modules = import.meta.glob("../../../lib/metalIcon/icons/*.js", {
    eager: true,
    import: "default",
})
const iconOf = (name) => modules[`../../../lib/metalIcon/icons/${name}.js`]

const MODES = ["signature", "entrance", "turn", "glint", "loop"]
const MODE_LABELS = ["Signature", "Entrance", "Turn", "Glint", "Loop"]
const STAGGER_MS = 60

const ICONS = [
    ["at", "Enter Email"],
    ["mail", "Email Code"],
    ["lock", "Set Passcode"],
    ["faceId", "Face ID"],
    ["profile", "KYC Checklist"],
    ["success", "Request Received"],
    ["moon", "No History Yet"],
    ["clock", "P2P Unavailable"],
    ["sparkles", "How It Works"],
    ["document", "Update Documents"],
    ["merchant", "Trusted Merchant"],
    ["recover", "Recover Account"],
    ["search", "Nothing Found"],
    ["prohibited", "Unsupported Region"],
    ["error", "Went Wrong"],
    ["warning", "Connection Issue"],
    ["diamond", "Rewards"],
    ["puzzle", "Squad Season"],
    ["gavel", "Auction"],
    ["bag", "P2P Market"],
    ["percent", "Wallet Earn"],
]

const MetalIcons = () => {
    const [mode, setMode] = useState(MODES[0])
    const [preview, setPreview] = useState({})
    const { handlers } = useModal(["preview"])
    const iconsRef = useRef(new Map())
    const timersRef = useRef([])

    const playAll = () => {
        timersRef.current.forEach(clearTimeout)
        timersRef.current = ICONS.map(([name], index) =>
            setTimeout(
                () => iconsRef.current.get(name)?.play(),
                index * STAGGER_MS
            )
        )
    }

    return (
        <>
            <BackButton />
            <Page mode="primary">
                <div className={styles.root}>
                    <div className={styles.grid}>
                        {ICONS.map(([name, label]) => (
                            <div key={name} className={styles.tile}>
                                <MetalIcon
                                    ref={(icon) => {
                                        iconsRef.current.set(name, icon)
                                    }}
                                    icon={iconOf(name)}
                                    label={label}
                                    mode={mode}
                                />
                                <Tappable
                                    as="button"
                                    type="button"
                                    mode="opacity"
                                    className={styles.label}
                                    onClick={() => {
                                        setPreview({
                                            icon: iconOf(name),
                                            title: label,
                                        })
                                        handlers.preview.open()
                                    }}
                                >
                                    <Text
                                        apple={{ variant: "footnote" }}
                                        material={{ variant: "subheadline2" }}
                                    >
                                        {label}
                                    </Text>
                                </Tappable>
                            </div>
                        ))}
                    </div>
                    <div className={styles.controls}>
                        <SegmentedControl
                            segments={MODE_LABELS}
                            onChange={(index) => setMode(MODES[index])}
                        />
                        <RegularButton
                            variant="filled"
                            label="Play All"
                            onClick={playAll}
                            isFill
                        />
                    </div>
                </div>
            </Page>
            <ScreenPreview
                {...preview}
                isOpen={handlers.preview.isOpen}
                onClose={handlers.preview.close}
            />
        </>
    )
}

export default MetalIcons

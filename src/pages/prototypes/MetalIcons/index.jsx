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

// Icon name, and the title of the screen it was drawn for.
const ICONS = [
    ["at", "Enter Email"],
    ["envelope", "Email Code"],
    ["lock", "Set Passcode"],
    ["faceId", "Face ID"],
    ["personCircle", "KYC Checklist"],
    ["checkmarkCircle", "Request Received"],
    ["moonStar", "No History Yet"],
    ["clock", "P2P Unavailable"],
    ["sparkles", "How It Works"],
    ["personTextRectangle", "Update Documents"],
    ["checkmarkSeal", "Trusted Merchant"],
    ["arrowsCirclepath", "Recover Account"],
    ["magnifyingglass", "Nothing Found"],
    ["nosign", "Unsupported Region"],
    ["xmarkOctagon", "Went Wrong"],
    ["exclamationmarkTriangle", "Connection Issue"],
    ["gem", "Rewards"],
    ["personPuzzlepiece", "Squad Season"],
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
                        {ICONS.map(([name, title]) => (
                            <div key={name} className={styles.tile}>
                                <MetalIcon
                                    ref={(icon) => {
                                        iconsRef.current.set(name, icon)
                                    }}
                                    icon={iconOf(name)}
                                    label={title}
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
                                            title,
                                        })
                                        handlers.preview.open()
                                    }}
                                >
                                    <Text
                                        apple={{ variant: "footnote" }}
                                        material={{ variant: "subheadline2" }}
                                    >
                                        {name}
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

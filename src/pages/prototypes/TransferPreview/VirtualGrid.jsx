import { useLayoutEffect, useRef, useState } from "react"
import PropTypes from "prop-types"
import { useVirtualizer } from "@tanstack/react-virtual"

import useScrollMargin from "../../../hooks/useScrollMargin"

import * as styles from "./TransferPreview.module.scss"

const MIN_COLUMN = 160
const MAX_COLUMNS = 6
const COLUMN_GAP = 8
const ROW_GAP = 16
// Card (1.6:1) plus its caption line, before a row is measured
const CAPTION = 26
const OVERSCAN = 2

const columnsFor = (width) =>
    Math.min(
        MAX_COLUMNS,
        Math.max(
            1,
            Math.floor((width + COLUMN_GAP) / (MIN_COLUMN + COLUMN_GAP))
        )
    )

// Lays items out in rows of as many 160px columns as fit (six at most) and
// mounts only the rows near the viewport.
export default function VirtualGrid({ count, children }) {
    const listRef = useRef(null)
    const { scrollEl, listOffset } = useScrollMargin(listRef)
    const [width, setWidth] = useState(0)

    useLayoutEffect(() => {
        const list = listRef.current
        const observer = new ResizeObserver(([entry]) =>
            setWidth(entry.contentRect.width)
        )
        observer.observe(list)
        return () => observer.disconnect()
    }, [])

    const columns = columnsFor(width)
    const columnWidth = (width - (columns - 1) * COLUMN_GAP) / columns

    // eslint-disable-next-line react-hooks/incompatible-library
    const virtualizer = useVirtualizer({
        count: Math.ceil(count / columns),
        getScrollElement: () => scrollEl,
        estimateSize: () => columnWidth / 1.6 + CAPTION,
        overscan: OVERSCAN,
        gap: ROW_GAP,
        scrollMargin: listOffset,
    })

    return (
        <div
            ref={listRef}
            className={styles.grid}
            style={{ height: virtualizer.getTotalSize() }}
        >
            {width > 0 &&
                virtualizer.getVirtualItems().map((row) => {
                    const first = row.index * columns
                    const last = Math.min(count, first + columns)
                    return (
                        <div
                            key={row.key}
                            ref={virtualizer.measureElement}
                            data-index={row.index}
                            className={styles.row}
                            style={{
                                "--columns": columns,
                                "--column-gap": `${COLUMN_GAP}px`,
                                transform: `translateY(${row.start - listOffset}px)`,
                            }}
                        >
                            {Array.from({ length: last - first }, (_, i) =>
                                children(first + i)
                            )}
                        </div>
                    )
                })}
        </div>
    )
}

VirtualGrid.propTypes = {
    count: PropTypes.number.isRequired,
    children: PropTypes.func.isRequired,
}

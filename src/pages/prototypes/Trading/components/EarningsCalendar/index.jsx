import { useState } from "react"
import PropTypes from "prop-types"
import cx from "clsx"

import { formatPercentage, formatPrice } from "../../../../../utils/number"

import SectionList from "../../../../../components/SectionList"
import Cell from "../../../../../components/Cells"
import ImageAvatar from "../../../../../components/ImageAvatar"
import Skeleton from "../../../../../components/Skeleton"
import Tabs from "../../../../../components/Tabs"
import TabContent from "../../../../../components/Tabs/TabContent"

import useEarnings from "../../../../../hooks/useEarnings"
import useXStocks from "../../../../../hooks/useXStocks"

import * as styles from "./EarningsCalendar.module.scss"

// Plain words over trader shorthand (BMO / AMC).
const RELEASE_LABEL = {
    beforeOpen: "Before market open",
    afterClose: "After market close",
}

// Tab-sized "Wed 9"; the window is two weeks, so the month is implied.
// Assembled by hand: en-US Intl orders these two parts as "9 Wed".
const WEEKDAY_FORMAT = new Intl.DateTimeFormat("en-US", { weekday: "short" })

const dayKey = (time) => new Date(time).setHours(0, 0, 0, 0)

const dayLabel = (key) => {
    const today = dayKey(Date.now())
    const tomorrow = new Date(today).setDate(new Date(today).getDate() + 1)
    if (key === today) return "Today"
    if (key === tomorrow) return "Tomorrow"
    return `${WEEKDAY_FORMAT.format(key)} ${new Date(key).getDate()}`
}

// Legal suffixes only add width: "Salesforce, Inc." reads as "Salesforce".
const LEGAL_SUFFIX =
    /,?\s+(Inc\.?|Corporation|Corp\.?|Company|Co\.|Ltd\.?|plc|N\.V\.|S\.A\.|Holdings?)(\s+Class\s+\w+)?$/i
const shortName = (name) => name?.replace(LEGAL_SUFFIX, "") ?? name

// Rows arrive chronological with market-cap order inside a day, so
// insertion order is calendar order and each day leads with its biggest
// names.
const groupByDay = (rows) => {
    const days = new Map()
    for (const row of rows) {
        const key = dayKey(row.releaseAt)
        if (!days.has(key)) days.set(key, [])
        days.get(key).push(row)
    }
    return [...days].map(([key, reports]) => ({ key, reports }))
}

const PLACEHOLDER_TABS = ["Today", "Tomorrow", "Wed 2", "Thu 3"]

const PLACEHOLDER_REPORTS = ["AVGOx", "ORCLx"].map((symbol) => ({
    symbol,
    name: "Company name",
    releaseTime: "afterClose",
}))

const PLACEHOLDER_TOKEN = { price: 123.45, change: 1.23 }

// The trailing edge is the token a user could buy before the report: its
// live price and 24h change from the xStocks feed. Scalar props keep the
// React Compiler cache effective as the feed ticks.
const ReportRow = ({ symbol, name, image, releaseTime, price, change }) => (
    <Cell
        start={<ImageAvatar src={image} />}
        end={
            price != null && (
                <Cell.Text
                    title={`$${formatPrice(price)}`}
                    description={
                        <span
                            className={cx(
                                styles.change,
                                change < 0 ? styles.down : styles.up
                            )}
                        >
                            {change < 0 ? "↓" : "↑"}
                            {formatPercentage(Math.abs(change))}
                        </span>
                    }
                />
            )
        }
    >
        <Cell.Text
            title={shortName(name)}
            description={`${symbol} · ${RELEASE_LABEL[releaseTime] ?? "Time not confirmed"}`}
            bold
        />
    </Cell>
)

ReportRow.propTypes = {
    symbol: PropTypes.string.isRequired,
    name: PropTypes.string,
    image: PropTypes.string,
    releaseTime: PropTypes.oneOf(["beforeOpen", "afterClose"]),
    price: PropTypes.number,
    change: PropTypes.number,
}

/**
 * Upcoming earnings for xStocks companies, two weeks ahead: a scrollable
 * day strip, the selected day's reports below with the session they report
 * in and the token's live quote.
 */
const EarningsCalendar = () => {
    const { assets: rows, error } = useEarnings()
    // Shared store: the heatmap section already keeps this feed live.
    const { assets: xStocks } = useXStocks()
    const tokens = new Map(xStocks?.map((token) => [token.symbol, token]))
    // Keyed by day, not index: a refresh that drops a past day keeps the
    // same date selected.
    const [selectedKey, setSelectedKey] = useState(null)

    if (error) return null

    const days = rows ? groupByDay(rows) : []
    const activeIndex = Math.max(
        days.findIndex((day) => day.key === selectedKey),
        0
    )
    const reports = rows ? days[activeIndex]?.reports : PLACEHOLDER_REPORTS

    const quoteOf = (symbol) => {
        if (!rows) return PLACEHOLDER_TOKEN
        const token = tokens.get(symbol)
        return {
            price: token?.current_price,
            change: token?.price_change_percentage_24h,
        }
    }

    return (
        <SectionList.Item
            header="Upcoming earnings"
            description="Companies you can trade as xStocks. Prices often move sharply after a report."
        >
            <Skeleton active={!rows}>
                {reports ? (
                    <>
                        <Tabs
                            tabs={
                                rows
                                    ? days.map((day) => dayLabel(day.key))
                                    : PLACEHOLDER_TABS
                            }
                            activeTabIndex={activeIndex}
                            onChange={(index) =>
                                setSelectedKey(days[index]?.key)
                            }
                            variant="compact"
                            scrollable
                        />
                        <TabContent activeIndex={activeIndex}>
                            {reports.map((report) => {
                                const quote = quoteOf(report.symbol)
                                return (
                                    <ReportRow
                                        key={report.symbol}
                                        symbol={report.symbol}
                                        name={report.name}
                                        image={report.image}
                                        releaseTime={report.releaseTime}
                                        price={quote.price}
                                        change={quote.change}
                                    />
                                )
                            })}
                        </TabContent>
                    </>
                ) : (
                    <Cell>
                        <Cell.Text title="No reports in the next two weeks" />
                    </Cell>
                )}
            </Skeleton>
        </SectionList.Item>
    )
}

export default EarningsCalendar

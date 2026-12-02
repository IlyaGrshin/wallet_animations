import { createScannerStore, logoUrl, scan } from "../utils/scannerStore"
import { fetchXStockTokens, xStockSymbol } from "../utils/xStocks"

// Upcoming earnings for companies tradable as xStocks, from TradingView's
// america screener: `earnings_release_next_date` is a unix timestamp,
// `earnings_release_next_time` is -1 before the open, 1 after the close and
// 0 when the company has not confirmed the session yet.
const WINDOW_DAYS = 14
const DAY = 86_400_000

const RELEASE_TIME = { "-1": "beforeOpen", 1: "afterClose" }

// The window starts at local midnight so today's releases that already
// happened stay listed until the day is over.
const request = (tickers) => {
    const start = new Date().setHours(0, 0, 0, 0)
    return {
        columns: [
            "name",
            "description",
            "logoid",
            "market_cap_basic",
            "earnings_release_next_date",
            "earnings_release_next_time",
            "earnings_per_share_forecast_next_fq",
            "revenue_forecast_next_fq",
        ],
        filter: [
            { left: "name", operation: "in_range", right: tickers },
            {
                left: "earnings_release_next_date",
                operation: "in_range",
                right: [start / 1000, (start + WINDOW_DAYS * DAY) / 1000],
            },
        ],
        sort: { sortBy: "market_cap_basic", sortOrder: "desc" },
        range: [0, tickers.length],
    }
}

// Chronological; within a day the market-cap order from the scanner holds
// (Array#sort is stable), so the names traders care about lead. Symbols
// read as the token a user would trade ("NVDAx").
const mapRows = (data) =>
    data
        .map(({ s, d }) => ({
            quoteSymbol: s,
            symbol: xStockSymbol(d[0]),
            name: d[1],
            image: logoUrl(d[2]),
            market_cap: d[3],
            releaseAt: d[4] * 1000,
            releaseTime: RELEASE_TIME[d[5]] ?? null,
            epsEstimate: d[6],
            revenueEstimate: d[7],
        }))
        .sort(
            (a, b) =>
                new Date(a.releaseAt).setHours(0, 0, 0, 0) -
                new Date(b.releaseAt).setHours(0, 0, 0, 0)
        )

const load = async () => {
    const tokens = await fetchXStockTokens()
    const tickers = [...new Set(tokens.map((token) => token.underlying))]
    return mapRows(await scan("america", request(tickers)))
}

// Dates move rarely; a slow poll is plenty and needs no websocket.
const useEarnings = createScannerStore({
    load,
    interval: 10 * 60_000,
})

export default useEarnings

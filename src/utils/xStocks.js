import { scan, logoUrl } from "./scannerStore"

// xStocks are Backed's tokenized US stocks and ETFs. TradingView lists them
// as coins ("Apple tokenized stock (xStock)") with 24/7 token quotes; the
// underlying listing in the america screener adds what a token lacks:
// company market cap, logo, earnings dates.

// Token liquidity is thin past the top names: under this 24h volume a
// token's quote and change say little about what a user could fill, so it
// leaves both the heatmap and the earnings calendar.
const MIN_TOKEN_VOLUME = 50_000

const TOKENS_REQUEST = {
    columns: [
        "base_currency",
        "base_currency_desc",
        "close",
        "24h_close_change|5",
        "24h_vol_cmc",
    ],
    filter: [
        { left: "base_currency_desc", operation: "match", right: "xstock" },
        { left: "24h_vol_cmc", operation: "greater", right: MIN_TOKEN_VOLUME },
    ],
    sort: { sortBy: "24h_vol_cmc", sortOrder: "desc" },
    range: [0, 300],
}

// Token bases are the underlying ticker plus X; class shares lose their dot.
const UNDERLYING_OVERRIDES = { BRKBX: "BRK.B" }
const toUnderlying = (base) => UNDERLYING_OVERRIDES[base] ?? base.slice(0, -1)

// Backed's own spelling: lowercase x after the underlying ticker.
export const xStockSymbol = (underlying) => `${underlying}x`

// "Apple tokenized stock (xStock)" -> "Apple"
const TOKEN_SUFFIX = /\s*tokeni[sz]ed\s+(stock|etf).*$/i

// Heatmap and earnings refresh on their own clocks yet need the same token
// list; one fetch serves both within this window.
const TOKENS_TTL = 30_000
let tokens = null
let tokensAt = 0

export const fetchXStockTokens = () => {
    if (!tokens || Date.now() - tokensAt > TOKENS_TTL) {
        tokensAt = Date.now()
        tokens = scan("coin", TOKENS_REQUEST)
            .then((data) =>
                data.map(({ s, d }) => ({
                    quoteSymbol: s,
                    underlying: toUnderlying(d[0]),
                    name: d[1].replace(TOKEN_SUFFIX, ""),
                    current_price: d[2],
                    price_change_percentage_24h: d[3],
                    total_volume: d[4],
                }))
            )
            .catch((error) => {
                tokens = null
                throw error
            })
    }
    return tokens
}

// Company listings (stocks and depositary receipts) for the given tickers;
// funds carry no market cap and report no earnings, so they stay out.
const fetchListings = async (tickers) => {
    const data = await scan("america", {
        columns: ["name", "logoid", "market_cap_basic", "type"],
        filter: [{ left: "name", operation: "in_range", right: tickers }],
        range: [0, tickers.length * 2],
    })
    const listings = new Map()
    for (const { d } of data) {
        if (d[3] === "fund" || listings.has(d[0])) continue
        listings.set(d[0], { logoid: d[1], market_cap: d[2] })
    }
    return listings
}

// Token rows for the stock feed: token price and 24h change, company size
// and logo. Funds keep `market_cap: null`.
export const fetchXStocks = async () => {
    const rows = await fetchXStockTokens()
    const listings = await fetchListings(rows.map((row) => row.underlying))
    return rows.map((row) => {
        const listing = listings.get(row.underlying)
        return {
            ...row,
            symbol: xStockSymbol(row.underlying),
            image: logoUrl(listing?.logoid),
            market_cap: listing?.market_cap ?? null,
        }
    })
}

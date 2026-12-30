const CRYPTO_TILES = 25
const STOCK_TILES = 24

// `change` is quantized to display precision so sub-0.01% websocket jitter
// cannot invalidate tiles whose label and tone are fixed.
const toTile = (row, symbol, weight) => ({
    symbol,
    change: Number(row.price_change_percentage_24h.toFixed(2)),
    weight,
})

const hasChange = (row) => row.price_change_percentage_24h !== null

// Stables sit at ~0% yet dominate turnover (USDT is the biggest volume) —
// meaningless near-flat tiles; the screener already tags them.
const isStablecoin = (row) => row.categories.includes("stablecoins")

// Sized by 24h volume, largest first.
export const cryptoTiles = (assets) =>
    assets
        .filter((row) => !isStablecoin(row) && hasChange(row))
        .filter((row) => row.total_volume > 0)
        .sort((a, b) => b.total_volume - a.total_volume)
        .slice(0, CRYPTO_TILES)
        .map((row) => toTile(row, row.symbol.toUpperCase(), row.total_volume))

// xStocks companies sized by the underlying's market cap; ETFs have none
// and stay off the map. Tiles keep Backed's "AAPLx" spelling.
export const stockTiles = (xStocks) =>
    xStocks
        .filter((row) => hasChange(row) && row.market_cap > 0)
        .sort((a, b) => b.market_cap - a.market_cap)
        .slice(0, STOCK_TILES)
        .map((row) => toTile(row, row.symbol, row.market_cap))

// Per-market map tuning. Crypto: volume^0.4, BTC/ETH out-trade the tail
// ~500x and would swallow the map. Stocks: market cap^0.75 over the top 24
// keeps the leaders' real dominance readable (AAPL ~2.8x LLY on the map vs
// 3.9x in caps) while the smallest tile stays ~31pt on a phone; more tiles
// or a steeper exponent shrink the tail into unreadable slivers. Daily
// moves run calmer than crypto, hence the tighter tone steps (tokens trade
// 24/7, but follow the stock session).
export const CRYPTO_MAP = { areaExponent: 0.4, toneSteps: [1, 3] }
export const STOCK_MAP = { areaExponent: 0.75, toneSteps: [1, 2.5] }

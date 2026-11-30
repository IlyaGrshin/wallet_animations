import { createScannerStore, logoUrl } from "../utils/scannerStore"

// TradingView's coin screener defines the asset universe (prices, deltas,
// volumes, categories, logo ids in one request); live prices stream on top.
const REQUEST = {
    columns: [
        "base_currency",
        "base_currency_desc",
        "base_currency_logoid",
        "close",
        "24h_close_change|5",
        "24h_vol_cmc",
        "crypto_common_categories",
    ],
    sort: { sortBy: "crypto_total_rank", sortOrder: "asc" },
    range: [0, 100],
}

// Rows keep the CoinGecko field names the screens already consume;
// `quoteSymbol` keys the websocket ticks, `image` feeds ColorAssetPage.
const mapRows = (data) =>
    data.map(({ s, d }) => ({
        quoteSymbol: s,
        symbol: d[0]?.toLowerCase(),
        name: d[1],
        logoid: d[2],
        image: logoUrl(d[2]),
        current_price: d[3],
        price_change_percentage_24h: d[4],
        total_volume: d[5],
        categories: d[6] ?? [],
    }))

// Live crypto feed.
const useAssets = createScannerStore({
    market: "coin",
    request: REQUEST,
    mapRows,
    stream: true,
})

export default useAssets

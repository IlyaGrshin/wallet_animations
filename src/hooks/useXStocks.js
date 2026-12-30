import { createScannerStore } from "../utils/scannerStore"
import { fetchXStocks } from "../utils/xStocks"

// Live xStocks feed: every tokenized stock and ETF, token quotes streaming
// over the same websocket as crypto. Rows keep the crypto field names, so
// `price_change_percentage_24h` is the token's own 24/7 change.
const useXStocks = createScannerStore({
    load: fetchXStocks,
    stream: true,
})

export default useXStocks

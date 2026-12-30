import { useEffect, useState } from "react"

import { scanCoins } from "../../../hooks/useAssets"

// Tokenized stocks and ETFs (Backed xStocks) from the same scanner as the
// crypto feed, fetched once. The list and prices are the xStocks'; the logo
// is the real company's, from TradingView's US stock scanner, matched by the
// underlying ticker (NVDAX -> NVDA, BRKBX -> BRK.B). xStocks with no US
// listing are left out. "NVIDIA tokenized stock (xStock)" reads "NVIDIA
// xStock".
const XSTOCKS = {
    filter: [
        { left: "base_currency_desc", operation: "match", right: "xStock" },
    ],
    range: [0, 200],
}

const STOCKS_ENDPOINT = "https://scanner.tradingview.com/america/scan"
const LOGO_BASE = "https://s3-symbol-logo.tradingview.com"

const tickers = (symbol) => {
    const ticker = symbol.toUpperCase().replace(/X$/, "")
    return ticker.length > 3
        ? [ticker, `${ticker.slice(0, -1)}.${ticker.slice(-1)}`]
        : [ticker]
}

// ticker -> logoid; a bare POST without Content-Type, as in useAssets
const fetchLogos = async (names) => {
    const response = await fetch(STOCKS_ENDPOINT, {
        method: "POST",
        body: JSON.stringify({
            columns: ["name", "logoid"],
            filter: [{ left: "name", operation: "in_range", right: names }],
            range: [0, names.length * 2],
        }),
    })
    const { data } = await response.json()
    const logos = new Map()
    data.forEach(({ d: [name, logoid] }) => {
        if (logoid && !logos.has(name)) logos.set(name, logoid)
    })
    return logos
}

const loadXStocks = async () => {
    const rows = await scanCoins(XSTOCKS)
    const logos = await fetchLogos(rows.flatMap((row) => tickers(row.symbol)))
    return rows.flatMap((row) => {
        const logoid = tickers(row.symbol)
            .map((ticker) => logos.get(ticker))
            .find(Boolean)
        if (!logoid) return []
        return {
            ...row,
            image: `${LOGO_BASE}/${logoid}--big.svg`,
            name: `${row.name.replace(/\s*tokeni[sz]ed.*$/i, "")} xStock`,
        }
    })
}

export default function useXStocks() {
    const [stocks, setStocks] = useState(null)

    useEffect(() => {
        let canceled = false
        loadXStocks()
            .then((rows) => !canceled && setStocks(rows))
            .catch(() => !canceled && setStocks([]))
        return () => {
            canceled = true
        }
    }, [])

    return stocks
}

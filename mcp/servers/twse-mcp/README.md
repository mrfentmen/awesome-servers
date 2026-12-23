# TWSE MCP

[Taiwan Stock Exchange](https://www.twse.com.tw/) open data: listed companies, daily quotes, price history, valuation ratios, market indices, margin trading, monthly revenue, material announcements, new listings and the trading calendar. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/twse-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "twse-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/twse-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_companies` | Listed companies: code, short and full name, industry code, listing date. Filter by code/name/industry. |
| `company_profile` | One company profile: chairman, president, spokesperson, phone, dates, capital, address, website, auditor. |
| `daily_quotes` | Latest daily quotes for all listed securities: close, change, open, high, low, volume, value, trades. |
| `stock_history` | Daily trading history for one stock in a month (YYYY-MM): OHLC, change, volume, value, trades. |
| `stock_monthly_average` | Daily closing prices and monthly average close for one stock in a month. |
| `valuation` | Latest P/E, dividend yield and price-to-book for all listed stocks. |
| `valuation_by_date` | P/E, dividend yield, P/B, close, dividend year and financial period on a chosen date. |
| `market_indices` | Market index table for a trading date (index, close, change, percent change). |
| `monthly_market_summary` | Daily market totals for a month: volume, value, trades, TAIEX close and change. |
| `monthly_revenue` | Monthly revenue filings: current month, MoM and YoY change, YTD revenue. Filter by code/name. |
| `material_announcements` | Recent material announcements with subject and explanation. Filter by code/name/keyword. |
| `margin_trading` | Margin and short balances per stock with limits and offsetting trades. |
| `new_listings` | Recent listing applications: dates, underwriter, price, capital. |
| `holiday_schedule` | Market open/close calendar with optional Gregorian year filter. |
| `index_history` | TAIEX daily index history (open, high, low, close) for the current month. |

## Limits

- Dates in TWSE payloads use the ROC calendar (`1151222` = 2026-12-22). Tools accept Gregorian dates (`YYYY-MM-DD` or `YYYYMMDD`) and print Gregorian dates where the format is unambiguous.
- `market_indices` returns the price index tables (`type=IND`) only; other TWSE report types are not exposed.
- On non-trading days TWSE answers with `很抱歉，沒有符合條件的資料!`; the tools report that text as an error instead of returning an empty list.
- `valuation_by_date` and `market_indices` take a trading date; use `holiday_schedule` to find closed days.

## Data sources

- [TWSE OpenAPI](https://openapi.twse.com.tw/v1/swagger.json) (143 keyless endpoints)
- [TWSE exchange reports](https://www.twse.com.tw/exchangeReport/STOCK_DAY?response=json&stockNo=2330&date=20260101)
- [Taiwan Stock Exchange](https://www.twse.com.tw/)

## Licence

MIT

# Open Prices MCP

Crowd-sourced grocery prices from [Open Prices](https://prices.openfoodfacts.org), an Open Food Facts project. Search prices, read price details, or list prices for one product barcode. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/open-prices-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "open-prices-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/open-prices-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `search_prices` | Search prices by product barcode, OSM store (`location_osm_id` + `location_osm_type`) and currency. Newest first by default. |
| `get_price` | Read one price record: amount, currency, product, store, address, date, discount, labels and source link. |
| `product_prices` | List prices for one product barcode, newest first, with optional currency filter and paging. |

## Notes

- Product codes are barcodes (EAN/UPC), for example `3017620422003` for Nutella.
- Open Prices is crowd-sourced; prices may be missing product names or store details, and coverage differs by country.
- Store filters need both `location_osm_id` and `location_osm_type` (`NODE`, `WAY` or `RELATION`).
- Results are cached in memory per session; output is capped at about 18,000 characters.

## Data source

- [Open Prices API v1](https://prices.openfoodfacts.org/api/docs)
- [Open Prices](https://prices.openfoodfacts.org/)

## Licence

MIT

# IEA MCP

Energy statistics from the [International Energy Agency](https://www.iea.org/) (IEA) via its public `api.iea.org/stats` JSON endpoint: world energy balances, oil, gas, renewables, prices and CO2 emissions by country. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/iea-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "iea-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/iea-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_series` | The series available from the API: `BALANCES`, `OIL`, `GAS`, `RENEWABLES`, `PRICES`, `CO2`. |
| `energy_data` | Rows for one series and country: year, flow, product, value and units. Filter by `start_year`/`end_year`, flow and product, and cap rows with `limit`. |

## Notes

- Country codes are IEA codes (for example `USA`, `CHN`, `DEU`, `OECD`).
- Flows and products are matched case-insensitively against both codes (`INDPROD`, `COAL`) and labels (`Indigenous production`, `Coal and coal products`).
- The API only accepts these series: `ELECTRICITY`, `COAL` and `ELECTRICITY_GENERATION` return "Must specify a valid series."
- Output is sorted by year, then flow and product order.

## Data source

- [IEA statistics API](https://api.iea.org/stats?series=BALANCES&countries=USA)
- [International Energy Agency data](https://www.iea.org/data-and-statistics)

## Licence

MIT

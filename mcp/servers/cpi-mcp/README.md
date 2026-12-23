# CPI MCP

The [Corruption Perceptions Index](https://www.transparency.org/en/cpi) from Transparency International, served from the [Our World in Data](https://ourworldindata.org/corruption) public CSV. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/cpi-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "cpi-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/cpi-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `country_scores` | CPI score (0–100, higher is cleaner) for one country: latest year or a chosen year, with region and code. |
| `country_trend` | CPI score for every available year for one country. |
| `ranking` | Top countries by CPI score for a given year. |

## Notes

- Data covers 2012–2024 (scores 0–100).
- Country lookup accepts the name or ISO3 code; ambiguous partial names return a list of matches.
- The CSV (about 70 KB) is cached in memory for 10 minutes per server process.

## Data source

- [Corruption Perceptions Index CSV (Our World in Data)](https://ourworldindata.org/grapher/corruption-perceptions-index.csv)
- [Transparency International CPI](https://www.transparency.org/en/cpi)

## Licence

MIT

# WJP Rule of Law MCP

The [World Justice Project Rule of Law Index](https://worldjusticeproject.org/rule-of-law-index/) (overall score and 8 factors for 140+ countries), served from the [World Bank Data360](https://data360.worldbank.org/) public CSV. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/wjp-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "wjp-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/wjp-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_indicators` | All WJP indicators: overall score (`WJP_ROL_OVRL`) and factors 1–8 (`WJP_ROL_FAC_1` … `WJP_ROL_FAC_8`). |
| `country_scores` | Overall score and all 8 factor scores for one country (latest year by default, or a chosen year). |
| `country_trend` | Year-by-year values for one indicator in one country (default overall score). |
| `ranking` | Top countries for one indicator in a given year. |

## Notes

- Scores are on a 0–1 scale, rounded to 3 decimals in the output.
- Year columns in the source are 2013, 2014, 2015, 2016, 2018–2025; some countries/years are empty and are skipped.
- The CSV is about 11.7 MB and is cached in memory for 10 minutes per server process, so the first call can take a few seconds.

## Data source

- [WJP Rule of Law Index — wide CSV (World Bank Data360)](https://data360files.worldbank.org/data360-data/data/WJP_ROL/WJP_ROL_WIDEF.csv)
- [World Justice Project](https://worldjusticeproject.org/)

## Licence

MIT

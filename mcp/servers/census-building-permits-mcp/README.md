# US Census Residential Construction / Building Permits MCP

US residential construction statistics from the Census Bureau's Economic Indicators Time Series (EITS): **New Residential Construction** (`resconst`), the monthly US series that carries building permits, housing starts and housing completions. Needs a free Census API key.

## Install

```bash
npx -y @mrfentmen/census-building-permits-mcp
```

```json
{
  "mcpServers": {
    "census-building-permits-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/census-building-permits-mcp"],
      "env": { "CENSUS_API_KEY": "your-key" }
    }
  }
}
```

## Environment

| Variable | Needed for | Where to get it |
|---|---|---|
| `CENSUS_API_KEY` | All tools | [api.census.gov/data/key_signup.html](https://api.census.gov/data/key_signup.html) — free, emailed key |

## Tools

| Tool | What it does |
|---|---|
| `residential_construction` | Rows from EITS `resconst` for a time period (`2024`, `2024-01`, `2024-Q1`, or `from 2024-01`), with optional `data_type_code`, `program_code` and `seasonally_adj` (`yes`/`no`) filters. Each row shows time slot, `program_code / data_type_code`, seasonal adjustment, error-data flag and `cell_value`. |
| `list_data_types` | The distinct `program_code / data_type_code / seasonally_adj` combinations published for a period, so you know which filters are valid. |

## Important: dataset path

- `https://api.census.gov/data/timeseries/eits/bps` is **not** a Census dataset: its metadata (`bps.json`, `bps/variables.json`, `bps/examples.json`) returns HTTP 404 and `bps` is absent from the EITS catalog (`https://api.census.gov/data/timeseries/eits.json`, 21 programs).
- The Building Permits series is published inside **`resconst`** (New Residential Construction: Building Permits, Housing Starts, Housing Completions), so this server queries `https://api.census.gov/data/timeseries/eits/resconst`.
- `resconst` geography is US only (`for=us:*`; `geography.json` lists only `us`), and it is keyed by `program_code` / `data_type_code` codes that the API returns — use `list_data_types` to discover them.

## What was verified

- Keyless metadata: `resconst/variables.json` lists 13 variables (`cell_value`, `data_type_code`, `time_slot_id`, `time_slot_name`, `program_code`, `category_code`, `seasonally_adj`, `error_data`, `time`, …); `resconst/geography.json` lists only `us`.
- Data calls without a key, or with an invalid key, return HTTP 302 to `missing_key.html` / `invalid_key.html`.
- The live key path was **not** run here — no `CENSUS_API_KEY` was available. Unit tests stub the HTTP responses.

## Data source

- [New Residential Construction (Census)](https://www.census.gov/construction/nrc/)
- [Economic Indicators Time Series (EITS)](https://www.census.gov/data/developers/data-sets/economic-indicators.html)
- [Building Permits Survey](https://www.census.gov/construction/bps/)

## Licence

MIT

# US Census ACS MCP

[US Census Bureau American Community Survey](https://www.census.gov/programs-surveys/acs) (ACS 5-year detailed tables) via the official Census Data API: search variables, fetch data rows for any variable codes and geography, and read a quick state profile. Variable metadata is keyless; data queries need a free Census API key.

## Install

```bash
npx -y @mrfentmen/census-acs-mcp
```

```json
{
  "mcpServers": {
    "census-acs-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/census-acs-mcp"],
      "env": { "CENSUS_API_KEY": "your-key" }
    }
  }
}
```

## Environment

| Variable | Needed for | Where to get it |
|---|---|---|
| `CENSUS_API_KEY` | `get_acs_data`, `state_profile` | [api.census.gov/data/key_signup.html](https://api.census.gov/data/key_signup.html) — free, emailed key |

## Tools

| Tool | Key | What it does |
|---|---|---|
| `list_variables` | none | Search ACS 5-year variables (about 28,000 codes for 2023) by code, label or concept. `variables.json` is cached in memory for 10 minutes per year. |
| `get_acs_data` | `CENSUS_API_KEY` | Fetch rows for up to 50 variable codes and a geography clause (`for=state:*`, `for=county:*`, optional `in=state:06`, `year` 2009–2025, `limit`). |
| `state_profile` | `CENSUS_API_KEY` | One state's total population, median household income, housing units, median home value and median age; missing ACS estimates (`-666666666` and below) show as `n/a`. |

Geography and variable inputs are validated before the request. Census key errors are detected from the API's `missing_key.html` / `invalid_key.html` redirects and reported with the signup link.

## What was verified

- Keyless: `GET https://api.census.gov/data/2023/acs/acs5/variables.json` returns 28,299 variables (e.g. `B01001_001E` "Sex by Age — Estimate!!Total:").
- Data calls without a key, or with an invalid key, return HTTP 302 to `missing_key.html` / `invalid_key.html` (headers `x-datawebapi-keyerror: 1`).
- The live key path (`get_acs_data`, `state_profile`) was **not** run here — no `CENSUS_API_KEY` was available. Unit tests stub the HTTP responses.

## Data source

- [Census Data API — ACS 5-year](https://api.census.gov/data/2023/acs/acs5)
- [Census API user guide](https://www.census.gov/data/developers/guidance/api-user-guide.Core_Concepts.html)

## Licence

MIT

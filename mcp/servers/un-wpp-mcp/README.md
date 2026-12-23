# UN WPP MCP

[UN World Population Prospects](https://population.un.org/wpp/) Data Portal API: indicators, locations and population observations (1950–2100) by variant, sex, age and category. Indicators and locations are keyless. Data queries need a free UN Data Portal Bearer token.

## Install

```bash
npx -y @mrfentmen/un-wpp-mcp
```

```json
{
  "mcpServers": {
    "un-wpp-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/un-wpp-mcp"],
      "env": { "UN_POPULATION_TOKEN": "your-token" }
    }
  }
}
```

## Environment

| Variable | Needed for | Where to get it |
|---|---|---|
| `UN_POPULATION_TOKEN` | `population_data` (Bearer token) | [population.un.org/dataportalapi](https://population.un.org/dataportalapi) (free account) |

## Tools

| Tool | Key | What it does |
|---|---|---|
| `list_indicators` | none | List or search the 86 WPP indicators (id, name, short code, description). |
| `list_locations` | none | List or search the 300 locations (countries, regions, aggregates) with numeric id and ISO codes. |
| `population_data` | `UN_POPULATION_TOKEN` | Fetch observations for indicator ids, location ids and a year range; optional `variant`, `sex`, `category`, paging (`page`, `page_size` ≤ 1000). |

## What was verified

- Keyless: `GET /api/v1/Indicators?pageSize=100` returns all 86 indicators; `GET /api/v1/locations?pageSize=300` returns all 300 locations.
- `/api/v1/data/...` returns HTTP 401 (Bearer) without a token. The Data Portal API v1 swagger lists `pageNumber`, `pageSize`, `startAge`, `endAge`, `variants`, `sexes`, `categories`, `cursor`, `limit`, `pagingInHeader`, `format` for the data path.
- The token flow (`population_data` against the live API) was **not** run here — no `UN_POPULATION_TOKEN` was available. The request shape and response parser follow the official swagger and UN documentation; unit tests use stubbed responses.

## Data source

- [UN Data Portal API](https://population.un.org/dataportalapi)
- [API guide](https://population.un.org/dataportal/about/dataapi)

## Licence

MIT

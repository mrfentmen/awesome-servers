# Sea Level MCP

Sea-level and tide-gauge data from the [Permanent Service for Mean Sea Level (PSMSL)](https://psmsl.org/): search 1,600+ stations, get station summaries, read monthly or annual RLR records, and find the nearest gauges. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/sea-level-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "sea-level-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/sea-level-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_stations` | Search tide gauges by station name and/or country. Shows id, country, coordinates, last update date. |
| `get_station` | Summary for one station: record ranges, latest annual RLR value, mean of the last 10 annual values, change since the first year. |
| `get_tide_gauge_data` | Monthly or annual RLR records (mm) for a station, filtered by year range, newest first. |
| `nearby_stations` | Nearest PSMSL gauges to a latitude/longitude, with distance in km. |

## Notes

- Values are millimetres on the PSMSL Revised Local Reference (RLR) datum. The "Mean of last N annual values" uses up to 10 recent annual records.
- `get_station` reads both the monthly and annual files; very old stations have a few thousand monthly rows.
- Station pages: `https://psmsl.org/data/obtaining/stations/<id>.php`.
- Responses are cached in memory per session.

## Licence

MIT

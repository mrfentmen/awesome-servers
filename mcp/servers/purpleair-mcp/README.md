# PurpleAir MCP

[PurpleAir](https://www.purpleair.com/) air quality sensors via the official PurpleAir API v1: sensors in a bounding box, one sensor's latest readings, and averaged history. Needs a PurpleAir API read key.

## Install

```bash
npx -y @mrfentmen/purpleair-mcp
```

```json
{
  "mcpServers": {
    "purpleair-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/purpleair-mcp"],
      "env": { "PURPLEAIR_API_KEY": "your-read-key" }
    }
  }
}
```

## Environment

| Variable | Needed for | Where to get it |
|---|---|---|
| `PURPLEAIR_API_KEY` | All tools (sent as `X-API-Key`) | [develop.purpleair.com](https://develop.purpleair.com/) — free account, API read key |

## Tools

| Tool | What it does |
|---|---|
| `search_sensors` | List sensors inside a bounding box (`nw_lat`, `nw_lon`, `se_lat`, `se_lon`), optional `location_type` (0 outside / 1 inside), custom `fields`, `limit`. |
| `get_sensor` | Latest readings and details for one sensor (`sensor_index`). |
| `sensor_history` | Averaged history for one sensor over the last `hours` with `average_minutes` in {0, 10, 30, 60, 360, 1440}; validates PurpleAir's retention limits. |

Default fields: `name,latitude,longitude,pm2.5_atm,humidity,temperature,last_seen,location_type`. `sensor_index` is always returned by PurpleAir and is rejected inside `fields`.

## What was verified

- Endpoint paths, query parameters (`fields`, `nwlng`, `nwlat`, `selng`, `selat`, `location_type`, `start_timestamp`, `end_timestamp`, `average`) and response shapes come from PurpleAir's OpenAPI spec and official community examples: `/v1/sensors` returns `{fields, data}` rows with `sensor_index` first, `/v1/sensors/{index}` returns `{sensor: {...}}`, history returns `{sensor_index, start_timestamp, end_timestamp, average, fields, data}`, and errors are `{error, description}`.
- The live key path was **not** run here — no `PURPLEAIR_API_KEY` was available. Unit tests stub the HTTP responses.

## Data source

- [PurpleAir API](https://api.purpleair.com/)
- [PurpleAir API community docs](https://community.purpleair.com/t/api-fields-descriptions/4652)

## Licence

MIT

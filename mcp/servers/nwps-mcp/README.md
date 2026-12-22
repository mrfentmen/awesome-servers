# NWPS MCP

US river gauges and flood forecasts from the [NOAA National Water Prediction Service](https://water.noaa.gov) API. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/nwps-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "nwps-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/nwps-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_gauges` | Find US river gauges in a latitude/longitude box. Returns LID, name, state, USGS ID, coordinates and observed stage. |
| `get_gauge` | Read one gauge: office, coordinates, observed/forecast stage and flow, flood categories and historic crests. |
| `get_stage_flow` | Read observed and forecast stage/flow time series for a gauge (latest points, issued time, units). |
| `get_river_links` | List upstream and downstream gauges on the same river. |

## Notes

- Gauge IDs are LIDs (for example `ARNM7`) or numeric USGS IDs (for example `13334300`); `get_gauge` accepts either.
- NWPS applies a rate limit of 10 requests per 5 minutes per client. Responses are cached in memory per session.
- Results come live from `api.water.noaa.gov`. Long output is capped at about 18,000 characters.

## Data source

- [NWPS API v1](https://api.water.noaa.gov/nwps/v1/docs/)
- [NWPS home](https://water.noaa.gov/)

## Licence

MIT

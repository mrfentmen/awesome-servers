# SAWS MCP

Weather data from the [South African Weather Service](https://www.weathersa.co.za/) (SAWS) via its public WIS 2.0 OGC API Features endpoint: station catalogue and newest SYNOP observation records. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/saws-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "saws-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/saws-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_stations` | SAWS station catalogue: name, WIGOS and WMO IDs, coordinates, elevation, facility type, territory and status. Optional `query` filter. |
| `latest_observations` | Newest WIS 2.0 SYNOP observation records: report time, WIGOS station ID, phenomenon (for example `non_coordinate_pressure`), value and units. Optional `station` filter. |

## Notes

- Observations are one record per phenomenon per station; the API sorts newest first with `sortby=-reportTime`.
- The station filter is applied to the newest fetched records (up to 1000), so a station that has not reported recently may not appear.
- The observations collection holds millions of records; only the requested newest records are fetched.

## Data source

- [SAWS WIS 2.0 OAPI](https://wis.weathersa.co.za/oapi)
- [South African Weather Service](https://www.weathersa.co.za/)

## Licence

MIT

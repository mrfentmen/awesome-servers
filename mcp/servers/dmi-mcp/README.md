# DMI MCP

Open weather observations from the [Danish Meteorological Institute](https://www.dmi.dk/) (DMI) via its keyless `metObs` API (OGC API Features). No signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/dmi-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "dmi-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/dmi-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_parameters` | All observation parameter IDs with the number of stations that measure each (for example `temp_dry`, `humidity`, `wind_speed`). |
| `list_stations` | List or search DMI stations: station ID, name, type, coordinates and measured parameters. |
| `latest_observations` | Latest values for one parameter over the last hours, one newest value per station. Optional `station_id`. |
| `observation_history` | Time series for one station and parameter between two ISO dates/times (max 1000 records; latest 200 shown). |

## Notes

- Observations need a time window; `latest_observations` uses the last `hours` (default 6) and keeps the newest record per station.
- DMI data can lag by tens of minutes.
- Use `list_parameters` first to get valid parameter IDs.

## Data source

- DMI Open Data API v2 (metObs): <https://opendataapi.dmi.dk/v2/metObs>
- [DMI Open Data](https://www.dmi.dk/friedata)

## Licence

MIT

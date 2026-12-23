# Iceland Met Office MCP

Weather in Iceland from the [Icelandic Met Office](https://www.vedur.is/) (Veðurstofa Íslands): active weather stations, latest 10-minute AWS observations and station forecasts. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/iceland-met-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "iceland-met-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/iceland-met-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_stations` | Active Icelandic weather stations: station ID, name, abbreviation, coordinates and elevation. Optional `query` filter. |
| `latest_observations` | Latest 10-minute AWS observations for one station: temperature, max/min, wind and gusts, humidity, dew point, pressure and precipitation. |
| `forecast` | Forecast for one station: time, temperature, wind speed/direction and weather text (up to 60 steps). |

## Notes

- Observations use the `basic` parameter group by default; pass another group or comma list (for example `t,f,rh`) in `parameters`.
- Station IDs are numeric (for example `1470` is Reykjavík Háahlíð). Use `list_stations` to find IDs.
- Data is fetched live on each call.

## Data sources

- [api.vedur.is](https://api.vedur.is/) weather stations and observations
- [xmlweather.vedur.is](https://xmlweather.vedur.is/) forecasts
- [Veðurstofa Íslands](https://www.vedur.is/)

## Licence

MIT

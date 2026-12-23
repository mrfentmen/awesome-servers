# Met Éireann MCP

Weather from [Met Éireann](https://www.met.ie/), Ireland's national meteorological service: live station observations, 3-day station forecasts, hourly point forecasts and station reports. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/met-eireann-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "met-eireann-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/met-eireann-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `current_observations` | Live observations across Irish stations: temperature, weather, wind, humidity, rainfall and pressure. Optional `station` filter. |
| `three_day_forecast` | Met Éireann 3-day station forecast: daily min/max temperature, day and night weather, wind speed and direction. Optional `station` filter. |
| `point_forecast` | Hourly point forecast for a latitude and longitude (1–48 steps): temperature, wind, gusts, humidity, pressure, precipitation and symbol. |
| `station_history` | Today's hourly reports for one station slug (`dublin`, `cork`, `galway`, `athenry`, ...): temperature, weather, wind, humidity, rain and pressure. |

## Notes

- Observations and 3-day forecasts come from the official `met.ie/Open_Data/xml/` feeds.
- Point forecasts use the Met Éireann WDB location forecast endpoint at `openaccess.pf.api.met.ie` (best effort, 1/3/6-hour steps up to 10 days).
- Station reports use the `prodapi.metweb.ie` observation API.
- Data is fetched live on each call; no key or account is needed.

## Data sources

- [Met Éireann open data](https://www.met.ie/about-us/service-information/access-to-data)
- [Current observations XML](https://www.met.ie/Open_Data/xml/obs_present.xml)
- [3-day forecast XML](https://www.met.ie/Open_Data/xml/web-3Dayforecast.xml)

## Licence

MIT

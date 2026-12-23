# meteo.lt MCP

[Lithuanian Hydrometeorological Service](https://api.meteo.lt/) open data: weather stations, live and hourly observations, place forecasts, hydrological stations and hourly water measurements. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/meteo-lt-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "meteo-lt-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/meteo-lt-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_stations` | Meteorological stations with code, name and coordinates. Optional filter by code or name. |
| `station_info` | One station: code, name, station type and coordinates. |
| `latest_observations` | Latest observation at one station: temperature, feels-like, wind, gust, direction, humidity, pressure, precipitation, cloud, snow, condition. |
| `observations_by_date` | Hourly observations at one station for a date (UTC). |
| `list_places` | Places with forecasts: code, name, municipality and coordinates. Optional filter. |
| `place_info` | One place: code, name, administrative division, country and coordinates. |
| `place_forecast` | Hourly long-term forecast for a place: temperature, wind, gusts, humidity, pressure, precipitation, condition. `hours` 1–48. |
| `list_hydro_stations` | Hydrological stations: code, name, water body and coordinates. Optional filter. |
| `hydro_observations` | Hourly hydrological measurements for a station and date (UTC): water level in cm and water temperature in °C. |

## Limits

- Observation dates use UTC (`observationTimeUtc`); pass dates as `YYYY-MM-DD`.
- Historical station observations are available back to 2016; hourly hydrological measurements for the last ~30 days (`measured` type). Older hydrological history (`historical`, daily averages) is not exposed by these tools.
- Station and place codes are lowercase slugs such as `vilniaus-ams` and `vilnius` (use `list_stations` and `list_places`).
- Water temperature is not measured when ice cover is present (the API returns null; tools print `n/a`).

## Data sources

- [meteo.lt open data API documentation](https://api.meteo.lt/)
- [Lithuanian Hydrometeorological Service](https://www.meteo.lt/)

## Licence

MIT

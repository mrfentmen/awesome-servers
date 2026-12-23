# IMGW MCP

[IMGW](https://www.imgw.pl/) (Institute of Meteorology and Water Management, Poland) public data: synoptic observations, meteorological stations, hydrological stations and weather/hydrology warnings. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/imgw-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "imgw-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/imgw-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `synop_observations` | Current synoptic readings at ~60 stations: temperature, wind speed and direction, humidity, precipitation, pressure. Optional filter by name or id. |
| `meteo_stations` | 788 meteorological stations with coordinates and current values: air and ground temperature, wind, gust, humidity, 10-minute precipitation. Optional filter and limit. |
| `meteo_station` | One meteorological station with coordinates, elevation, founding year and every measurement with its timestamp. |
| `hydro_stations` | 913 hydrological stations: water level with warning/alarm levels, flow, water temperature, ice, overgrowth, coordinates. Optional text, river and voivodeship filters. |
| `hydro_station` | One hydrological station record with all measurements and timestamps. |
| `weather_warnings` | Active meteorological warnings: level, event, probability, office, validity window, description. Reports none when no warning is in force. |
| `hydrology_warnings` | Active hydrological warnings: level, event, probability, office, validity window, description. Reports none when no warning is in force. |

## Limits

- Station names are Polish; filters ignore case and diacritics (`wlodawa` matches `WŁODAWA`).
- `meteo_stations` and `hydro_stations` return the full upstream list (788 and 913 records) and filter locally; use `limit` (max 100) and the filters to keep output small.
- Many meteorological stations report null values; tools print `n/a` for those.
- The IMGW climate endpoint (`/api/data/climate`) returned an empty body during probing and is not exposed.

## Data sources

- [IMGW public data portal](https://danepubliczne.imgw.pl/)
- [Synoptic data](https://danepubliczne.imgw.pl/api/data/synop)
- [Hydrological data](https://danepubliczne.imgw.pl/api/data/hydro)

## Licence

MIT

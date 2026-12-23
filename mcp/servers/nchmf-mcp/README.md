# NCHMF MCP

Weather for Vietnam from the [National Center for Hydro-Meteorological Forecasting](https://nchmf.gov.vn/) (NCHMF), using the public JSON endpoints of the Vietnam Meteorological and Hydrological Administration that resolve the nearest station to a latitude and longitude. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/nchmf-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "nchmf-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/nchmf-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `current_weather` | Current conditions at the nearest station: temperature, weather, humidity, rainfall, wind and observation hour. |
| `hourly_forecast` | Today's hourly forecast steps (01, 07, 13, 19h): temperature, rain, chance of rain, humidity, wind and conditions. |
| `daily_forecast` | Daily forecast up to 10 days: min/max temperature, rain, chance of rain, humidity, wind and conditions. |

## Notes

- All three tools take a `lat` and `lon`; the service picks the nearest station.
- Forecast weather text is in Vietnamese (as published by the source).
- Data is fetched live on each call.

## Data sources

- [NCHMF](https://nchmf.gov.vn/)
- [khituongvietnam.gov.vn](https://khituongvietnam.gov.vn/) weather API

## Licence

MIT

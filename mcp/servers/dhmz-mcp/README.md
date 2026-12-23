# DHMZ MCP

Weather for Croatia from the [Croatian Meteorological and Hydrological Service](https://meteo.hr/) (DHMZ): live observations, European city reports, Adriatic sea temperatures and the daily forecast. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/dhmz-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "dhmz-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/dhmz-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `current_observations` | Live observations for Croatian cities and towns: temperature, weather, humidity, pressure, pressure tendency and wind. Optional `place` filter. |
| `europe_observations` | Reports from major European cities: temperature, weather, humidity, pressure and wind. Optional `place` filter. |
| `sea_temperatures` | Latest Adriatic sea temperature per coastal station with the hour of the latest reading. Optional `place` filter. |
| `daily_forecast` | Daily forecast for Croatian regions and cities (weather code, min/max temperature, wind code) plus the official forecast texts. Optional `place` filter. |

## Notes

- Observations come from `vrijeme.hr/hrvatska_n.xml` and `vrijeme.hr/europa_n.xml`; sea temperatures from `vrijeme.hr/more_n.xml`; forecasts from `prognoza.hr/prognoza_danas.xml`.
- Weather and wind values in the forecast feed are DHMZ numeric codes; the official forecast text is included in the output.
- Forecast texts are in Croatian, as published by DHMZ.

## Data sources

- [meteo.hr](https://meteo.hr/)
- [vrijeme.hr](https://vrijeme.hr/)
- [prognoza.hr](https://prognoza.hr/)

## Licence

MIT

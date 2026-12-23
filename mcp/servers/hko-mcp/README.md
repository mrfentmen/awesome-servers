# HKO MCP

[Hong Kong Observatory](https://www.hko.gov.hk/) open data: local and 9-day forecasts, current weather by district, active warnings, warning details, special weather tips and daily climate records. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/hko-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "hko-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/hko-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `local_forecast` | Local weather forecast: general situation, forecast period, forecast text, outlook, fire danger and tropical cyclone info. |
| `nine_day_forecast` | 9-day forecast: date, weekday, weather, min/max temperature and humidity, wind, PSR, sea and soil temperature. |
| `current_weather` | Current report: temperatures and humidity by district, rainfall by district, UV index, warning message, rainfall totals. |
| `active_warnings` | Warning summary: name, code, action code, issue/update/expiry times. Reports none when no warning is in force. |
| `warning_details` | Full contents of active warnings. Reports none when no warning is in force. |
| `special_weather_tips` | Special weather tips issued by HKO. Reports none when there are no tips. |
| `daily_mean_temperature` | Daily mean temperature (°C) for a station and year, optional month filter. |
| `daily_max_temperature` | Daily maximum temperature (°C) for a station and year, optional month filter. |
| `daily_min_temperature` | Daily minimum temperature (°C) for a station and year, optional month filter. |

## Limits

- Output language is English (`lang=en`).
- Daily climate tools fetch one year at a time (up to 400 rows). Station codes are HKO codes such as `HKO` (Headquarters) or `KP` (King's Park); `HKO` is the default.
- Climate data for the current month may be incomplete or absent until HKO publishes it; the tools report an error when no records exist for the chosen period.
- HKO returns HTTP 200 with an HTML hint for invalid parameters; the tools turn that into an error message.

## Data sources

- [HKO Open Data API documentation](https://data.weather.gov.hk/weatherAPI/doc/HKO_Open_Data_API_Documentation.pdf)
- [HKO weather API](https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=flw&lang=en)
- [Hong Kong Observatory](https://www.hko.gov.hk/)

## Licence

MIT

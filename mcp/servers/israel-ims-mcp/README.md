# Israel IMS MCP

Weather in Israel from the [Israel Meteorological Service](https://ims.gov.il/) (IMS): real-time station observations and 6-hourly city forecasts from the official XML feeds. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/israel-ims-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "israel-ims-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/israel-ims-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `latest_observations` | Real-time station observations: temperature, humidity, rain, wind direction and speed, and gust. Optional `station` name or number filter. |
| `list_cities` | IMS forecast locations with ID, coordinates and height. Optional `query` filter. |
| `forecast` | 6-hourly city forecast (up to 7 days): temperature, min/max, humidity, wind, rain and feels-like. Filters locations by name or ID. |

## Notes

- Observations come from `imslasthour.xml`; forecasts come from `isr_cities_1week_6hr_forecast.xml`.
- The forecast feed is a large XML file (about 3.6 MB), so each `forecast` or `list_cities` call downloads it fresh.
- Wind speed values are shown as published by IMS (no unit conversion is applied); wind direction is in degrees.

## Data sources

- [ims.gov.il](https://ims.gov.il/) weather data
- [IMS observations XML](https://ims.gov.il/sites/default/files/ims_data/xml_files/imslasthour.xml)
- [IMS city forecast XML](https://ims.gov.il/sites/default/files/ims_data/xml_files/isr_cities_1week_6hr_forecast.xml)

## Licence

MIT

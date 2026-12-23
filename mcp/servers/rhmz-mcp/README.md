# RHMZ MCP

Weather and river data from the [Republic Hydrometeorological Service of Serbia](https://www.hidmet.gov.rs/) (RHMZ / РХМЗ). Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/rhmz-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "rhmz-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/rhmz-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `current_observations` | Live observations from major Serbian meteorological stations: temperature, pressure, wind, humidity and weather. Optional `station` filter. |
| `river_forecast` | River level forecast for hydrological stations: current level, daily forecast levels, regular and emergency defence thresholds. Optional `river` and `station` filters. |

## Notes

- Observations come from the official Atom feed `hidmet.gov.rs/eng/osmotreni/index.xml` (in English).
- River forecasts come from `hidmet.gov.rs/latin/prognoza/prognoza_voda.xml` (Serbian Latin, refreshed daily).
- Data is fetched live on each call.

## Data sources

- [RHMZ observations feed](https://hidmet.gov.rs/eng/osmotreni/index.xml)
- [RHMZ river forecast feed](https://www.hidmet.gov.rs/latin/prognoza/prognoza_voda.php)

## Licence

MIT

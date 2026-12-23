# NOAA GML MCP

Greenhouse gas trends from the [NOAA Global Monitoring Laboratory](https://gml.noaa.gov/ccgg/trends/): CO2, CH4, N2O and SF6 monthly and annual means. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/noaa-gml-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "noaa-gml-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/noaa-gml-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_gases` | Gases covered with site, units, latest monthly value and latest annual mean. |
| `latest` | Latest monthly value, uncertainty, change vs previous month, change vs same month last year, latest annual mean. |
| `monthly` | Recent monthly values (1–240 months) with seasonally adjusted value (CO2) or trend (CH4, N2O, SF6). |
| `annual` | Recent annual means (1–100 years) with uncertainty. |

## Notes

- Gases: `co2` (Mauna Loa, ppm), `ch4` (global marine surface, ppb), `n2o` (global marine surface, ppb), `sf6` (global marine surface, ppt).
- NOAA marks not-yet-calculated uncertainties with `-9.99`; those are shown as missing.
- Data comes live from `gml.noaa.gov` text files and is cached in memory per session.

## Data source

- [NOAA GML CCGG trends](https://gml.noaa.gov/ccgg/trends/)

## Licence

MIT

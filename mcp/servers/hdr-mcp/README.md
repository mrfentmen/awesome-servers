# HDR MCP

Human development data from the [UN Human Development Report](https://hdr.undp.org/) (HDR 2023–24 composite indices time series): HDI, life expectancy, schooling, GNI per capita, gender and inequality indices, and more, by country and year. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/hdr-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "hdr-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/hdr-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_indicators` | All indicator prefixes in the CSV (`hdi`, `le`, `eys`, `mys`, `gnipc`, `gii`, `ihdi`, `phdi`, …) with labels and available year ranges. |
| `country_profile` | Profile for one country and year: HDI group, region, HDI rank (2022), HDI, life expectancy, expected and mean years of schooling, GNI per capita. |
| `indicator_trend` | Year-by-year values of one indicator for one country (default `hdi`). |
| `ranking` | Top countries on one indicator for a year (rank indicators list the lowest rank numbers first). |

## Notes

- Data covers 1990–2022 for most indicators; the rank columns only exist for 2022.
- The CSV is about 1.9 MB and is Windows-1252 encoded; the server decodes it correctly (for example Côte d'Ivoire, Türkiye) and caches it in memory for 10 minutes per process.
- Region codes (AS, EAP, ECA, LAC, SA, SSA) are shown with their full names.

## Data source

- [UNDP HDR data downloads](https://hdr.undp.org/data-center/documentation-and-downloads)
- [HDR 2023–24 composite indices time series CSV](https://hdr.undp.org/sites/default/files/2023-24_HDR/HDR23-24_Composite_indices_complete_time_series.csv)

## Licence

MIT

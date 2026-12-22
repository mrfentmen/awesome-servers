# StatCan MCP

Statistics Canada data from the [Web Data Service (WDS) API](https://www.statcan.gc.ca/en/developers/wds). Search tables, read cube metadata and dimensions, and fetch the latest data points for vectors. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/statcan-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "statcan-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/statcan-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `search_cubes` | Search StatCan tables by title, CANSIM ID or product id. Shows years, release date and archived status. |
| `get_cube_metadata` | Read one table: CANSIM ID, period, frequency, series counts, archive status and dimensions with member names. |
| `get_series_data` | Fetch the latest data points for 1–10 StatCan vectors: period, value and release time. |

## Notes

- Product ids are StatCan table ids (for example `18100004` = monthly CPI). Vector ids identify one series inside a table (for example `41690973` = Canada, all-items CPI). Vector ids are listed in StatCan table downloads and the WDS documentation.
- `get_cube_metadata` lists dimension member ids and names. Values are fetched by vector id with `get_series_data`.
- Frequency codes are StatCan WDS codes and are shown as returned; the API reference explains each code.
- Results are cached in memory per session; output is capped at about 18,000 characters.

## Data source

- [Statistics Canada WDS API](https://www150.statcan.gc.ca/t1/wds/rest)
- [WDS user guide](https://www.statcan.gc.ca/en/developers/wds/user-guide)

## Licence

MIT

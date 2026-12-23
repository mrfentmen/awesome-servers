# Helioviewer MCP

Solar observatory data from the [Helioviewer API](https://api.helioviewer.org/docs/v2/): list data sources, check instrument status, find the closest image to a time, and read JP2/FITS headers. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/helioviewer-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "helioviewer-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/helioviewer-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_data_sources` | List data sources (observatory / instrument / wavelength) with `sourceId`, nickname and coverage. Filter by `observatory` or `keyword`. |
| `get_status` | Latest image time, seconds behind, level and measurement for each instrument group. |
| `get_closest_image` | Closest image to a date/time for a `source_id`: image id, timestamp, dimensions, pixel scale, Sun radius and distance. |
| `get_image_header` | JP2/FITS header for an image id: telescope, instrument, wavelength, observation time, exposure, dimensions, data statistics. |

## Notes

- Dates accept `2026-12-01T00:00:00Z`, `2026-12-01 12:30` or `2026-12-01` (UTC).
- Common source IDs: 10 = SDO AIA 171, 13 = SDO AIA 304, 4 = SOHO LASCO C2 — confirm with `list_data_sources`.
- Helioviewer `dsun` is shown as meters and `rsun` as pixels, as returned by the API.
- Responses come live from `api.helioviewer.org/v2` and are cached in memory per session.

## Data source

- [Helioviewer API documentation](https://api.helioviewer.org/docs/v2/)

## Licence

MIT

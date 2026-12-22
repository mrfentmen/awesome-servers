# Safecast MCP

Crowd-sourced radiation readings from [Safecast](https://safecast.org). List measurements by date and device, fetch recent readings, and list devices. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/safecast-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "safecast-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/safecast-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_measurements` | List readings filtered by capture time window and device id. Shows value, unit, time, coordinates and device. |
| `recent_measurements` | Get readings from the last N hours, optionally filtered by unit (`cpm`, `usv`, `celcius`). |
| `list_devices` | List Safecast devices: id, manufacturer, model and sensor. |

## Notes

- Safecast readings are volunteer-submitted. Sensors and units differ by device; read the `unit` field.
- The API can return rows with bad clocks. `recent_measurements` keeps only rows inside the time window and drops future-dated rows.
- `list_measurements` returns raw API pages; `recent_measurements` scans the first 100 rows since the cut-off.
- Results are cached in memory per session; output is capped at about 18,000 characters.

## Data source

- [Safecast API](https://api.safecast.org/)
- [Safecast map](https://safecast.org/tilemap/)

## Licence

MIT

# Callsign MCP

US amateur radio callsign lookup using FCC licence data from [callook.info](https://callook.info/): one callsign, a batch of up to 10, and great-circle distance/bearing between two callsigns. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/callsign-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "callsign-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/callsign-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `lookup_callsign` | Look up one callsign: status, licence type, licensee/trustee, operator class, address, grid and coordinates, grant/expiry dates, FRN, FCC ULS link. |
| `lookup_callsigns` | Look up 2 to 10 callsigns in one call. Invalid or unknown callsigns come back marked `INVALID`. |
| `callsign_distance` | Great-circle distance in km and miles, initial bearing in degrees and compass direction, between two valid callsigns. |

## Notes

- callook.info covers **US-issued** amateur callsigns (FCC licence data). Non-US callsigns usually return `INVALID`.
- Unknown callsigns return `INVALID` (not an error). Malformed input (not 3–10 letters/digits) is rejected with a clear message.
- Dates in records are shown as they come from the FCC data (MM/DD/YYYY).
- Responses are cached in memory per session.

## Licence

MIT

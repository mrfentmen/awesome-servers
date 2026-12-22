# GWOSC MCP

Gravitational-wave events from the [Gravitational Wave Open Science Center](https://gwosc.org) (LIGO, Virgo, KAGRA). List catalogs, search events, and read masses, distance, SNR, redshift and false alarm rate. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/gwosc-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "gwosc-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/gwosc-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_catalogs` | List GWOSC catalogs (GWTC, O4 discovery papers, others) with event counts. |
| `list_events` | Search events by catalog or name text, newest first. Shows masses, SNR, distance and GPS time. |
| `get_event` | Read one event: source masses with uncertainties, total/chirp mass, SNR, distance, redshift, spin, far. |

## Notes

- Event data comes from `gwosc.org/eventapi/json/`.
- UTC times are converted from GPS seconds and are approximate (leap seconds are not applied).
- Responses are cached in memory per session; output is capped at about 18,000 characters.

## Data source

- [GWOSC event API](https://gwosc.org/eventapi/html/)
- [GWOSC](https://gwosc.org/)

## Licence

MIT

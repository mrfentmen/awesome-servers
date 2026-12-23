# NASA DSN MCP

Live status of NASA's Deep Space Network (DSN Now) — stations, dishes, spacecraft and signal rates. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/nasa-dsn-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "nasa-dsn-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/nasa-dsn-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_stations` | Snapshot of Goldstone, Madrid and Canberra: each dish, tracked spacecraft, downlink/uplink rates and activity. |
| `get_dish` | One antenna (`DSS26`, `DSS43`, ...): pointing, wind, tracked spacecraft, ranges, and all up/down signals with band, rate and power. |
| `list_spacecraft` | Spacecraft currently tracked by the DSN, with dishes and active rates. |
| `get_spacecraft` | One spacecraft (for example `JWST`, `MRO`, `KPLO`, `SOHO`): every dish talking to it and its signals. |

## Notes

- Data is live from `https://eyes.nasa.gov/dsn/data/dsn.xml` and is cached in memory for the session.
- Rates are bits per second (shown as bps, kbps, Mbps or Gbps). Ranges are km when the feed reports them.
- The `DSN` target (id 99) is an antenna test/calibration target, so it is hidden from spacecraft lists.

## Data source

- [DSN Now](https://eyes.nasa.gov/apps/dsn-now/dsn.html)
- [DSN Now XML feed](https://eyes.nasa.gov/dsn/data/dsn.xml)

## Licence

MIT

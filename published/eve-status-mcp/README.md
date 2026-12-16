# eve-status-mcp

MCP server for EVE Online server status. Keyless: it reads the public ESI status endpoint.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_server_status` | Tranquility player count, version, uptime and VIP state |

## Run

```bash
npx -y @mrfentmen/eve-status-mcp
```

## Build and test

```bash
npm install
npm test
```

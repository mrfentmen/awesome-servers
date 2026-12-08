# steamspy-mcp

MCP server for SteamSpy stats. Keyless: it reads the public SteamSpy API.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_app` | Owner range, players in two weeks, reviews and top tags |

SteamSpy data is estimated and lags, so treat numbers as ballpark.

## Run

```bash
npx -y @mrfentmen/steamspy-mcp
```

## Build and test

```bash
npm install
npm test
```

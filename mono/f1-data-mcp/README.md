# f1-data-mcp

MCP server for Formula 1 data. Keyless: it reads the Jolpica API, the community Ergast replacement.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_races` | Race calendar for a season |
| `get_driver_standings` | Driver championship order |

Season: a year like `2026`, or `current`.

## Run

```bash
npx -y @mrfentmen/f1-data-mcp
```

## Build and test

```bash
npm install
npm test
```

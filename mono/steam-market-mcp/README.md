# steam-market-mcp

MCP server for the Steam Community Market. Keyless: it reads the public market price endpoint.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_item_price` | Lowest, median and 24h volume for one item |

`currency`: 1 = USD, 2 = GBP, 3 = EUR.

Steam rate-limits this endpoint. Space calls out.

## Run

```bash
npx -y @mrfentmen/steam-market-mcp
```

## Build and test

```bash
npm install
npm test
```

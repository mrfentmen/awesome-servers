# fortnite-api-mcp

MCP server for the Fortnite API. Keyless, ungated: it reads the public fortnite-api.com endpoints.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_cosmetic` | Type, rarity, series, release and icon for one cosmetic |
| `get_item_shop` | Today's item shop entries with V-Bucks prices |

## Run

```bash
npx -y @mrfentmen/fortnite-api-mcp
```

## Build and test

```bash
npm install
npm test
```

# nintendo-eshop-mcp

MCP server for Nintendo eShop prices. Keyless, ungated: it reads the public api.ec.nintendo.com price endpoint.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_eshop_price` | Sale status, regular price and discount for one or more title ids |

## Run

```bash
npx -y @mrfentmen/nintendo-eshop-mcp
```

## Build and test

```bash
npm install
npm test
```

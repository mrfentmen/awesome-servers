# cheapshark-deals-mcp

MCP server for game deals. Keyless: it reads the public CheapShark API.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_deals` | Games on sale, with sale price, normal price and cut |
| `get_stores` | Tracked stores and their ids |

## Run

```bash
npx -y @mrfentmen/cheapshark-deals-mcp
```

## Build and test

```bash
npm install
npm test
```

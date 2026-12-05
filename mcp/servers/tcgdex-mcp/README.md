# tcgdex-mcp

MCP server for TCGdex. Keyless, ungated: it reads the public api.tcgdex.net endpoints.

## Tools

| Tool | What it returns |
| --- | --- |
| `list_sets` | Trading card sets, filtered by name |
| `get_set` | One set with its first cards |
| `get_card` | One card: set, rarity, category, HP and image |

## Run

```bash
npx -y @mrfentmen/tcgdex-mcp
```

## Build and test

```bash
npm install
npm test
```

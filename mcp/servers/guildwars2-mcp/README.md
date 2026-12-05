# guildwars2-mcp

MCP server for the Guild Wars 2 API. Keyless, ungated: it reads the public api.guildwars2.com endpoints.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_item` | Type, rarity, level, binding and description for one item |
| `get_build` | Current Guild Wars 2 game build number |

## Run

```bash
npx -y @mrfentmen/guildwars2-mcp
```

## Build and test

```bash
npm install
npm test
```

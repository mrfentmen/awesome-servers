# valorant-api-mcp

MCP server for Valorant game data. Keyless: it reads the public valorant-api.com.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_agents` | Playable agents and their roles |
| `get_maps` | Map names |
| `get_weapons` | Weapons and their credit cost |
| `get_ranks` | Competitive rank tiers |

## Run

```bash
npx -y @mrfentmen/valorant-api-mcp
```

## Build and test

```bash
npm install
npm test
```

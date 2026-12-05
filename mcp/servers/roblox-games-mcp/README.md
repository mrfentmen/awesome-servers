# roblox-games-mcp

MCP server for Roblox game stats. Keyless: it reads the public Roblox games API.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_game` | Playing count, visits, favorites, creator and genre |

Needs a universe id, not a place id.

## Run

```bash
npx -y @mrfentmen/roblox-games-mcp
```

## Build and test

```bash
npm install
npm test
```

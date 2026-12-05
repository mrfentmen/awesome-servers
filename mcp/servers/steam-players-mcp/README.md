# steam-players-mcp

MCP server for live Steam player counts and achievement stats. Keyless, ungated: it reads the public Steam Web API endpoints that need no key.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_player_count` | Players in a Steam game right now |
| `get_global_achievements` | Most unlocked achievements with percentages |

## Run

```bash
npx -y @mrfentmen/steam-players-mcp
```

## Build and test

```bash
npm install
npm test
```

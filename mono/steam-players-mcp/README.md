# steam-players-mcp

MCP server for Steam player stats. Keyless: it reads the public Steam Web API stats endpoints.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_current_players` | How many people are playing a game right now |
| `get_global_achievements` | Global achievement unlock rates, rarest first |

Borderlands and some other games do not publish global achievements; the tool says so.

## Run

```bash
npx -y @mrfentmen/steam-players-mcp
```

## Build and test

```bash
npm install
npm test
```

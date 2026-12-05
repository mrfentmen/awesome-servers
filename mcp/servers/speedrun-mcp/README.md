# speedrun-mcp

MCP server for Speedrun.com. Keyless: it reads the public Speedrun.com API.

## Tools

| Tool | What it returns |
| --- | --- |
| `search_games` | Games matching a name |
| `get_game` | One game and its run categories |
| `get_leaderboard` | Top runs for a game category |

Game ids and category ids come from the API, e.g. Super Mario 64 is `o1y9wo6q`.

## Run

```bash
npx -y @mrfentmen/speedrun-mcp
```

## Build and test

```bash
npm install
npm test
```

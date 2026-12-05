# epic-games-mcp

MCP server for the Epic Games Store giveaways. Keyless: it reads the public free-games feed.

## Tools

| Tool | What it returns |
| --- | --- |
| `get_free_games` | Games free to keep right now, with the end date |
| `get_upcoming_free_games` | Games free next, with the start date |

## Run

```bash
npx -y @mrfentmen/epic-games-mcp
```

## Build and test

```bash
npm install
npm test
```

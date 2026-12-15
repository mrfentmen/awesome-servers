# Are We Anti-Cheat Yet MCP

Keyless MCP server for the Are We Anti-Cheat Yet dataset (`games.json`). It answers: does this game work on Linux or Steam Deck, and which anti-cheat blocks it?

## Install

```bash
npm install -g @mrfentmen/awacy-mcp
```

## Use with an MCP client

```json
{
  "mcpServers": {
    "awacy-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/awacy-mcp"]
    }
  }
}
```

No API key or account is needed. This server is read-only.

## Tools

| Tool | What it does |
| --- | --- |
| `search_games` | Search games by name or slug, compatibility status, anti-cheat, or Linux native flag, with paging. |
| `get_status` | Get one game's status: compatibility, Linux native flag, anti-cheat list, notes, updates, and links. |
| `list_by_anticheat` | List games that use an anti-cheat, with an optional status filter and paging. |
| `list_linux_native` | List Linux-native games, with an optional status or anti-cheat filter and paging. |
| `compare_games` | Compare 2 to 5 games side by side: status, Linux native flag, anti-cheat, and last change date. |
| `dataset_info` | Report the dataset summary: game count, status counts, Linux native count, anti-cheat count, latest change date, source. |

### Inputs and limits

- `limit`: 1 to 500. Default 25.
- `offset`: zero or more for paging.
- `status`: `Supported`, `Running`, `Broken`, `Denied`, or `Planned`.
- `query`, `game`, `anticheat`: 1 to 100 characters. Game and anti-cheat text matches names that contain it.
- `games` for `compare_games`: 2 to 5 game names or slugs.
- If a game name matches several games, the tool lists the matches so you can use a more exact name.

## Limits and privacy

- Fetches the public dataset once from `https://raw.githubusercontent.com/AreWeAntiCheatYet/AreWeAntiCheatYet/master/games.json` and keeps it in memory for 1 hour.
- Requests send a custom `User-Agent`, time out after 20 seconds, and retry one 429 or 5xx response after a short wait.
- No account, no writes, and no telemetry.
- Data source: https://github.com/AreWeAntiCheatYet/AreWeAntiCheatYet and https://areweanticheatyet.com/

## Development

```bash
npm install
npm run build
npm test
npm run test:smoke
```

`npm test` runs offline unit tests. `npm run test:smoke` starts the built server and calls the live dataset.

MIT licence.

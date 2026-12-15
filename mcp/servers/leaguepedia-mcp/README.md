# Leaguepedia MCP

Keyless MCP server for the Leaguepedia (League of Legends esports wiki) MediaWiki API. It reads Cargo tables: tournaments, match schedule entries, teams, players, and player scoreboard rows.

## Install

```bash
npm install -g @mrfentmen/leaguepedia-mcp
```

## Use with an MCP client

```json
{
  "mcpServers": {
    "leaguepedia-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/leaguepedia-mcp"]
    }
  }
}
```

No API key or account is needed. This server is read-only.

## Tools

| Tool | What it does |
| --- | --- |
| `list_tables` | List Leaguepedia Cargo tables, with an optional name filter. |
| `query_table` | Run a simple read-only Cargo query on one table: fields, optional `where`, `orderBy`, `limit`, and `offset`. |
| `get_tournaments` | Find tournaments by name, league, region, or year, newest start date first. |
| `get_matches` | Find match schedule entries by team, tournament, or date range, newest match time first. |
| `get_team` | Get a team profile (region, location, status, page link) and current player roster. |
| `get_player` | Get a player profile: team, role, country, residency, birth date, status, and page link. |
| `get_scoreboard` | Get player scoreboard rows (champion, K/D/A, CS, gold, role, teams, result) by game, match, tournament, player, team, or date range. |

### Inputs and limits

- `limit`: 1 to 500 for `list_tables` and `query_table`; 1 to 100 for the other tools.
- `offset`: zero or more for paging.
- Dates: `YYYY-MM-DD`.
- `query_table` works on one table and simple filters only. `where` is passed to Cargo; it cannot contain `;`, `--`, `/*`, `*/`, or `#`. Use `list_tables` to find table names, then `query_table` to try field names.
- `team`, `player`, and `name` text filters match names that contain the text. If several teams or players match, the tool lists them so you can pick a more exact name.

## Limits and privacy

- Uses public read-only Leaguepedia (Fandom) API requests at `https://lol.fandom.com/api.php` only. There are no write tools.
- Requests send a custom `User-Agent`, time out after 20 seconds, are paced at least 1.5 seconds apart, and retry one rate-limit or server error response after a short wait.
- Responses are cached for 5 minutes. The Cargo table list is cached for 1 hour.
- Anonymous Cargo requests can be limited to about one request per minute. The server caches responses and spaces requests to reduce rate limits. If the limit is hit, wait and retry. A Fandom bot password is needed for high volume; this server does not use one.
- API endpoint: https://lol.fandom.com/api.php

## Development

```bash
npm install
npm run build
npm test
npm run test:smoke
```

`npm test` runs offline unit tests. `npm run test:smoke` starts the built server and calls live Leaguepedia endpoints.

MIT licence.

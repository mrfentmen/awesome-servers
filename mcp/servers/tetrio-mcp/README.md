# TETR.IO MCP

Keyless MCP server for the public TETRA CHANNEL API of TETR.IO. It reads player profiles, game-mode summaries, leaderboards, personal records, record leaderboards, news, and achievements.

## Install

```bash
npm install -g @mrfentmen/tetrio-mcp
```

## Use with an MCP client

```json
{
  "mcpServers": {
    "tetrio-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/tetrio-mcp"]
    }
  }
}
```

No API key or account is needed. This server is read-only.

## Tools

| Tool | What it does |
| --- | --- |
| `get_user` | Get a user profile: role, country, XP, games, play time, AR, badges, social connections, bio, and account age. |
| `get_user_summaries` | Get all game-mode summaries, or one of `40l`, `blitz`, `zenith`, `zenithex`, `league`, `zen`, or `achievements`. |
| `search_users` | Find users by a linked social connection (`discord`, `twitch`, `twitter`, `reddit`, `youtube`, `steam`) with `id`, `username`, or `display_username`. |
| `get_leaderboard` | Get the `league`, `xp`, or `ar` user leaderboard with optional country filter and cursor paging. |
| `get_user_records` | List a user's `top`, `recent`, or `progression` records for one game mode. |
| `get_records` | Get a record leaderboard such as `40l_global`, `blitz_country_US`, or `zenith_global@2024w31`. |
| `get_news` | Get latest news from all streams, or one stream (`global` or `user_<id>`). |
| `get_achievements` | List a user's achievements with values, ranks, positions, progress, and descriptions. |

### Inputs and limits

- `user`: TETR.IO username (case-insensitive) or user ID.
- `limit`: 1 to 100. Default 25 for leaderboards and records, 20 for achievements, 10 for user records.
- `after` / `before`: cursor values made of three numbers separated by colons. Do not pass both.
- `country`: two-letter ISO country code for leaderboards.
- `leaderboard` for `get_records`: `<gamemode>_global` or `<gamemode>_country_<CC>`, with optional `@<revolution>`.
- `stream`: `global` or `user_<id>`. Leave it out to read all streams.

### User search limit

TETR.IO does not offer plain username search. `search_users` only looks up users by a linked social connection (`connection:kind:value`). Use `get_user` when you already know the username.

## Limits and privacy

- Uses public TETRA CHANNEL API reads at `https://ch.tetr.io/api/` only. It does not call the main game API and has no write tools.
- Requests send a custom `User-Agent`, time out after 20 seconds, are paced to about one per second, and retry one 429 or 5xx response after a short wait.
- Responses are cached using TETR.IO's `cache.cached_until` value. If that field is missing, the server caches for 60 seconds.
- Hidden profile fields (for example hidden games played or country) are shown as hidden or omitted.
- API docs: https://tetr.io/about/api/

## Development

```bash
npm install
npm run build
npm test
npm run test:smoke
```

`npm test` runs offline unit tests. `npm run test:smoke` starts the built server and calls live TETRA CHANNEL endpoints. Live calls are paced about one per second, so the smoke test takes a few seconds.

MIT licence.

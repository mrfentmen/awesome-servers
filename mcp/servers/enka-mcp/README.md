# Enka MCP

Keyless MCP server for public Enka.Network player showcases. Works with Genshin Impact, Honkai: Star Rail, and Zenless Zone Zero.

## Install

```bash
npm install -g @mrfentmen/enka-mcp
```

## Use with an MCP client

```json
{
  "mcpServers": {
    "enka-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/enka-mcp"]
    }
  }
}
```

No API key or account is needed.

## Tools

| Tool | What it does |
| --- | --- |
| `get_player_info` | Get public profile info for a UID: nickname, level, signature, achievements, region, linked Enka profile, and cache TTL. Uses the faster info-only endpoint. |
| `get_showcase` | Get the player summary and a compact list of showcase characters with levels, gear counts, and weapon status. |
| `get_character_builds` | Get compact build details for every showcase character: level, skill levels, weapon/light cone/W-Engine, and artifacts, relics, or drive discs. |
| `summarize_build` | Summarize one showcase character build. Picks the first character unless `avatar_id` is given. |
| `list_characters` | List showcase character IDs and levels. |

### Inputs

- `game`: `genshin` (default), `hsr`, or `zzz`.
- `uid`: digits only, for example `618285856`.
- `avatar_id`: optional, only for `summarize_build`. Defaults to the first showcase character.

### Example calls

```json
{ "uid": "618285856", "game": "genshin" }
```

```json
{ "uid": "800069903", "game": "hsr" }
```

```json
{ "uid": "1316621282", "game": "zzz" }
```

```json
{ "uid": "618285856", "game": "genshin", "avatar_id": "10000021" }
```

## Limits and privacy

- Reads public showcase data from Enka.Network. Private or empty showcases return no characters instead of inventing data.
- Responses use Enka IDs and numeric values, not localized character, weapon, or artifact names. The server does not ship game localization tables.
- Responses are cached in memory for the `ttl` returned by Enka. Network requests are spaced at least 1 second apart to respect dynamic rate limits.
- HTTP 400, 404 (including `profile_unavailable`), 424, 429, and 5xx errors become clear tool errors.
- Data source: [EnkaNetwork/API-docs](https://github.com/EnkaNetwork/API-docs).

## Development

```bash
npm install
npm run build
npm test
npm run test:smoke
```

`npm test` runs offline unit tests against fixtures. `npm run test:smoke` starts the built server and calls the live Enka API.

MIT licence.

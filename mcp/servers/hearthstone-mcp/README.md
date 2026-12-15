# Hearthstone MCP

Keyless MCP server for the HearthstoneJSON collectible card dataset. It searches cards, reads card details, and lists sets, classes, and mechanics.

## Install

```bash
npm install -g @mrfentmen/hearthstone-mcp
```

## Use with an MCP client

```json
{
  "mcpServers": {
    "hearthstone-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/hearthstone-mcp"]
    }
  }
}
```

No API key or account is needed. This server is read-only.

## Tools

| Tool | What it does |
| --- | --- |
| `search_cards` | Search collectible cards by name, text, class, set, rarity, type, or mechanic, with paging. |
| `get_card` | Get one card's full details by card ID or name: stats, text, flavor, mechanics, flags, artist. |
| `list_sets` | List card sets with card counts. Use these names as `set` filters. |
| `list_classes` | List classes with card counts. Use these names as `cardClass` filters. |
| `list_keywords` | List card mechanics (keywords) with card counts. Use these names as `mechanic` filters. |
| `get_cards_by_class` | List cards for one class, sorted by name, with paging. |
| `get_cards_by_set` | List cards in one set, with an optional class filter and paging. |

### Inputs and limits

- `limit`: 1 to 500. Default 25.
- `offset`: zero or more for paging.
- `query`, `text`, `cardClass`, `set`, `rarity`, `type`, `mechanic`: 1 to 100 characters. Class, set, rarity, type, and mechanic values are matched without case sensitivity against the dataset.
- `nameOrId` for `get_card`: exact card ID (for example `CORE_CS2_029`), exact name, or part of a name. If several cards match, the tool lists them.
- `rarity`: `COMMON`, `RARE`, `EPIC`, `LEGENDARY`, or `FREE`.
- `type`: `MINION`, `SPELL`, `WEAPON`, `HERO`, or `LOCATION`.

## Limits and privacy

- Fetches the public collectible card dataset once from `https://api.hearthstonejson.com/v1/latest/enUS/cards.collectible.json` and keeps it in memory for 1 hour.
- Requests send a custom `User-Agent`, time out after 30 seconds, and retry one 429 or 5xx response after a short wait.
- No account, no writes, and no telemetry.
- Card data comes from HearthstoneJSON (https://hearthstonejson.com/). This is not an official Blizzard API. Follow Blizzard's fan-content policy for any published use.

## Development

```bash
npm install
npm run build
npm test
npm run test:smoke
```

`npm test` runs offline unit tests. `npm run test:smoke` starts the built server and calls the live dataset.

MIT licence.

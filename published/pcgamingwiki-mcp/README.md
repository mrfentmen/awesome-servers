# pcgamingwiki-mcp

MCP server over [PCGamingWiki](https://www.pcgamingwiki.com) — the community wiki of
game fixes, save-game locations, configuration file paths, engine details and system
requirements.

No API key. PCGamingWiki runs MediaWiki, so this reads its public `api.php` the same way
a browser does. One request per tool call, descriptive User-Agent.

## Tools (6)

| Tool | What it gives you |
|---|---|
| `search_games` | Find a game page by title, series or keyword |
| `get_sections` | The page outline: availability, monetization, essential improvements, save game data, configuration, issues fixed |
| `get_section` | One section's wiki markup, by index |
| `get_page` | The full wiki markup of a page |
| `get_links` | Pages it links to (series, engine, related titles) |
| `get_categories` | Genre, engine, mode and release-year categories |

## Why it is useful

Patch notes and store pages tell you what a game is. PCGamingWiki tells you where the
save file lives, which config file to edit, whether a fix exists, and what breaks on
Linux. That is the part an agent cannot guess.

## Install

```bash
npx -y @mrfentmen/pcgamingwiki-mcp
```

Claude Desktop / Claude Code config:

```json
{
  "mcpServers": {
    "pcgamingwiki": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/pcgamingwiki-mcp"]
    }
  }
}
```

## Requirements

- Node 20+
- Internet access to www.pcgamingwiki.com

## Develop

```bash
npm install
npm run build
npm test
```

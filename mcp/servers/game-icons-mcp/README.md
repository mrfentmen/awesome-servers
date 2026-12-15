# Game-icons MCP

Keyless MCP server for the [Game-icons.net](https://game-icons.net) library. It searches 4,100+ site-ready free game icons, gets icon details, downloads SVG text or PNG image data, lists tag categories and authors, and builds credit text.

## Install

```bash
npm install -g @mrfentmen/game-icons-mcp
```

## Use with an MCP client

```json
{
  "mcpServers": {
    "game-icons-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/game-icons-mcp"]
    }
  }
}
```

No API key or account is needed. This server is read-only.

## Tools

| Tool | What it does |
| --- | --- |
| `search_icons` | Search icons by name words and optional author. Returns `author/slug` references, sizes, and credit reminder. |
| `get_icon` | Get icon URLs, source link, author, license, credit line, and file size. Accepts `author/slug` or a unique slug. |
| `download_svg` | Fetch the SVG from game-icons.net and return its text with author credit and license. |
| `download_png` | Fetch the PNG from game-icons.net and return it as an MCP image block with author credit and license. |
| `list_categories` | List game-icons.net tag categories and all icon authors with icon counts. |
| `build_attribution` | Build grouped credit text for 1 to 50 icons. |

### Inputs

- `icon`: `author/slug` (e.g. `andymeneely/police-badge`) or a unique slug (e.g. `police-badge`). If a slug exists under more than one author, use `author/slug`.
- `query`: icon name words, for example `shield` or `police badge`.
- `author`: author handle, for example `lorc`. Use `list_categories` to see all authors.
- `limit`: 1 to 50. Default 20. `offset`: 0 or more.
- `icons`: array of 1 to 50 icon references for `build_attribution`.

## Licence and credit

Icons on Game-icons.net are provided under Creative Commons Attribution 3.0 (CC BY 3.0), or CC0 where the author notes it. Every tool result includes the author and credit line. When you publish or ship an icon, include credit like:

```text
Icons made by andymeneely — https://game-icons.net/1x1/andymeneely/police-badge.html
Licensed under CC BY 3.0: https://creativecommons.org/licenses/by/3.0/
```

Check the full author notes in [license.txt](https://github.com/game-icons/icons/blob/master/license.txt). `build_attribution` creates this text for you.

## How it works

- The icon index comes from the public jsDelivr API for `game-icons/icons@master` and is cached in memory for 1 hour. There are no GitHub API rate limits. The repo's `badges/` overlay folder and `delapouite/female-vampire` are excluded because game-icons.net has no public page or asset for them, so every listed page and download link resolves.
- SVG and PNG files come from `https://game-icons.net/icons/ffffff/000000/1x1/<author>/<slug>.<ext>` (white foreground, black background, 1x1). Custom colours are not supported. If the site SVG is missing, `download_svg` falls back to the raw repo SVG on jsDelivr.
- `download_svg` returns SVG markup as text. `download_png` returns an MCP image content block with base64 PNG data plus a text block with credit and source URL.
- Tag categories come from the game-icons.net home page. Tags are not used as a search filter; search matches icon names and author handles.
- Requests send a custom `User-Agent`, time out after 20 seconds, are paced, and retry one 429 or 5xx response.
- Data source: https://game-icons.net/ and https://github.com/game-icons/icons

## Development

```bash
npm install
npm run build
npm test
npm run test:smoke
```

`npm test` runs offline unit tests. `npm run test:smoke` starts the built server and calls the live index, site, SVG, and PNG endpoints.

MIT licence for this server. Icons keep their own CC BY 3.0 / CC0 licence.

# Hymnal MCP

Search 300 traditional hymns by title, number, lyrics or category. Keyless — no signup, no API key, no environment variables.

Data comes from the Open Hymnal JSON project (Watchman hymnal, 300 hymns, MIT licence).

## Install

```bash
npx -y @mrfentmen/hymnal-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "hymnal-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/hymnal-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_hymns` | List hymns by number, with optional category filter and paging. |
| `search_hymns` | Find hymns by title, lyric phrase or category. |
| `get_hymn` | Full lyrics for one hymn, by number or title. |
| `random_hymn` | Pick a random hymn, optionally from one category. |
| `list_categories` | Hymn categories with counts. |
| `hymn_of_the_day` | A hymn picked by date (same hymn all day). |

## Notes

- The hymn list is downloaded once per session and cached in memory (~540 KB).
- Verses, choruses and other sections are labelled in the output.
- Text matches are case-insensitive.

## Data source

[Open Hymnal JSON](https://github.com/h1rdr3v2/open-hymnal-json) — `hymns/watchman/hymns.json`.

## Licence

MIT

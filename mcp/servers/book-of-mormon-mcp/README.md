# Book of Mormon MCP

The Book of Mormon (1830 edition): read any chapter by book and chapter, and search all verses. Keyless — no signup, no API key, no environment variables.

Text and search come from the public [urantia.dev](https://api.urantia.dev) scriptures API. The text follows the 1830 first edition as published by Joseph Smith.

## Install

```bash
npx -y @mrfentmen/book-of-mormon-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "book-of-mormon-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/book-of-mormon-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_books` | List the 15 books of the Book of Mormon with their chapter counts. |
| `get_chapter` | Read one chapter: give a book number (1–15) and a chapter number. |
| `search_scriptures` | Find a word or phrase across all verses. |

## Books

| # | Book | Chapters |
|---|---|---|
| 1 | 1 Nephi | 22 |
| 2 | 2 Nephi | 33 |
| 3 | Jacob | 7 |
| 4 | Enos | 1 |
| 5 | Jarom | 1 |
| 6 | Omni | 1 |
| 7 | Words of Mormon | 1 |
| 8 | Mosiah | 29 |
| 9 | Alma | 63 |
| 10 | Helaman | 16 |
| 11 | 3 Nephi | 30 |
| 12 | 4 Nephi | 1 |
| 13 | Mormon | 9 |
| 14 | Ether | 15 |
| 15 | Moroni | 10 |

## Notes

- Replies are fetched live and cached in memory for the session. All 239 chapters are available.
- Long chapters are capped at about 18,000 characters with a truncation note.
- `search_scriptures` uses the urantia.dev text index and returns verse references that work with `get_chapter`.

## Data source

- [urantia.dev scriptures API — Book of Mormon](https://api.urantia.dev/scriptures/book-of-mormon)

## Licence

MIT

# Canon Law MCP

Catholic Code of Canon Law (1983, English): browse sections, read canons and search the text from the Vatican archive. Keyless — no signup, no API key, no environment variables.

Text comes from the official [Vatican archive](https://www.vatican.va/archive/cod-iuris-canonici/cic_index_en.html). The archive has no search endpoint, so this server reads its 43 canon-range pages on demand and caches them in memory.

## Install

```bash
npx -y @mrfentmen/canon-law-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "canon-law-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/canon-law-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_sections` | List the 7 books, canon ranges and titles of the Code (1752 canons in 43 sections). |
| `get_canon` | Read one canon (1–1752) with its book, section title and source URL. |
| `get_canons` | Read a range of up to 25 consecutive canons. |
| `search_canon_law` | Search the canon text for a word or phrase; optional `book` 1–7 narrows the search. |

## Notes

- The first search across the whole Code downloads all 43 Vatican pages (about 20 seconds); later calls use the in-memory cache.
- Some canons (111 and 112) appear in Latin on the Vatican's English page; the server returns what the page publishes.
- Page parsing accepts only sequential canon numbers, so earlier-version appendix blocks are skipped.
- A range reply is capped at about 20,000 characters.

## Data source

- [Code of Canon Law — Vatican archive](https://www.vatican.va/archive/cod-iuris-canonici/cic_index_en.html)

## Licence

MIT

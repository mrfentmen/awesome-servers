# Siddur MCP

Jewish siddur (prayer book) prayers in Hebrew and English: browse sections, find prayers by title and read them from Sefaria. Keyless — no signup, no API key, no environment variables.

Texts come from the public [Sefaria](https://www.sefaria.org) API. Three editions: Siddur Ashkenaz, Siddur Sefard and Siddur Edot HaMizrach.

## Install

```bash
npx -y @mrfentmen/siddur-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "siddur-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/siddur-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_siddur_sections` | List the top-level sections of a siddur with prayer counts; pass a section path to see sub-sections. |
| `find_prayer` | Search prayer titles and section paths (e.g. "modeh ani", "kaddish") in one siddur or all three. Returns Sefaria refs. |
| `get_prayer` | Read a prayer in Hebrew and English by full Sefaria ref or by path (e.g. "Weekday, Shacharit, Preparatory Prayers, Modeh Ani"). |

## Notes

- The siddur structure (index) is fetched once per edition and cached in memory for the session.
- Some leaves in Sefaria's index have no indexed text (HTTP error or empty); those return a clear error instead of an empty page.
- Prayer text falls back to Sefaria's v3 API when the v1 `/api/texts` reply is empty or fails.
- Replies are capped at about 14,000 characters.

## Data source

- [Sefaria API](https://www.sefaria.org/api)

## Licence

MIT

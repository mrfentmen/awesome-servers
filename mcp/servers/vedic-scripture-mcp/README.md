# Vedic Scripture MCP

Hindu scripture: the Bhagavad Gita (chapters and verses with Sanskrit, IAST and six English translations), the 108 Upanishads, the Rig Veda and scripture search. Keyless — no signup, no API key, no environment variables.

Sources: [vedicscriptures.github.io](https://vedicscriptures.github.io) for the Bhagavad Gita and Upanishads, and the public [urantia.dev](https://api.urantia.dev) scriptures API for the Rig Veda (Ralph T. H. Griffith, 1896) and search.

## Install

```bash
npx -y @mrfentmen/vedic-scripture-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "vedic-scripture-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/vedic-scripture-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_gita_chapters` | List the 18 Bhagavad Gita chapters with meanings and verse counts. |
| `get_gita_chapter` | Show a chapter's names, verse count and English summary. |
| `get_gita_verse` | Read a verse: Sanskrit sloka, IAST and English translations from six commentators. |
| `list_upanishads` | List the 108 Upanishads with ids and mantra counts. |
| `get_upanishad` | Read an Upanishad's details or one mantra (Sanskrit + IAST). |
| `read_rig_veda` | List the 10 books, show one book, or read a hymn (book + hymn). |
| `search_scriptures` | Search the Rig Veda, Bhagavad Gita or Upanishads (urantia.dev editions). |

## Notes

- The Upanishad API gives Sanskrit and IAST only; it has no English translation.
- `search_scriptures` uses the urantia.dev editions (Rig Veda: Griffith; Bhagavad Gita and Upanishads: urantia.dev translations), which can differ in wording from the vedicscriptures verse translations.
- Replies are fetched live and cached in memory; long replies are capped at about 18,000 characters.

## Data sources

- [vedicscriptures.github.io](https://vedicscriptures.github.io)
- [urantia.dev scriptures API](https://api.urantia.dev/scriptures)

## Licence

MIT

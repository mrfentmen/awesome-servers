# Hindu Epics MCP

The Hindu epics in English translation: the Ramayana (Ralph T. H. Griffith) and the Mahabharata (Kisari Mohan Ganguli) — browse books, list cantos or sections, and read them. Keyless — no signup, no API key, no environment variables.

Text comes live from the public [Wikisource](https://en.wikisource.org) MediaWiki API.

## Install

```bash
npx -y @mrfentmen/hindu-epics-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "hindu-epics-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/hindu-epics-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_scriptures` | List the two epics, their translators and notes. |
| `list_books` | List the Ramayana books (kandas) with canto counts, or the Mahabharata's 18 parvas. |
| `list_sections` | List the cantos of a Ramayana book, or the numbered sections of a Mahabharata book. |
| `get_section` | Read one canto of the Ramayana or one section of the Mahabharata. |

## Structure

- **Ramayana** (`ramayana`): 6 books, 494 cantos. Griffiths's verse translation; Wikisource has Books I–VI (the later Uttara Kanda, Book VII, is not included there).
- **Mahabharata** (`mahabharata`): 18 books (parvas). Each book is split into numbered sections (for example Book 1: Adi Parva has 236 sections).

## Notes

- Replies are fetched live and cached in memory for the session. Book and section lists are read from the Wikisource tables of contents.
- Long cantos and sections are capped at about 18,000 characters with a truncation note. Many Mahabharata sections are longer than the cap; the source URL is included so the full text can be opened.
- The server strips Wikisource page headers, navigation, footnote markers and licence footers before returning text.
- Wikisource's Ramayana page has links to all six books that are present; if Wikisource adds Book VII later, it will appear automatically.

## Data source

- [Wikisource — The Ramayana](https://en.wikisource.org/wiki/The_Ramayana)
- [Wikisource — The Mahabharata](https://en.wikisource.org/wiki/The_Mahabharata)

## Licence

MIT

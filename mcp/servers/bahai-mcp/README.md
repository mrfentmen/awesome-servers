# Baháʼí MCP

The Baháʼí writings in English from the official Baháʼí Reference Library: the Kitáb-i-Aqdas, The Hidden Words, Gleanings, the Kitáb-i-Íqán, Some Answered Questions, Paris Talks, God Passes By, prayers and more — 32 works in all. Browse the works, list sections, read a section and search inside a work. Keyless — no signup, no API key, no environment variables.

Text comes live from the official [Baháʼí Reference Library](https://www.bahai.org/library/authoritative-texts/) XHTML editions.

## Install

```bash
npx -y @mrfentmen/bahai-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "bahai-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/bahai-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_works` | List the 32 works with their work ids, titles and authors. |
| `list_sections` | List the sections of one work (long sections are split into numbered parts). |
| `get_section` | Read one section or part with its source link. |
| `search_work` | Search one work for a word or phrase; returns matching paragraphs with section titles. |

## Works

The list covers writings of Baháʼuʼlláh (12 works), the Báb (1), ʻAbduʼl‑Bahá (8), Shoghi Effendi (7), prayers (2) and the Universal House of Justice (2). Call `list_works` for the exact ids.

## Notes

- Each work is downloaded once per session (as XHTML) and cached in memory.
- The server drops the table of contents, styles and headings markup, and splits each work at its headings. The 166 numbered Gleanings become separate sections. Sections longer than about 9,000 characters are split into numbered parts, so `get_section` stays within a readable size.
- Some works have internal chapter numbers in their text rather than HTML headings (for example *Some Answered Questions*); those chapters stay inside the part that contains them, and `search_work` finds them by text.

## Data source

- [Baháʼí Reference Library — Authoritative Texts](https://www.bahai.org/library/authoritative-texts/)
- [Baháʼí Reference Library — Downloads](https://www.bahai.org/library/authoritative-texts/downloads)

## Licence

MIT

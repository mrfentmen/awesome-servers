# Catechism MCP

The Catechism of the Catholic Church in English: read any paragraph (1–2865), read a range, search the full text and browse the table of contents. Keyless — no signup, no API key, no environment variables.

Text comes from the official Vatican archive edition (`vatican.va/archive/ENG0015/`, IntraText).

## Install

```bash
npx -y @mrfentmen/catechism-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "catechism-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/catechism-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `get_paragraph` | One paragraph by number (1–2865), with its section title. |
| `get_paragraphs` | A range of paragraphs, up to 50 at a time. |
| `search_catechism` | Full-text search for a word or phrase. |
| `list_sections` | Table of contents with paragraph ranges, optionally filtered by title keyword. |
| `get_section` | Read the paragraphs of one section by title (or part of it). |

## Notes

- Paragraphs are read live from the Vatican archive pages. A small page map (`src/structure.ts`, generated from the archive index) tells the server which archive page holds each paragraph range.
- Footnote markers are removed from the text; paragraph numbers are kept.
- `search_catechism` downloads all 368 archive pages once per session (about 5–10 seconds) and caches them in memory.
- Paragraph 2077 is stored inside paragraph 2076 on the Vatican page; the parser splits it out.

## Data source

[Catechism of the Catholic Church — IntraText](https://www.vatican.va/archive/ENG0015/_INDEX.HTM), Libreria Editrice Vaticana.

## Licence

MIT

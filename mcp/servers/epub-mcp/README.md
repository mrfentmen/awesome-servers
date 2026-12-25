# epub-mcp

EPUB reader — reads EPUB metadata, chapter lists, chapter text, full-text search hits and raw archive entries from local .epub files. Works offline: no network, no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/epub-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "epub-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/epub-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `get_metadata` | read title, creators, language, publisher, date, description, subjects, identifiers and counts |
| `list_chapters` | list reading-order chapters with nav or NCX titles and archive paths |
| `read_chapter` | read one chapter as plain text by its 1-based reading-order number |
| `search_chapters` | search all chapters for a string and show matched snippets |
| `list_files` | list every file in the archive with size and compression method |
| `read_file` | read a raw archive entry as text or hex |
| `get_manifest` | list manifest items with id, href, path, media type and properties |
| `get_spine` | show spine reading order with linear flag and file presence |
| `get_toc` | show table of contents entries from EPUB 3 nav or EPUB 2 NCX |
| `get_cover` | find the cover image path, media type and size |
| `get_guide` | list EPUB 2 guide references |
| `validate_epub` | validate EPUB structure and file presence |
| `check_encryption` | check encryption.xml and list encrypted entries |
| `extract_text` | extract all chapters as plain text |
| `chapter_stats` | count characters, words and paragraphs per chapter |
| `list_links` | list chapter links as internal or external |
| `read_chapter_html` | read raw XHTML of one chapter |
| `search_regex` | search chapters with a regular expression |
| `book_summary` | summarize title, author, counts, words and characters |
| `archive_info` | report ZIP entry count, sizes and compression methods |

## Limits

Works on local files only; takes a path to an .epub file. Supports EPUB 2 (NCX titles) and EPUB 3 (nav titles), ZIP entries with stored or deflate compression, and refuses DRM-protected or encrypted entries (they fail as unsupported methods). Chapter text is limited to 18,000 characters per call, and archive files are capped at 50 MB. Images and fonts are not extracted.

## Licence

MIT

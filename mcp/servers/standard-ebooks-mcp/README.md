# Standard Ebooks MCP

Search and browse [Standard Ebooks](https://standardebooks.org/), a volunteer project that produces free, carefully edited public-domain ebooks. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/standard-ebooks-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "standard-ebooks-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/standard-ebooks-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `latest_releases` | Newest releases from the Standard Ebooks Atom feed: date, title, author and book URL. |
| `search_ebooks` | Search the library by title or author. Returns title, author and book URL for each match. |
| `get_ebook` | Book details from its page: title, authors, subjects, description and download links (EPUB, advanced EPUB, KEPUB, AZW3). |

## Notes

- Search and book details read the public website pages; new releases come from the official Atom feed (`/feeds/atom/new-releases`).
- Pass the path from search results (`/ebooks/<author>/<title>[/<translator>]`) or a full `standardebooks.org` ebook URL to `get_ebook`.
- Standard Ebooks are public domain in the United States. Check your local laws outside the US.

## Data source

- [Standard Ebooks](https://standardebooks.org/)
- [New releases feed](https://standardebooks.org/feeds/atom/new-releases)

## Licence

MIT

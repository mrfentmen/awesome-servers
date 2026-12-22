# W3C MCP

W3C technical reports from [w3.org/TR](https://www.w3.org/TR/): list and filter 1,200+ standards and drafts, read a report as clean text, and search inside it. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/w3c-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "w3c-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/w3c-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_specs` | List/filter reports in the TR index by text (shortname, title, tags, family, working group) and/or maturity status. Shows shortname, title, status, date, working groups. |
| `get_spec` | Read a report as plain text (scripts, styles, navigation and footer removed). Accepts a TR shortname like `WCAG22` or a full `https://www.w3.org/TR/...` URL. |
| `search_spec` | Search one report for a word or phrase; returns numbered matching snippets. |

## Notes

- The TR index lint at `https://www.w3.org/TR/` is fetched once per session and cached in memory; spec pages are cached after first read.
- `get_spec` output is capped at about 18,000 characters. For long reports, use `search_spec` to jump to the relevant part, or fetch the URL directly for the full page.
- `list_specs` text search covers shortname, title, family, tags and deliverer groups — not the full body text.
- Maturity levels come straight from the index (Standard, Candidate Standard, Draft Standard, Note, Draft Note, ...). Note: the TR index now labels W3C Recommendations as "Standard".

## Licence

MIT

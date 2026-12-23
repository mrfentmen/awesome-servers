# data.gov.tw MCP

Taiwan's Government Open Data Platform ([data.gov.tw](https://data.gov.tw/)) via its public API v2: search datasets and read full metadata with download resources. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/data-gov-tw-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "data-gov-tw-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/data-gov-tw-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `search_datasets` | Search datasets by keyword (Traditional Chinese or English). Returns dataset id, title, agency, category and update date; supports paging. |
| `get_dataset` | Full metadata for one dataset id: provider, category, license, cost, update frequency, dates, description, keywords, API doc and resources (format, download URL, row count, field names). |

## Notes

- Dataset ids are the `nid` values returned by search (for example `179624`).
- Metadata (titles, descriptions, field names) is mostly in Traditional Chinese, as published by the agencies.
- Resource download URLs are returned as listed by data.gov.tw; some may need a browser or may be API endpoints.

## Data source

- [data.gov.tw](https://data.gov.tw/)
- [data.gov.tw API v2](https://data.gov.tw/api/v2/rest/dataset/metadata/list)

## Licence

MIT

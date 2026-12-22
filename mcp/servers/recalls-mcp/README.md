# Recalls MCP

US consumer product recalls from the [Consumer Product Safety Commission](https://www.cpsc.gov/Recalls) (CPSC): list recent recalls, search by keyword, and read full recall details. Keyless — no signup, no API key, no environment variables.

Data comes live from the CPSC public REST API at `saferproducts.gov/RestWebServices/Recall`.

## Install

```bash
npx -y @mrfentmen/recalls-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "recalls-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/recalls-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_recalls` | List CPSC recalls in a date range (default: last 30 days), newest first. Optional `start_date`, `end_date`, `limit`. |
| `search_recalls` | Keyword search (all words must appear) in title, description, products, hazards, injuries and remedies. Default: last 365 days. |
| `get_recall` | Full details for one recall number: description, products, hazards, injuries, remedies, companies, sold-at, contact, images and links. |

## Notes

- Dates are `YYYY-MM-DD`. The CPSC API returns every recall in the requested date range in one response, so this server limits a single query to 366 days. For older recalls, pass explicit `start_date` and `end_date` values.
- Keyword search runs locally on the recalls in the date range. Default range is the last 365 days; raise it up to 366 days per call or make several calls for older periods.
- `search_recalls` matches against the English recall text only.
- Recall images are returned as URLs (CPSC-hosted), not downloaded.
- Responses are cached in memory per session.

## Licence

MIT

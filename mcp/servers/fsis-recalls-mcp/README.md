# FSIS Recalls MCP

Meat, poultry and egg recall alerts from the [USDA Food Safety and Inspection Service](https://www.fsis.usda.gov/recalls) recall API. List recalls, search by text, and read full details. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/fsis-recalls-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "fsis-recalls-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/fsis-recalls-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_recalls` | List recalls newest first. Filter by year, state, classification or active status. |
| `search_recalls` | Search title, summary, reason, establishment, product items, states and recall number. |
| `get_recall` | Read one recall by recall number: status, classification, states, reason, summary, products and source link. |

## Notes

- FSIS publishes recall alerts and public health alerts for meat, poultry and egg products. FDA-regulated foods are not in this list; CPSC consumer product recalls are in a separate server.
- The full FSIS list is about 2,000 recalls. It is downloaded once per session and filtered in memory.
- State filters use the full state name as written in the recall (for example `Texas`).
- Output is capped at about 18,000 characters.

## Data source

- [FSIS recall API](https://www.fsis.usda.gov/fsis/api/recall/v/1)
- [FSIS recalls](https://www.fsis.usda.gov/recalls)

## Licence

MIT

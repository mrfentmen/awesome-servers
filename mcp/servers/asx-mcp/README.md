# ASX MCP

[ASX](https://www.asx.com.au/) (Australian Securities Exchange) listed companies directory: search companies by name or ASX code, browse by GICS industry group, and check industry group counts. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/asx-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "asx-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/asx-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_companies` | Listed ASX companies with ASX code and GICS industry group. Supports `limit`, `offset` and an `industry` filter. |
| `search_companies` | Case-insensitive search by company name or ASX code. Returns code, name and industry group. |
| `get_company` | One company by exact ASX code (case-insensitive): name, code, industry group and directory timestamp. |
| `list_industry_groups` | All GICS industry groups with company counts, sorted by count. |

## Limits

- Data comes from the public directory CSV `https://www.asx.com.au/asx/research/ASXListedCompanies.csv` (about 2,060 companies), refreshed by ASX daily.
- This server covers the company directory only. Prices, quotes and announcements are not in this CSV and are not exposed.
- The CSV carries an "as at" timestamp on its first line; tools show it in their headers.

## Data source

- [ASX listed companies CSV](https://www.asx.com.au/asx/research/ASXListedCompanies.csv)

## Licence

MIT

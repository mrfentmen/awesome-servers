# UN/LOCODE MCP

The United Nations Code for Trade and Transport Locations ([UN/LOCODE](https://unece.org/trade/uncefact/unlocode)), served from the public `datasets/un-locode` CSV mirror: look up a 5-character location code or search places by name and country. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/unlocode-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "unlocode-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/unlocode-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `lookup_code` | Look up one 5-character UN/LOCODE (for example `USNYC`, `DEHAM`): name, country, location, subdivision, status, function code, date, IATA and coordinates. |
| `search_places` | Search places by name (at least 2 characters) and/or two-letter country code. Returns code, name, subdivision, country and coordinates. |

## Notes

- Codes are `Country` (2 letters) + `Location` (3 characters), for example `USNYC` for New York.
- `Function code` is shown as published in the UN/LOCODE list (an 8-position code of transport functions); no decoding is applied.
- The CSV mirror is about 7.3 MB and is cached in memory for 10 minutes per server process, so the first call can take a few seconds.
- The mirror is a community-maintained copy of the official UNECE list; for legal use, check the official UNECE publication.

## Data source

- [datasets/un-locode code-list.csv](https://github.com/datasets/un-locode/blob/main/data/code-list.csv)
- [UNECE UN/LOCODE](https://unece.org/trade/uncefact/unlocode)

## Licence

MIT

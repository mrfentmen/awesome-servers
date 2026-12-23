# NIST Constants MCP

Fundamental physical constants from the [NIST CODATA](https://physics.nist.gov/cuu/Constants/) table: values, uncertainties and units. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/nist-constants-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "nist-constants-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/nist-constants-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `search_constants` | Find constants by words in the quantity name (all words must match). Returns value, unit and uncertainty. |
| `get_constant` | Value, uncertainty and unit for one constant. Exact name or unique substring; ambiguous names list candidates. |
| `list_constants` | List all constants in table order, paged with `limit` and `offset`. |

## Notes

- Values are kept exactly as NIST prints them, including space-separated digit groups (`7294.299 541 71`) and truncated digits such as `1.054 571 817... e-34`.
- `(exact)` uncertainties are shown as-is.
- Data comes live from `physics.nist.gov/cuu/Constants/Table/allascii.txt` (2022 CODATA adjustment, 355 constants) and is cached in memory per session.

## Data source

- [NIST CODATA constants](https://physics.nist.gov/cuu/Constants/)

## Licence

MIT

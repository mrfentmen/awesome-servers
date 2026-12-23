# PDG MCP

Particle physics data from the [Particle Data Group API](https://pdg.lbl.gov/api): particle summaries, best values, branching fractions and measurement listings. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/pdg-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "pdg-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/pdg-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `get_info` | Current PDG edition, data release date, citation and license. |
| `search_particles` | Search a built-in index of 36 common particles (`pi+-`, `K+-`, `p`, `n`, `mu`, `tau`, `W`, `Z`, `H`, …) and get PDG IDs. |
| `get_summary` | Summary for a PDG ID: value, error, unit, scale factor, type. Particle IDs list properties and branching fractions. |
| `get_listing` | Measurements behind a PDG ID: reference, year, technique, value, error, flags (used in average/fit), DOI and INSPIRE ID. |

## Notes

- PDG IDs look like `S126M` (Higgs mass), `S008` (charged pion), `S008.1` (π⁺ → μ⁺ν_μ). Pass an optional `edition` (e.g. `2024`) to read an older edition.
- `get_listing` default limit is 8 (max 50); branching-fraction listings may put measurements under related quantities and are shown with their heading and note.
- The PDG API allows fewer than 2 requests per second; each tool call makes one request and responses are cached in memory per session.
- Unknown IDs return the API's message (404 "No such PDG identifier", or a 500 "Server error" for some malformed IDs).

## Data source

- [PDG API documentation](https://pdg.lbl.gov/api)

## Licence

MIT

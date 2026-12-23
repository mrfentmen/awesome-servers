# IAEA PRIS MCP

Nuclear power reactor data from the [IAEA Power Reactor Information System](https://pris.iaea.org/) (PRIS), using its public JSON endpoints. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/iaea-pris-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "iaea-pris-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/iaea-pris-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_countries` | Countries with power reactors: two-letter PRIS code, name, long name and region. |
| `list_reactors` | Reactors in one country: unit name, id, status, type, net/gross capacity, key dates and site. Optional `status` filter and `limit`. |
| `reactor_details` | Full details for one reactor by country code and reactor id: type, model, site, operator, owner, capacities and construction/grid/commercial/shutdown dates. |

## Notes

- Country codes are the two-letter codes returned by `list_countries` (for example `US`, `FR`, `JP`).
- Data comes from `pris-stats.iaea.org`; the API does not document a single-reactor endpoint, so `reactor_details` selects the reactor from its country list.

## Data source

- [IAEA PRIS](https://pris.iaea.org/)
- [PRIS statistics JSON](https://pris-stats.iaea.org/country/countries/)

## Licence

MIT

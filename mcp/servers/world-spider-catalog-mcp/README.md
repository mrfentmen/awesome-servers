# world-spider-catalog-mcp

MCP server for the World Spider Catalog. Search spider species, read species details and list families. No API key.

## Tools

| Tool | What it does |
|---|---|
| `search_species` | Search spider species by words in the name, author, family or distribution. Filter with `family`; cap results with `limit`. |
| `get_species` | Full catalog record for one species by WSC id: name, author, year, family, distribution, LSID and page URL. |
| `list_families` | All spider families with the number of species entries in each. |

## Run

```bash
npx -y @mrfentmen/world-spider-catalog-mcp
```

```json
{
  "mcpServers": {
    "world-spider-catalog": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/world-spider-catalog-mcp"]
    }
  }
}
```

## Notes

- Data comes live from the World Spider Catalog daily species CSV export. The server finds the current export link on `wsc.nmbe.ch/dataresources` and caches the parsed rows in memory per session.
- Results are capped at 18,000 characters.
- The catalog's public JSON API needs a login. This server uses the public CSV export instead.
- Species ids are the `speciesId` values from the catalog, e.g. `6625` for *Actinopus caraiba*.

## Data source

- [World Spider Catalog](https://wsc.nmbe.ch/) (Natural History Museum Bern)

## Licence

MIT

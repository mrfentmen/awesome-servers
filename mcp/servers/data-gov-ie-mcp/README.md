# data.gov.ie MCP

[data.gov.ie](https://data.gov.ie/) — Ireland's open data portal — via its CKAN API: dataset search, dataset details, organizations, resources, datastore row queries and portal status. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/data-gov-ie-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "data-gov-ie-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/data-gov-ie-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `search_datasets` | Search datasets by keyword, organization, resource format and sort order. Returns name, title, organization, modified date, resource count, formats and tags. |
| `get_dataset` | One dataset: title, organization, license, frequency, dates, tags, notes and every resource (name, format, datastore flag, size, URL, resource id). |
| `list_organizations` | Organizations with slug, title and dataset count, sorted by dataset count. Optional filter. |
| `get_organization` | One organization: id, dataset count, creation date, email and description. |
| `search_resources` | Search resources by name; returns name, format, datastore availability, URL and resource UUID. |
| `datastore_query` | Query rows of a datastore-enabled resource by UUID: full-text filter, fields, sort, limit and offset. |
| `portal_status` | Portal title, description, URL, default locale, total dataset count and installed extensions. |

## Limits

- Resource names in `search_resources` are matched with CKAN `name:` queries unless the query already contains a field prefix (`field:value`).
- `datastore_query` only works for resources with `datastore: yes` (see `get_dataset` or `search_resources`); other resources return a CKAN error.
- `get_dataset` lists up to 30 resources per dataset and truncates notes to 400 characters.

## Data sources

- [data.gov.ie CKAN API](https://data.gov.ie/api/3/action/package_search?rows=1)
- [data.gov.ie](https://data.gov.ie/)

## Licence

MIT

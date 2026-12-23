# Zooniverse MCP

Citizen science project data from the [Zooniverse](https://www.zooniverse.org) Panoptes API: search projects, read project details, workflows and subject sets. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/zooniverse-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "zooniverse-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/zooniverse-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `search_projects` | Search projects by keyword. Returns id, name, slug, classifications, subjects, languages and description. Paged with `page` and `page_size`. |
| `get_project` | Project details by numeric id or slug: stats, languages, tags, dates, description, introduction and URL. |
| `list_workflows` | Workflows for a project: name, active status, first task, task keys, classification/subject counts, dates. |
| `list_subject_sets` | Subject sets for a project: name, subject count, creation date, metadata. |

## Notes

- `project_id` for `get_project` accepts a numeric id (`1879`) or a slug (`zooniverse/galaxy-zoo`); `list_workflows` and `list_subject_sets` need the numeric id.
- `page_size` is capped at 20, `page` at 100.
- Requests go to `www.zooniverse.org/api` with `Accept: application/vnd.api+json; version=1` and are cached in memory per session.

## Data source

- [Zooniverse API documentation](https://zooniverse.github.io/panoptes/)

## Licence

MIT

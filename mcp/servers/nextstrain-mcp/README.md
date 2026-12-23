# Nextstrain MCP

Pathogen genomic epidemiology from [Nextstrain](https://nextstrain.org): list datasets, read dataset metadata, and list or filter phylogenetic tree tips (samples). Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/nextstrain-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "nextstrain-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/nextstrain-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_datasets` | List dataset prefixes (319 as of Dec 2026), with an optional keyword filter like `flu`, `h3n2` or `ncov`. |
| `get_dataset` | Dataset metadata: title, update date, maintainers, provenance, description, tip count, date range and colorings. |
| `list_tips` | Tips (samples) sorted by date. Show or filter by a coloring (`country`, `clade`, …), filter by `year_from`/`year_to` (decimal years), page with `limit`/`offset`. |

## Notes

- Dataset prefixes look like `seasonal-flu/h3n2/ha/2y` or `ncov/open/global/2y`; a leading `nextstrain/` is ignored.
- Prefixes are checked against the live availability list before downloading.
- `num_date` values are decimal years; dates shown are converted to `YYYY-MM-DD` (approximate by up to a day).
- Whole genome datasets can be large (tens of MB); the server caches the last 2 downloaded datasets in memory.
- `color_by` must be a coloring key listed in `get_dataset`.

## Data source

- [Nextstrain Charon API](https://nextstrain.org/docs/services/charon-api)

## Licence

MIT

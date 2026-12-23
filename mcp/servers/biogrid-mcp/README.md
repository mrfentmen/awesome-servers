# BioGRID MCP

[BioGRID](https://thebiogrid.org/) curated protein–protein and genetic interactions through the official BioGRID REST API: search interactions by gene symbol, list supported organisms, read the database version. Needs a free BioGRID access key.

## Install

```bash
npx -y @mrfentmen/biogrid-mcp
```

```json
{
  "mcpServers": {
    "biogrid-mcp": {
      "command": "npx",
      "args": ["-y", "@mrfentmen/biogrid-mcp"],
      "env": { "BIOGRID_API_KEY": "your-32-char-access-key" }
    }
  }
}
```

## Environment

| Variable | Needed for | Where to get it |
|---|---|---|
| `BIOGRID_API_KEY` | All tools | [webservice.thebiogrid.org](https://webservice.thebiogrid.org/) — free access key (32 alphanumeric characters) |

## Tools

| Tool | What it does |
|---|---|
| `search_interactions` | Search interactions for one gene symbol or up to 10 pipe-separated symbols (`geneList`), filtered by NCBI taxonomy id (default 9606 human, or `All`); returns partner symbols, experimental system/type, organism, PubMed id, throughput. |
| `list_organisms` | List BioGRID's supported organisms (taxonomy id → name), optionally filtered by name or id. |
| `api_version` | Return the BioGRID database version served by the REST API. |

## What was verified

- Official docs and example scripts confirm the endpoints, parameter names (`accesskey`, `geneList`, `searchNames`, `includeInteractors`, `taxId`, `max`, `format=json`) and JSON shapes: `/interactions/` is an object keyed by BioGRID interaction id, `/organisms/` maps taxonomy id → organism name, `/interactions/<id>` returns a single-entry object.
- Live requests without a key are rejected (`Your Access Key is Not Validly Formatted...`). The live key path was **not** run here — no `BIOGRID_API_KEY` was available. Unit tests stub the HTTP responses with the documented shapes.

## Data source

- [BioGRID REST Service wiki](https://wiki.thebiogrid.org/doku.php/biogridrest)
- [BioGRID REST examples](https://github.com/BioGRID/BIOGRID-REST-EXAMPLES)

## Licence

MIT

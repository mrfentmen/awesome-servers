# Metabolomics Workbench MCP

Search and read data from the [Metabolomics Workbench](https://www.metabolomicsworkbench.org) REST API: studies, analysis methods, measured metabolites, RefMet standardization and compound lookup. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/metabolomics-workbench-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "metabolomics-workbench-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/metabolomics-workbench-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `search_studies` | Search studies by keyword in the study title. Returns study IDs with species, analysis type, sample count and release date. |
| `get_study` | Study summary: title, species, institute, analysis type, samples, dates, license, URL. |
| `get_study_analysis` | Analysis records: instruments, chromatography, MS type, ion mode, units. |
| `get_study_metabolites` | Metabolites listed for a study with standardized RefMet name and ID. |
| `lookup_metabolite` | Match a name against RefMet: formula, exact mass, taxonomy classes, RefMet ID. |
| `lookup_compound` | Look up a compound by `formula`, `regno`, `inchi_key`, `lm_id`, `pubchem_cid`, `hmdb_id`, `kegg_id`, `smiles` or `abbrev`. |

## Notes

- Study IDs look like `ST000001`.
- `search_studies` matches study titles only (the API's `study_title` endpoint).
- Compound lookups by `formula` can return many rows; use `limit` to cap them (default 20).
- Responses come live from `metabolomicsworkbench.org/rest` and are cached in memory per session.

## Data source

- [Metabolomics Workbench REST API](https://www.metabolomicsworkbench.org/tools/mw_rest.php)

## Licence

MIT

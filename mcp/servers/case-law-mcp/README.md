# Case Law MCP

US case law from the [Caselaw Access Project](https://case.law) static files: browse 401 reporters, list volumes, list cases in a volume, and read full court opinions. Keyless — no signup, no API key, no environment variables.

Data comes live from `static.case.law` (Harvard Law School's Caselaw Access Project bulk files).

## Install

```bash
npx -y @mrfentmen/case-law-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "case-law-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/case-law-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_reporters` | List reporters (slug, short name, full name, years, jurisdictions). Filter by name or jurisdiction. |
| `list_volumes` | List the volumes of one reporter by slug (e.g. `us` = U.S. Reports, volumes 1–572). |
| `list_cases` | List cases in a reporter volume: file name, case name, decision date, first page, citation, court. |
| `get_case` | Read one case by file name, first page or name: citations, court, decision date and full opinion text. |

## Notes

- Reporter slugs are in `list_reporters`; `us` is U.S. Reports, `f2d` is Federal Reporter 2d, and so on.
- The Caselaw Access Project covers published US court decisions through 2018–2020 (the exact end year differs by reporter; `list_reporters` shows the range for each one).
- Case text and metadata are cached in memory per session.
- Long opinions are capped at about 18,000 characters with a truncation note; the source JSON link is included.
- Case documents come from Harvard's Caselaw Access Project; check its site for the current usage terms.

## Data source

- [Caselaw Access Project — static files](https://static.case.law/)
- [ReportersMetadata.json](https://static.case.law/ReportersMetadata.json)

## Licence

MIT

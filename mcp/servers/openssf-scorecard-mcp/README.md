# OpenSSF Scorecard MCP

Security checks for GitHub repositories from the [OpenSSF Scorecard](https://scorecard.dev) public results API. Read overall scores, every check with reasons, one check in detail, or compare repos. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/openssf-scorecard-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "openssf-scorecard-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/openssf-scorecard-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `get_scorecard` | Overall score (0–10), grading date, commit and every check with its score and reason. |
| `get_check` | One check (e.g. `Code-Review`, `Branch-Protection`, `Maintained`): score, reason, details and docs link. |
| `compare_repos` | Compare 2–5 repositories, sorted by overall score, with their weakest checks. |

## Notes

- Repositories are written as `owner/name` or `github.com/owner/name`; full GitHub URLs also work.
- A check score of `-1` means the check could not be evaluated (for example, not enough data). The tool shows the raw score.
- Results are cached in memory per session; output is capped at about 18,000 characters.
- API results are public OpenSSF data. Some repositories have no scorecard result and return HTTP 404.

## Data source

- [OpenSSF Scorecard API](https://api.securityscorecards.dev/)
- [OpenSSF Scorecard project](https://github.com/ossf/scorecard)

## Licence

MIT

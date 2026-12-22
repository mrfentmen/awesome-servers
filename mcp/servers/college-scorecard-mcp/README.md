# College Scorecard MCP

US college data from the [Department of Education College Scorecard](https://collegescorecard.ed.gov/): search schools, get details for one school, and compare up to five schools. Keyless — works with the public data.gov demo key out of the box.

## Install

```bash
npx -y @mrfentmen/college-scorecard-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "college-scorecard-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/college-scorecard-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `search_schools` | Search by name, state and/or ownership (public, private nonprofit, private for-profit). Shows id, location, size, admission rate. |
| `get_school` | Details for one school by id: location, ownership, size, admission rate, tuition, median earnings 10 years after entry, completion rate. |
| `compare_schools` | Compare 2–5 schools side by side. |

## Optional API key

The server uses `DEMO_KEY` (data.gov's shared public demo key) by default. That key is heavily rate-limited. For steady use, get a free key at [api.data.gov/signup](https://api.data.gov/signup/) and set:

```bash
SCORECARD_API_KEY=your_key_here
```

The key is read from the environment and never logged.

## Notes

- Data is the latest College Scorecard release; missing values show as `n/a`.
- Earnings are median earnings 10 years after entry, for students who received federal financial aid.
- Responses are cached in memory for the session.

## Licence

MIT

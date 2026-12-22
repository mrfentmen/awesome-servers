# Rosary MCP

Catholic rosary: daily mysteries, the twenty mysteries with scripture references, the prayers, and a step-by-step guide. Keyless and offline — no signup, no API key, no environment variables.

All content is fixed public-domain prayer text, the usual weekday-to-mysteries pattern, and scripture references. The server makes no network calls.

## Install

```bash
npx -y @mrfentmen/rosary-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "rosary-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/rosary-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `daily_mysteries` | Mysteries for a date (default today) by the usual weekday pattern. |
| `get_mysteries` | The five mysteries of one set with scripture references and a short meditation. |
| `get_prayer` | Full text of a rosary prayer (Sign of the Cross, Creed, Our Father, Hail Mary, Glory Be, Fatima Prayer, Hail Holy Queen). |
| `rosary_guide` | Step-by-step full rosary: opening, five decades with prayers, closing. |
| `list_prayers` | List the prayers, the four mystery sets and their usual days. |

## Weekday pattern

| Day | Mysteries |
|---|---|
| Sunday | Glorious |
| Monday | Joyful |
| Tuesday | Sorrowful |
| Wednesday | Glorious |
| Thursday | Luminous |
| Friday | Sorrowful |
| Saturday | Joyful |

## Notes

- The weekday pattern is the common custom; any set can be chosen explicitly with `get_mysteries` or `rosary_guide`.
- Meditations are short summaries written for this server; they are not an official Church text.
- Scripture references use the New Testament book names with chapter and verse.

## Licence

MIT

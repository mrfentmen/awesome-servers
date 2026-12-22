# Saints MCP

Catholic saints: saint of the day, saints by feast day, full biographies and a name search. Keyless — no signup, no API key, no environment variables.

Data comes from [Catholic Online](https://www.catholic.org/saints/) (saint of the day, saint pages, feast-day calendar) and the public [Vatican News saints index feed](https://www.vaticannews.va/en/saints.rss.xml) (name search).

## Install

```bash
npx -y @mrfentmen/saints-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "saints-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/saints-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `saint_of_the_day` | Saint of the Day for a date (default today): name, full biography and other saints of the day. |
| `saints_on` | All saints remembered on one calendar day, with ids for `get_saint`. |
| `get_saint` | Full biography of one saint by saint id. |
| `search_saints` | Search the Vatican News saints index by name or keyword (feast day, summary, link). |
| `feast_days` | Feast-day calendar for a month: which saints are remembered on each day. |

## Notes

- Dates on the Catholic Online "saint of the day" page depend on the site's current year; the server uses the month and day.
- Pages are fetched live and cached in memory for the session.
- `get_saint` ids come from `saints_on` or `feast_days` (they are Catholic Online page ids).

## Data sources

- [Catholic Online — Saints & Angels](https://www.catholic.org/saints/)
- [Vatican News — Saints RSS feed](https://www.vaticannews.va/en/saints.rss.xml)

## Licence

MIT

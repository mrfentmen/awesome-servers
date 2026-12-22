# Orthodox MCP

Eastern Orthodox calendar, daily scripture readings and the lives of the saints — day by day, for the Gregorian, Julian and Greek calendars. Keyless — no signup, no API key, no environment variables.

Data comes live from the public [Orthodox Calendar and Readings API](https://orthocal.info/api/) (orthocal.info).

## Install

```bash
npx -y @mrfentmen/orthodox-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "orthodox-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/orthodox-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `get_day` | Calendar summary for one day: feast level, fast rules, saints and the list of readings. |
| `get_readings` | Full Epistle and Gospel readings for one day, verse by verse. |
| `get_saints` | Saints commemorated on a day, with their lives (synaxarion stories) where available. |
| `get_month` | Month overview: each day's title, feast level, fast rule and saints. |

## Calendars

Pass `calendar` to any tool:

| Value | Meaning |
|---|---|
| `gregorian` | Gregorian / Revised Julian (default) |
| `julian` | Julian (Old Calendar) |
| `greek-gregorian` | Greek usage with the Gregorian civil calendar |
| `greek-julian` | Greek usage with the Julian civil calendar |

## Notes

- Omit `date` to get the current day from orthocal.info. Dates use `YYYY-MM-DD` and are accepted from 1900-01-01 to 2100-12-31.
- Replies are fetched live and cached in memory for the session.
- Long replies (saint lives or a month's list) are capped at about 18,000 characters with a truncation note.
- `get_month` needs a `year` (1900–2100) and a `month` (1–12).

## Data source

- [Orthocal API documentation](https://orthocal.info/api/)
- [orthocal-client on GitHub](https://github.com/brianglass/orthocal-client)

## Licence

MIT

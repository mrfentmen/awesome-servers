# Mass Readings MCP

Catholic Mass readings and the liturgical calendar for any date. Keyless — no signup, no API key, no environment variables.

Data comes from [The Daily Missal](https://thedailymissal.com/developers) open JSON API (free, caching requested, 600 requests per ten minutes per address).

## Install

```bash
npx -y @mrfentmen/mass-readings-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "mass-readings-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/mass-readings-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `mass_readings` | Mass readings for a date: celebration, season, cycles, citations and full scripture text (optional). |
| `liturgical_day` | Celebration, rank, colours, holy day of obligation, optional memorials, season and 1962 Missal summary. |
| `traditional_mass` | 1962 Missal (Traditional Latin Mass) celebration and propers, in English with optional Latin. |
| `holy_days` | Solemnities, feasts and holy days of obligation for a calendar and year. |
| `list_calendars` | Calendars offered: general, us, england, wales, scotland, ireland, australia, philippines. |

## Notes

- Dates are `YYYY-MM-DD`, from 1900 to 2100. With no date, the server uses today (local time).
- Scripture text is the World English Bible (Catholic Edition); citations follow the US Lectionary numbering.
- `/api/v1/ical/<calendar>-feasts.ics` covers last year, this year and next year.
- Responses are cached in memory for the session (a day's data never changes).
- `traditional_mass` uses The Daily Missal's 1962 Missal data (general calendar).

## Data source

[The Daily Missal open data API](https://thedailymissal.com/developers) — data from romcal, Missale Meum and Divinum Officium.

## Licence

MIT

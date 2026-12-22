# Lectionary MCP

Lectionary readings for Christian churches: Revised Common Lectionary, Episcopal Church, Roman Catholic and the Book of Common Prayer Daily Office. Keyless — no signup, no API key, no environment variables.

Data comes from the public [Lectio API](https://lectio-api.org) (open source, MIT).

## Install

```bash
npx -y @mrfentmen/lectionary-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "lectionary-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/lectionary-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `today_readings` | Today's readings for a tradition, plus the Book of Common Prayer Daily Office readings. |
| `readings_for_date` | Readings for one date: season, year, day name, colour and citations. |
| `daily_office` | BCP Daily Office readings (Morning and Evening Prayer) for a date. |
| `list_traditions` | Supported traditions with ids, names and descriptions. |
| `church_calendar` | Current RCL season and upcoming special days, or all seasons for a year. |
| `search_readings` | Search readings by keyword across one or all traditions. |

## Notes

- Traditions: `rcl` (Revised Common Lectionary), `episcopal`, `rc` (Roman Catholic), `bcp` (Book of Common Prayer Daily Office).
- Readings come with citations; the API returns scripture text as an empty string for many readings, so the server shows citations only.
- Responses for a given URL are cached in memory for the session.

## Data source

[Lectio API](https://lectio-api.org) — open-source lectionary API (asachs01/lectio-api).

## Licence

MIT

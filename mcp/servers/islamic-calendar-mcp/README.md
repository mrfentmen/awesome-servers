# Islamic Calendar MCP

Islamic Hijri calendar: date conversion, major Islamic holidays, month view, Qibla direction and the 99 Names of Allah. Keyless — no signup, no API key, no environment variables.

Data comes from the public [AlAdhan API](https://aladhan.com/prayer-times-api).

## Install

```bash
npx -y @mrfentmen/islamic-calendar-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "islamic-calendar-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/islamic-calendar-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `gregorian_to_hijri` | Convert a Gregorian date (YYYY-MM-DD) to the Hijri date, with weekday and holidays. |
| `hijri_to_gregorian` | Convert a Hijri date (day, month, year) to the Gregorian date, with weekday and holidays. |
| `islamic_holidays` | Major Islamic holidays for a Hijri year with Gregorian dates. |
| `hijri_month` | Every day of one Hijri month with its Gregorian date, weekday and holidays. |
| `qibla` | Qibla bearing in degrees from true north for a latitude and longitude. |
| `asma_al_husna` | The 99 Names of Allah (all, or one by number 1-99). |

## Notes

- Prayer times for a city are in the separate `@mrfentmen/aladhan-mcp` server.
- Dates follow AlAdhan's calculated Hijri calendar (method shown in conversion output); local moon sighting can shift a holiday by a day.
- Responses are cached in memory for the session.

## Data source

[AlAdhan API](https://aladhan.com/prayer-times-api) — keyless, free.

## Licence

MIT

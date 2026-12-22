# Gurpurab MCP

Nanakshahi calendar dates, Sikh Gurpurabs and historical days, resolved to Gregorian dates. Keyless — no signup, no API key, no environment variables.

Data comes from the public Gurpurab API (`https://api.gurpurab.com`), the same API that powers Gurpurab.com.

## Install

```bash
npx -y @mrfentmen/gurpurab-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "gurpurab-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/gurpurab-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `today` | Today's Gregorian and Nanakshahi date, holidays today, and the next Gurpurab. |
| `lookup_date` | Gregorian date (or today/tomorrow/yesterday) to Nanakshahi date plus holidays. |
| `nanakshahi_to_gregorian` | Nanakshahi year, month and day to the Gregorian date plus holidays. |
| `holidays` | Holidays for a Nanakshahi year, with filters for type, Gurpurab, historical, Guru and keyword. |
| `upcoming_holidays` | Upcoming holidays from a date, with optional Guru filter. |
| `calendar_meta` | Calendar coverage: the last Gregorian date the API has loaded. |

## Notes

- Nanakshahi months are 1 (Chet) to 12 (Esfand).
- `guru` is 1 to 10 for Guru Nanak Dev Ji to Guru Gobind Singh Ji, and 11 for Sri Guru Granth Sahib Ji.
- Holiday `type` values: `historical`, `sangrand`, `puranmashi`, `massia`, `gurpurab_prakash`, `gurpurab_gurgaddi`, `gurpurab_joti_jot`, `gurpurab_lunar`.
- Invalid dates and out-of-range Nanakshahi dates return the API's own error message.

## Data source

[Gurpurab API](https://api.gurpurab.com/docs) — public, no API key.

## Licence

MIT

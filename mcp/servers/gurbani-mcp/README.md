# Gurbani MCP

Sikh scripture: read Angs (pages) of Guru Granth Sahib Ji and other Sikh sources, full shabads, single lines, and the daily Hukamnama from Darbar Sahib, Amritsar. Keyless — no signup, no API key, no environment variables.

Data comes from the public [GurbaniNow API](https://api.gurbaninow.com) (api.gurbaninow.com).

## Install

```bash
npx -y @mrfentmen/gurbani-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "gurbani-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/gurbani-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `get_ang` | Read an Ang (page) with Gurmukhi, transliteration and English for each line. Guru Granth Sahib Ji has Angs 1–1430. |
| `get_shabad` | Read one full shabad by shabad id (Ang, Guru, Raag, lines). |
| `get_line` | Read one line by line id. |
| `daily_hukamnama` | Today's Hukamnama from Darbar Sahib, or the archive for a date since 2002-01-01. |

## Sources

Pass `source` to `get_ang`:

| Code | Source |
|---|---|
| `G` | Sri Guru Granth Sahib Ji (default, Angs 1–1430) |
| `D` | Sri Dasam Granth |
| `B` | Bhai Gurdas Ji Vaaran |
| `N` | Bhai Nand Lal Ji Guzals |
| `A` | Amrit Keertan |
| `U` | Uggardanti |

## Notes

- The GurbaniNow search endpoint returned no results (or an English-search error) during testing, so no search tool is included. Use Ang numbers and shabad ids instead.
- Hukamnama archives start on 2002-01-01. The Hukamnama updates daily at about 9:00 PM Eastern Time.
- Replies are fetched live and cached in memory for the session. Long Angs are capped at about 20,000 characters.

## Licence

MIT

# Gurbani MCP

Sikh scripture: read Angs (pages) of Guru Granth Sahib Ji and other Sikh sources, full shabads, single lines, search Gurbani, and the daily Hukamnama from Darbar Sahib, Amritsar. Keyless — no signup, no API key, no environment variables.

Text data comes from the public [GurbaniNow API](https://api.gurbaninow.com) (api.gurbaninow.com). Search comes from the public [BaniDB API](https://api.banidb.com) (api.banidb.com).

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
| `search_gurbani` | Search Gurbani lines by English word, romanized word, Gurmukhi word, first letter or Ang; returns Gurmukhi, transliteration, English and Ang/shabad info. |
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

## Search types

Pass `search_type` to `search_gurbani` (default `english`):

| Value | Matches |
|---|---|
| `english` | A word in the English translation |
| `transliteration` | A romanized Gurmukhi word (e.g. `har`) |
| `gurmukhi` | A full Gurmukhi word (e.g. `ਸਤਿਗੁਰ`) |
| `romanized_first_letter` | Romanized first letter, anywhere in a word |
| `first_letter` | Gurmukhi first letter, anywhere in a word |
| `first_letter_start` | Gurmukhi first letter at the start of a word |
| `ang` | An Ang (page) number |

`source` accepts the same codes as `get_ang` (default `G`), and `page` (1–1000) and `limit` (1–20, default 10) page through results. BaniDB returns up to 20 lines per page; `limit` trims the list shown.

## Notes

- Hukamnama archives start on 2002-01-01. The Hukamnama updates daily at about 9:00 PM Eastern Time.
- Replies are fetched live and cached in memory for the session. Long Angs are capped at about 20,000 characters; search results are capped with a truncation note.

## Licence

MIT

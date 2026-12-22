# Shinto MCP

Shinto: read and search the Kojiki and Shinto Oracles, and find Shinto shrines with OpenStreetMap. Keyless — no signup, no API key, no environment variables.

Texts come from the public [urantia.dev](https://api.urantia.dev) scriptures API (Kojiki translated by Basil Hall Chamberlain, 1882; Shinto Oracles translated by W. G. Aston, 1905). Shrine locations come from OpenStreetMap (Overpass API and Nominatim geocoding; data © OpenStreetMap contributors, ODbL).

## Install

```bash
npx -y @mrfentmen/shinto-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "shinto-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/shinto-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_texts` | List the Kojiki and Shinto Oracles with translators and notes. |
| `get_text` | Read a Shinto text: Kojiki section 1–180, or all fifteen Shinto Oracles. |
| `search_text` | Find a word or phrase in the Kojiki, Shinto Oracles, or both. |
| `find_shrines` | Shinto shrines near a latitude/longitude, sorted by distance (OSM). |
| `search_shrines` | Shinto shrines near a named place (geocoded, then OSM). |

## Notes

- OpenStreetMap coverage and naming vary by area; many small shrines are unnamed or missing.
- Shrine replies are capped at 50 results; the search radius is 50–10,000 metres.
- Text replies are fetched live and cached in memory for the session; long texts are capped at about 18,000 characters.
- Overpass requests try three public mirrors in order.

## Data sources

- [urantia.dev scriptures API](https://api.urantia.dev/scriptures)
- [OpenStreetMap](https://www.openstreetmap.org) (Overpass API + Nominatim)

## Licence

MIT

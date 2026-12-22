# Worship Places MCP

Find places of worship — churches, mosques, synagogues, temples, gurdwaras and more — near a point or a place name, using OpenStreetMap. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/worship-places-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "worship-places-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/worship-places-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `nearby_worship_places` | Places of worship within a radius of a latitude/longitude, nearest first. |
| `search_worship_places` | Geocode a place name (e.g. "Brooklyn, NY") then list worship places around it. |
| `geocode_place` | Turn a place name into coordinates (OpenStreetMap Nominatim). |
| `worship_stats` | Count places of worship by religion and denomination inside a radius. |
| `get_worship_place` | Full OpenStreetMap tags for one feature (address, phone, website, opening hours...). |
| `list_religion_tags` | Common OpenStreetMap `religion` and `denomination` tag values to use as filters. |

## Notes

- Filters match OpenStreetMap tags exactly and are lowercase: `religion=muslim`, `denomination=sunni`, `religion=christian` + `denomination=roman_catholic`.
- `nearby_worship_places` searches up to 10 km; `worship_stats` up to 20 km. Overpass queries are capped to keep the public mirrors healthy.
- Overpass requests try three public mirrors in order: overpass.openstreetmap.fr, maps.mail.ru, overpass-api.de.
- Data come from OpenStreetMap contributors (ODbL). Some places are untagged or missing.
- A polite User-Agent is sent to Nominatim and Overpass.

## Data source

- [OpenStreetMap Overpass API](https://wiki.openstreetmap.org/wiki/Overpass_API) — `amenity=place_of_worship` features.
- [OpenStreetMap Nominatim](https://nominatim.org/) — place-name geocoding.

## Licence

MIT

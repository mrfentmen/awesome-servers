# Earth Search MCP

Search satellite imagery and scene metadata from the [Element 84 Earth Search](https://earth-search.aws.element84.com/v1) STAC API: Sentinel-2, Sentinel-1, Landsat, NAIP and Copernicus DEM collections. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/earth-search-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "earth-search-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/earth-search-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_collections` | List Earth Search collections (Sentinel-2 L2A/L1C, Sentinel-1 GRD, Landsat C2 L2, NAIP, DEMs). |
| `search_scenes` | Search scenes in a longitude/latitude box. Filter by collection, dates and maximum cloud cover. |
| `get_scene` | Read one scene: datetime, platform, cloud cover, bbox, source link and asset links. |

## Notes

- Collection ids come from `list_collections`; common ones are `sentinel-2-l2a` and `landsat-c2-l2`.
- Assets point to open AWS S3 URLs (Cloud-Optimized GeoTIFF and preview images). The tool returns the links; it does not download the files.
- Search results and scene metadata are cached in memory per session.
- Output is capped at about 18,000 characters.

## Data source

- [Element 84 Earth Search STAC API](https://earth-search.aws.element84.com/v1)
- [STAC specification](https://stacspec.org/)

## Licence

MIT

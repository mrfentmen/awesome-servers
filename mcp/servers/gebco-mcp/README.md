# GEBCO MCP

[GEBCO](https://www.gebco.net/) (General Bathymetric Chart of the Oceans) bathymetry via the official GEBCO Web Map Service and the download portal metadata: WMS layers, downloadable grids, download formats and ready-to-fetch map image URLs. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/gebco-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "gebco-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/gebco-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `list_layers` | Layers published by the GEBCO WMS (`GEBCO_Grid`, `GEBCO_LATEST`, `GEBCO_LATEST_2`, `GEBCO_LATEST_3`, TID grids, …) with titles and queryable flag. |
| `list_grids` | Grids on the GEBCO download portal (GEBCO 2019–2026, global and polar, multi-resolution) with grid id, WMS layer, bounds and description. |
| `list_formats` | Download formats offered by the GEBCO download portal (NetCDF, GeoTIFF, ASCII, colour map / hillshade images, …). |
| `map_url` | Build a WMS `GetMap` PNG URL (EPSG:4326) for a bounding box and layer name from `list_layers`. |

## Limits

- The GEBCO WMS advertises queryable layers, but `GetFeatureInfo` returns "Search returned no results." for every tested point, bounding box and format (`text/plain`, `text/html`, GML). This server therefore does **not** offer a numeric elevation lookup; `map_url` returns a map image URL and the grid list points to the download portal.
- The download portal's queue API (`POST /api/queue`) returned HTTP 500 during probing, so subset ordering is not included.
- WMS layer names are case-sensitive.

## Data sources

- [GEBCO WMS](https://wms.gebco.net/mapserv?service=WMS&version=1.3.0&request=GetCapabilities)
- [GEBCO download portal](https://download.gebco.net/)
- [GEBCO](https://www.gebco.net/)

## Licence

MIT

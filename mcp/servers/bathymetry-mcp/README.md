# Bathymetry MCP

Ocean depth and land elevation from the [EMODnet Bathymetry](https://emodnet.ec.europa.eu/en/bathymetry) mean-depth service: single points, batches and transects. Keyless — no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/bathymetry-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "bathymetry-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/bathymetry-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `depth_at` | Mean depth or elevation in metres at one latitude/longitude point. |
| `depth_at_many` | Same, for 1 to 12 points in one call. |
| `depth_transect` | Sample 2 to 20 evenly spaced points along a straight great-circle line from start to end, with the total distance in km. |

## Notes

- Values come from the EMODnet Bathymetry WMS layer `emodnet:mean` (a 1/16 arc-minute mean-depth grid). Negative values are below sea level; positive values are land elevation.
- Coverage is the European seas and nearby waters (North-East Atlantic, North Sea, Baltic, Mediterranean, Black Sea, Arctic waters near Europe). Points outside the grid return "no data".
- Each point is one WMS `GetFeatureInfo` request; points are cached in memory per session.
- For global ocean profiles (Argo floats, etc.) use a separate ERDDAP server; this server only covers the EMODnet grid.

## Licence

MIT

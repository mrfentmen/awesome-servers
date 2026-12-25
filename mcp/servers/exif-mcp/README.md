# exif-mcp

Image metadata reader — reads EXIF, GPS, XMP and IPTC metadata and JPEG segment structure from local image files. Works offline: no network, no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/exif-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "exif-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/exif-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `read_exif` | read IFD0, Exif and GPS EXIF tags from JPEG, TIFF, PNG or WebP |
| `gps_position` | read GPS latitude, longitude, altitude, date and time |
| `camera_summary` | compact camera, lens, exposure and image-size summary |
| `read_xmp` | read XMP fields from JPEG, PNG or WebP |
| `read_iptc` | read IPTC datasets from a JPEG APP13 Photoshop block |
| `list_segments` | list JPEG markers and segments with sizes and SOF dimensions |
| `dump_exif_tags` | dump every EXIF tag with section, id, name, type and value |
| `exif_json` | return EXIF sections as JSON |
| `exif_dates` | list EXIF dates with ISO 8601 forms |
| `image_info` | report image format, bytes and pixel dimensions |
| `orientation_info` | explain EXIF orientation values 1-8 |
| `gps_dms` | read GPS coordinates as degrees, minutes and seconds |
| `list_xmp_fields` | list all XMP fields including non-standard ones |
| `read_xmp_raw` | return the raw XMP packet |
| `list_iptc_datasets` | list raw IPTC datasets with names |
| `list_png_chunks` | list PNG chunks with sizes and IHDR details |
| `list_webp_chunks` | list WebP chunks and canvas size |
| `read_jpeg_comment` | read JPEG COM comment segments |
| `icc_profile_summary` | summarize a JPEG ICC color profile |
| `metadata_inventory` | summarize which metadata blocks an image has |

## Limits

Read-only: it never changes image files. Takes a local file path. XMP and IPTC are read from JPEG/PNG/WebP packets only; MakerNotes (vendor-private EXIF) are shown only as unknown numbered tags. Drag-and-drop upload is not supported.

## Licence

MIT

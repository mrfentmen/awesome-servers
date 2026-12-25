# nmea-mcp

NMEA 0183 sentence toolkit — parses GPS and GNSS sentences, verifies and builds checksums, converts coordinates and summarizes logs. Works offline: no network, no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/nmea-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "nmea-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/nmea-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `parse_sentence` | parse one sentence with checksum check: GGA, RMC, VTG, GLL, GSA, GSV, ZDA, or raw fields |
| `parse_log` | summarize a multi-line NMEA log: valid and invalid counts, sentence types, first and last position |
| `compute_checksum` | compute the XOR checksum for a sentence and show the sentence with its *CS suffix |
| `nmea_to_decimal` | convert ddmm.mmmm + hemisphere to decimal degrees |
| `decimal_to_nmea` | convert decimal degrees to ddmm.mmmm + hemisphere |
| `build_sentence` | build a sentence from talker, type and fields with a valid checksum |
| `sentence_fields` | split any sentence into talker, type, checksum status and numbered fields |
| `decode_wind` | decode MWV and MWD wind sentences with speed conversions |
| `decode_depth` | decode DBT and DPT depth sentences |
| `decode_heading` | decode HDG, HDM and HDT heading sentences |
| `decode_water_temperature` | decode MTW water temperature with Celsius/Fahrenheit conversion |
| `nmea_time_to_iso` | convert NMEA time and date fields to an ISO 8601 UTC timestamp |
| `convert_coordinates` | convert a batch of NMEA coordinate strings to decimal degrees |
| `format_dms` | convert decimal degrees to degrees, minutes, seconds text |
| `dms_to_decimal` | convert degrees, minutes, seconds and hemisphere to decimal degrees |
| `distance_bearing` | compute great-circle distance and initial bearing between two points |
| `route_summary` | compute leg distances, bearings and total distance for waypoints |
| `build_gga` | build a GGA position sentence from time and decimal coordinates |
| `build_rmc` | build an RMC sentence from time, date and decimal coordinates |
| `compass_point` | convert a bearing to a 16-point compass name and sector |

## Limits

Text parsing only — this server does not read serial ports or GPS receivers. It handles standard NMEA 0183 talker sentences (GP, GN, GL, GA, etc.); proprietary sentences and AIS/VDM payloads are not decoded. Bad checksums are reported, not rejected.

## Licence

MIT

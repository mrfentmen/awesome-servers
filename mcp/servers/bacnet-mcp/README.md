# bacnet-mcp

BACnet/IP packet toolkit — parses BACnet/IP frames, encodes and decodes object identifiers and application values, and builds Who-Is requests. No network connection is opened. Works offline: no network, no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/bacnet-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "bacnet-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/bacnet-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `parse_packet` | parse a BACnet/IP frame: BVLC function, NPDU routing fields, APDU type, invoke id and service name |
| `decode_object_id` | turn a 32-bit object identifier into object type name and instance |
| `encode_object_id` | turn an object type name or number and instance into a 32-bit identifier |
| `decode_value` | decode BACnet application-tagged values from hex |
| `encode_value` | encode null, boolean, unsigned, signed, real, double, string, enumerated or object-id values to hex |
| `build_who_is` | build a global or ranged Who-Is frame |
| `build_i_am` | build an I-Am unconfirmed request frame for a device instance |
| `build_read_property` | build a ReadProperty request frame with optional array index |
| `build_read_property_multiple` | build a ReadPropertyMultiple request for a list of properties |
| `build_write_property` | build a WriteProperty request with an application value and optional priority |
| `build_subscribe_cov` | build a SubscribeCOV request, or the unsubscribe form with lifetime 0 |
| `encode_bacnet_time` | encode a BACnet time application value |
| `decode_bacnet_time` | decode a tagged BACnet time value |
| `encode_bacnet_date` | encode a BACnet date application value |
| `decode_bacnet_date` | decode a tagged BACnet date value |
| `encode_bit_string` | encode a 0/1 bit string as a BACnet bit string |
| `decode_apdu` | decode a raw APDU: type, flags, invoke id and service |
| `decode_npdu` | decode a raw NPDU: version, control flags, routing and hop count |
| `property_id_lookup` | look up a property identifier by name or number |
| `object_type_lookup` | look up an object type by name or number |

## Limits

Frames only — this server does not send UDP packets or discover devices. It decodes BACnet/IP (Annex J) BVLC, NPDU and the common APDU headers; service-specific request and response bodies are shown as raw hex. Encoders cover application tags, not context-tagged service structures.

## Licence

MIT

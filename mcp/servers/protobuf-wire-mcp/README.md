# protobuf-wire-mcp

Protobuf wire-format toolkit — decodes schema-less Protobuf bytes into a field tree, encodes single fields, and works with varints and zigzag integers. Works offline: no network, no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/protobuf-wire-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "protobuf-wire-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/protobuf-wire-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `decode_wire` | decode Protobuf wire bytes from hex into fields, nested messages, strings, groups and bytes |
| `encode_field` | encode one field with a field number, wire type and value |
| `encode_varint` | encode an unsigned 64-bit integer as a varint |
| `decode_varint` | decode a varint and show its value, bytes used and signed int64 view |
| `zigzag_encode` | encode a signed integer with zigzag encoding |
| `zigzag_decode` | decode a zigzag value back to a signed integer |
| `wire_type_info` | look up protobuf wire types and the field types they carry |
| `encode_packed` | encode a packed repeated scalar field |
| `decode_packed` | decode a packed repeated field payload |
| `encode_message` | encode a whole message from JSON field objects |
| `encode_delimited` | prefix a message with its varint length |
| `decode_delimited` | split length-delimited messages |
| `frame_grpc` | wrap a message in a gRPC frame |
| `parse_grpc_frames` | parse gRPC length-prefixed frames |
| `hex_to_base64` | convert hex to base64 |
| `base64_to_hex` | convert base64 to hex |
| `encode_ieee754` | encode single or double IEEE 754 floats |
| `decode_ieee754` | decode single or double IEEE 754 floats |
| `decode_varint_list` | decode concatenated varints with offsets |
| `encode_group` | encode a proto2 group with matching start and end keys |

## Limits

Schema-less. Length-delimited payloads are shown as text when printable, otherwise as a nested message when they parse cleanly, otherwise as hex. Encoders build single fields only, not whole messages. Group wire types 3 and 4 are decoded for legacy data but cannot be encoded. Avro is not included.

## Licence

MIT

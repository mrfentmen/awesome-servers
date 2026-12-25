# cbor-mcp

CBOR and MessagePack toolkit — decodes and encodes CBOR and MessagePack bytes, and converts values between the two formats. Works offline: no network, no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/cbor-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "cbor-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/cbor-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `decode_cbor` | decode CBOR bytes from hex, including floats, tags, byte strings and indefinite lengths |
| `encode_cbor` | encode a JSON value as CBOR bytes |
| `decode_msgpack` | decode MessagePack bytes from hex, including binary and extension values |
| `encode_msgpack` | encode a JSON value as MessagePack bytes |
| `convert` | convert bytes from CBOR to MessagePack or back |
| `decode_cbor_diag` | decode CBOR to RFC 8949 diagnostic notation |
| `decode_cbor_sequence` | decode several concatenated CBOR items with byte offsets |
| `decode_msgpack_sequence` | decode several concatenated MessagePack items with byte offsets |
| `cbor_tag_info` | look up a CBOR tag meaning or list all known tags |
| `encode_cbor_tag` | encode a CBOR tag around a JSON value |
| `encode_cbor_base64` | encode JSON as CBOR hex and base64 |
| `decode_cbor_base64` | decode base64 CBOR |
| `encode_msgpack_base64` | encode JSON as MessagePack hex and base64 |
| `decode_msgpack_base64` | decode base64 MessagePack |
| `encode_msgpack_timestamp` | encode a MessagePack timestamp extension in 32, 64 or 96 bit form |
| `decode_msgpack_timestamp` | decode a MessagePack timestamp extension to seconds, nanoseconds and ISO time |
| `encode_msgpack_ext` | encode a MessagePack extension value |
| `decode_msgpack_ext` | decode a MessagePack extension value |
| `cbor_float_hex` | encode half, single or double precision CBOR floats and special values |
| `identify_bytes` | check whether hex bytes are CBOR, MessagePack, JSON or UTF-8 text |

## Limits

JSON-like input and output. Byte strings appear as `{"$bytes":"..."}`, CBOR tags as `{"$tag":..,"value":..}`, MessagePack extensions as `{"$ext":..}`. Encoders take plain JSON (no timestamps or custom tag construction), and convert refuses CBOR tags and MessagePack extensions because the two formats have no common form for them. Map keys are shown as strings.

## Licence

MIT

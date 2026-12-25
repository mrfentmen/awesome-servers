# modbus-mcp

Modbus RTU / TCP frame toolkit — builds and parses Modbus read/write frames, checks CRC-16, decodes and encodes register values. No hardware connection is opened. Works offline: no network, no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/modbus-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "modbus-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/modbus-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `build_read_request` | build a Modbus read request frame (coils, discrete inputs, holding/input registers) in RTU or TCP form |
| `build_write_request` | build a single or multiple write frame for coils or registers, in RTU or TCP form |
| `parse_frame` | parse a hex RTU/TCP frame: CRC or MBAP check, function, exception code, request or response fields |
| `decode_registers` | decode register values into uint16/int16/uint32/int32/float32 with word and byte order |
| `encode_registers` | encode numbers into register values and hex bytes for a register write |
| `crc16` | compute the Modbus CRC-16 of hex bytes and show the value and bytes to append |
| `append_crc` | append CRC-16 to a hex body to form a complete RTU frame |
| `build_exception_response` | build an exception response frame (RTU or TCP) for any function and exception code |
| `build_mask_write_register` | build a Mask Write Register request (0x16) with address, AND mask and OR mask |
| `build_read_write_registers` | build a Read/Write Multiple Registers request (0x17) with read range and write values |
| `build_device_id_request` | build a Read Device Identification request (0x2B / MEI 0x0E) |
| `decode_device_id_response` | decode a Read Device Identification response into vendor, product and revision objects |
| `build_diagnostic_request` | build a Diagnostics request (0x08) with a sub-function and data value |
| `encode_coils` | pack 0/1 coil values into coil payload bytes (LSB first) |
| `decode_coils` | unpack coil payload bytes into 0/1 bit values, with optional count |
| `encode_ascii_registers` | encode ASCII text into registers, two characters per register |
| `decode_ascii_registers` | decode registers or hex bytes into ASCII text |
| `float_orders` | show a float32 value in the ABCD, BADC, CDAB and DCBA byte/word orders |
| `build_custom_request` | build a request with any function code and optional hex data |
| `check_response` | check a response frame against its request: unit, function, exception, byte count and echo |

## Limits

Frames only — this server does not open a serial port or network socket. Unit ids 0..255 are accepted; address, quantity and value ranges are validated per function. Quantities must stay within the Modbus limits (2000 coils, 125 read registers, 1968 written coils, 123 written registers). Auto mode guesses TCP when the MBAP length and protocol id match; pass `mode` when the frame is ambiguous.

## Licence

MIT

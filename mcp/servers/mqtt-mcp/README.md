# mqtt-mcp

MQTT 3.1.1 packet toolkit — builds and parses CONNECT, PUBLISH, SUBSCRIBE, UNSUBSCRIBE and acknowledgement packets and matches topic filters. No broker connection is opened. Works offline: no network, no signup, no API key, no environment variables.

## Install

```bash
npx -y @mrfentmen/mqtt-mcp
```

Or add it to your MCP client:

```json
{
  "mcpServers": {
    "mqtt-mcp": { "command": "npx", "args": ["-y", "@mrfentmen/mqtt-mcp"] }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `encode_connect` | build a CONNECT packet with client id, clean session, keepalive, username, password and will options |
| `encode_publish` | build a PUBLISH packet with topic, text payload, QoS, retain and dup flags |
| `encode_subscribe` | build a SUBSCRIBE packet for one or more topic filters and a QoS |
| `encode_unsubscribe` | build an UNSUBSCRIBE packet for one or more topic filters |
| `encode_ack` | build a PUBACK, PUBREC, PUBREL or PUBCOMP packet |
| `parse_packet` | parse a hex MQTT packet and print its header and fields |
| `topic_match` | check a topic name against a filter with + and # wildcards, including the $ rule |
| `topic_validate` | validate a topic name or filter: length, null characters and wildcard placement |
| `matching_subscriptions` | list which topic filters match a topic name |
| `encode_control` | build a PINGREQ, PINGRESP or DISCONNECT packet |
| `encode_publish_binary` | build a PUBLISH packet with a hex binary payload |
| `parse_packet_stream` | parse several concatenated packets from one hex stream |
| `decode_fixed_header` | decode packet type, flags, remaining length and total size from a fixed header |
| `topic_filter_overlap` | check whether two topic filters can match a common topic |
| `encode_connack` | build a CONNACK packet with session present and return code |
| `encode_suback` | build a SUBACK packet with return codes |
| `encode_unsuback` | build an UNSUBACK packet for a packet id |
| `encode_remaining_length` | encode a remaining length value as varint bytes |
| `decode_remaining_length` | decode a remaining length varint and show trailing bytes |
| `topic_tree` | build an indented tree from a list of topic filters |

## Limits

Packets only — this server does not connect to a broker, does not publish and does not subscribe. It targets MQTT 3.1.1 (protocol level 4); MQTT 5 properties are not decoded. PUBLISH payloads are text (UTF-8); unknown binary payloads are shown as hex.

## Licence

MIT

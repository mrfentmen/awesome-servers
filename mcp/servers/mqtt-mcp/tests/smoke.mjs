/**
 * Offline smoke test over stdio. No network.
 */
import { spawn } from "node:child_process"

const REQUIRED = ["encode_connect", "encode_publish", "encode_subscribe", "encode_unsubscribe", "encode_ack", "parse_packet", "topic_match", "topic_validate", "matching_subscriptions", "encode_control", "encode_publish_binary", "parse_packet_stream", "decode_fixed_header", "topic_filter_overlap", "encode_connack", "encode_suback", "encode_unsuback", "encode_remaining_length", "decode_remaining_length", "topic_tree"]
const CASES = [
  {
    "tool": "encode_connect",
    "args": {
      "client_id": "client-1"
    },
    "expect": "10 14 00 04 4D 51 54 54 04 02 00 3C 00 08 63 6C 69 65 6E 74 2D 31"
  },
  {
    "tool": "encode_publish",
    "args": {
      "topic": "a/b",
      "payload": "hi"
    },
    "expect": "30 07 00 03 61 2F 62 68 69"
  },
  {
    "tool": "encode_subscribe",
    "args": {
      "topics": [
        "a/b"
      ],
      "qos": 1,
      "packet_id": 3
    },
    "expect": "82 08 00 03 00 03 61 2F 62 01"
  },
  {
    "tool": "encode_unsubscribe",
    "args": {
      "topics": [
        "a/b"
      ],
      "packet_id": 2
    },
    "expect": "A2 07 00 02 00 03 61 2F 62"
  },
  {
    "tool": "encode_ack",
    "args": {
      "type": "pubrel",
      "packet_id": 5
    },
    "expect": "62 02 00 05"
  },
  {
    "tool": "parse_packet",
    "args": {
      "packet": "30 07 00 03 61 2F 62 68 69"
    },
    "expect": "Payload: hi"
  },
  {
    "tool": "topic_match",
    "args": {
      "filter": "sensors/+/temp",
      "topic": "sensors/kitchen/temp"
    },
    "expect": "Match: yes"
  },
  {
    "tool": "topic_validate",
    "args": {
      "input": "a/+/c",
      "kind": "filter"
    },
    "expect": "Valid: yes"
  },
  {
    "tool": "matching_subscriptions",
    "args": {
      "topic": "a/b/c",
      "filters": [
        "a/+/c",
        "a/#",
        "b/#"
      ]
    },
    "expect": "Matching (2):"
  },
  {
    "tool": "encode_control",
    "args": {
      "type": "pingreq"
    },
    "expect": "C0 00"
  },
  {
    "tool": "encode_publish_binary",
    "args": {
      "topic": "bin/data",
      "payload_hex": "00 FF 10"
    },
    "expect": "30 0D 00 08 62 69 6E 2F 64 61 74 61 00 FF 10"
  },
  {
    "tool": "parse_packet_stream",
    "args": {
      "stream": "C0 00 30 07 00 03 61 2F 62 68 69"
    },
    "expect": "Packets: 2"
  },
  {
    "tool": "decode_fixed_header",
    "args": {
      "packet": "30 07 00 03 61 2F 62 68 69"
    },
    "expect": "Remaining length: 7 (1 byte)"
  },
  {
    "tool": "topic_filter_overlap",
    "args": {
      "filter_a": "a/+/c",
      "filter_b": "a/#"
    },
    "expect": "Overlap: yes"
  },
  {
    "tool": "encode_connack",
    "args": {
      "return_code": 5
    },
    "expect": "20 02 00 05"
  },
  {
    "tool": "encode_suback",
    "args": {
      "packet_id": 7,
      "codes": [
        0,
        1,
        128
      ]
    },
    "expect": "90 05 00 07 00 01 80"
  },
  {
    "tool": "encode_unsuback",
    "args": {
      "packet_id": 9
    },
    "expect": "B0 02 00 09"
  },
  {
    "tool": "encode_remaining_length",
    "args": {
      "value": 321
    },
    "expect": "C1 02"
  },
  {
    "tool": "decode_remaining_length",
    "args": {
      "data": "C1 02"
    },
    "expect": "Value: 321"
  },
  {
    "tool": "topic_tree",
    "args": {
      "filters": [
        "a/b/c",
        "a/+/d",
        "a/#"
      ]
    },
    "expect": "  # *"
  }
]

const child = spawn(process.execPath, ["dist/index.js"], { stdio: ["pipe", "pipe", "pipe"] })
let stderr = ""
child.stderr.on("data", (d) => {
  stderr += d.toString()
})

let buf = ""
const pending = new Map()
child.stdout.on("data", (d) => {
  buf += d.toString()
  let i
  while ((i = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, i).trim()
    buf = buf.slice(i + 1)
    if (!line) continue
    let msg
    try {
      msg = JSON.parse(line)
    } catch {
      continue
    }
    const resolve = pending.get(msg.id)
    if (resolve) {
      pending.delete(msg.id)
      resolve(msg)
    }
  }
})

function send(id, method, params) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${method} timed out`)), 60000)
    pending.set(id, (m) => {
      clearTimeout(timer)
      if (m.error) reject(new Error(`${method} failed: ${JSON.stringify(m.error)}`))
      else resolve(m.result)
    })
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n")
  })
}

const fail = (msg) => {
  console.error(`FAIL ${msg}`)
  console.error(stderr.trim())
  child.kill()
  process.exit(1)
}

try {
  const init = await send(1, "initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "smoke", version: "1.0.0" },
  })
  if (!init?.serverInfo?.name) fail("initialize returned no serverInfo")
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized", params: {} }) + "\n")

  const { tools } = await send(2, "tools/list", {})
  const names = (tools ?? []).map((t) => t.name)
  for (const required of REQUIRED) {
    if (!names.includes(required)) fail(`tools/list is missing ${required}`)
  }

  let id = 3
  for (const c of CASES) {
    const call = await send(id++, "tools/call", { name: c.tool, arguments: c.args })
    const out = (call?.content ?? []).map((x) => x.text ?? "").join("\n")
    if (call?.isError) fail(`${c.tool} returned isError: ${out.slice(0, 200)}`)
    if (!out.includes(c.expect)) fail(`${c.tool} output missing "${c.expect}": ${out.slice(0, 200)}`)
    console.log(`PASS ${c.tool} -> ${out.split("\n")[0].slice(0, 80)}`)
  }

  console.log(`PASS tools=${names.length} [${names.join(", ")}]`)
  child.kill()
  process.exit(0)
} catch (e) {
  fail(e.message)
}

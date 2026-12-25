/**
 * Offline smoke test over stdio. No network.
 */
import { spawn } from "node:child_process"

const REQUIRED = ["decode_cbor", "encode_cbor", "decode_msgpack", "encode_msgpack", "convert", "decode_cbor_diag", "decode_cbor_sequence", "decode_msgpack_sequence", "cbor_tag_info", "encode_cbor_tag", "encode_cbor_base64", "decode_cbor_base64", "encode_msgpack_base64", "decode_msgpack_base64", "encode_msgpack_timestamp", "decode_msgpack_timestamp", "encode_msgpack_ext", "decode_msgpack_ext", "cbor_float_hex", "identify_bytes"]
const CASES = [
  {
    "tool": "decode_cbor",
    "args": {
      "cbor": "A2 61 61 01 61 62 82 02 03"
    },
    "expect": "\"a\": 1"
  },
  {
    "tool": "encode_cbor",
    "args": {
      "json": "{\"a\":1,\"b\":[2,3]}"
    },
    "expect": "Hex: A2 61 61 01 61 62 82 02 03"
  },
  {
    "tool": "decode_msgpack",
    "args": {
      "msgpack": "82 A1 61 01 A1 62 92 02 03"
    },
    "expect": "\"b\": ["
  },
  {
    "tool": "encode_msgpack",
    "args": {
      "json": "{\"a\":1,\"b\":[2,3]}"
    },
    "expect": "Hex: 82 A1 61 01 A1 62 92 02 03"
  },
  {
    "tool": "convert",
    "args": {
      "input": "A2 61 61 01 61 62 82 02 03",
      "from": "cbor",
      "to": "msgpack"
    },
    "expect": "Hex: 82 A1 61 01 A1 62 92 02 03"
  },
  {
    "tool": "decode_cbor_diag",
    "args": {
      "cbor": "A2 61 61 01 61 62 82 F5 F6"
    },
    "expect": "{\"a\": 1, \"b\": [true, null]}"
  },
  {
    "tool": "decode_cbor_sequence",
    "args": {
      "cbor": "01 02 63 61 62 63"
    },
    "expect": "Items: 3"
  },
  {
    "tool": "decode_msgpack_sequence",
    "args": {
      "msgpack": "01 02 A3 61 62 63"
    },
    "expect": "Items: 3"
  },
  {
    "tool": "cbor_tag_info",
    "args": {
      "tag": 1
    },
    "expect": "Epoch-based date/time"
  },
  {
    "tool": "encode_cbor_tag",
    "args": {
      "tag": 1,
      "value": "1363896240"
    },
    "expect": "C1 1A 51 4B 67 B0"
  },
  {
    "tool": "encode_cbor_base64",
    "args": {
      "json": "{\"a\":1}"
    },
    "expect": "Base64: oWFhAQ=="
  },
  {
    "tool": "decode_cbor_base64",
    "args": {
      "base64": "oWFhAQ=="
    },
    "expect": "\"a\": 1"
  },
  {
    "tool": "encode_msgpack_base64",
    "args": {
      "json": "{\"a\":1}"
    },
    "expect": "Base64: gaFhAQ=="
  },
  {
    "tool": "decode_msgpack_base64",
    "args": {
      "base64": "gaFhAQ=="
    },
    "expect": "\"a\": 1"
  },
  {
    "tool": "encode_msgpack_timestamp",
    "args": {
      "seconds": 1700000000
    },
    "expect": "D6 FF 65 53 F1 00"
  },
  {
    "tool": "decode_msgpack_timestamp",
    "args": {
      "data": "D6 FF 65 53 F1 00"
    },
    "expect": "2023-11-14T22:13:20.000Z"
  },
  {
    "tool": "encode_msgpack_ext",
    "args": {
      "type": 5,
      "payload_hex": "0102"
    },
    "expect": "D5 05 01 02"
  },
  {
    "tool": "decode_msgpack_ext",
    "args": {
      "data": "D6 FF 00 00 00 01"
    },
    "expect": "Type: -1 (timestamp)"
  },
  {
    "tool": "cbor_float_hex",
    "args": {
      "value": "1.5",
      "precision": "half"
    },
    "expect": "F9 3E 00"
  },
  {
    "tool": "identify_bytes",
    "args": {
      "data": "7B 22 61 22 3A 31 7D"
    },
    "expect": "JSON: valid"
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

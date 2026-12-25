/**
 * Offline smoke test over stdio. No network.
 */
import { spawn } from "node:child_process"

const REQUIRED = ["decode_wire", "encode_field", "encode_varint", "decode_varint", "zigzag_encode", "zigzag_decode", "wire_type_info", "encode_packed", "decode_packed", "encode_message", "encode_delimited", "decode_delimited", "frame_grpc", "parse_grpc_frames", "hex_to_base64", "base64_to_hex", "encode_ieee754", "decode_ieee754", "decode_varint_list", "encode_group"]
const CASES = [
  {
    "tool": "decode_wire",
    "args": {
      "hex": "08 96 01 12 07 74 65 73 74 69 6E 67"
    },
    "expect": "field 2 (string): \"testing\""
  },
  {
    "tool": "encode_field",
    "args": {
      "field_number": 1,
      "wire_type": "varint",
      "value": "150"
    },
    "expect": "Hex: 08 96 01"
  },
  {
    "tool": "encode_varint",
    "args": {
      "value": "300"
    },
    "expect": "Hex: AC 02"
  },
  {
    "tool": "decode_varint",
    "args": {
      "hex": "AC 02"
    },
    "expect": "Value: 300"
  },
  {
    "tool": "zigzag_encode",
    "args": {
      "value": "-1"
    },
    "expect": "Zigzag: 1"
  },
  {
    "tool": "zigzag_decode",
    "args": {
      "value": "4294967294"
    },
    "expect": "Signed: 2147483647"
  },
  {
    "tool": "wire_type_info",
    "args": {
      "wire_type": 2
    },
    "expect": "Name: length-delimited"
  },
  {
    "tool": "encode_packed",
    "args": {
      "field_number": 4,
      "wire_type": "varint",
      "values": "3, 270, 86942"
    },
    "expect": "22 06 03 8E 02 9E A7 05"
  },
  {
    "tool": "decode_packed",
    "args": {
      "wire_type": "varint",
      "data": "03 8E 02 9E A7 05"
    },
    "expect": "[3] 86942"
  },
  {
    "tool": "encode_message",
    "args": {
      "fields": "[{\"field\":1,\"wire\":0,\"value\":\"150\"},{\"field\":2,\"wire\":2,\"value\":\"testing\"}]"
    },
    "expect": "08 96 01 12 07 74 65 73 74 69 6E 67"
  },
  {
    "tool": "encode_delimited",
    "args": {
      "hex": "08 96 01"
    },
    "expect": "Hex: 03 08 96 01"
  },
  {
    "tool": "decode_delimited",
    "args": {
      "hex": "03 08 96 01 02 08 01"
    },
    "expect": "Records: 2"
  },
  {
    "tool": "frame_grpc",
    "args": {
      "message_hex": "08 96 01"
    },
    "expect": "00 00 00 00 03 08 96 01"
  },
  {
    "tool": "parse_grpc_frames",
    "args": {
      "data": "00 00 00 00 03 08 96 01 01 00 00 00 02 0A 00"
    },
    "expect": "Frames: 2"
  },
  {
    "tool": "hex_to_base64",
    "args": {
      "hex": "08 96 01"
    },
    "expect": "Base64: CJYB"
  },
  {
    "tool": "base64_to_hex",
    "args": {
      "base64": "CJYB"
    },
    "expect": "Hex: 08 96 01"
  },
  {
    "tool": "encode_ieee754",
    "args": {
      "value": "1.5",
      "precision": "single"
    },
    "expect": "00 00 C0 3F"
  },
  {
    "tool": "decode_ieee754",
    "args": {
      "hex": "00 00 C0 3F",
      "precision": "single"
    },
    "expect": "Value: 1.5"
  },
  {
    "tool": "decode_varint_list",
    "args": {
      "hex": "96 01 08 AC 02"
    },
    "expect": "[3] 300 at byte 3 (2 bytes)"
  },
  {
    "tool": "encode_group",
    "args": {
      "field_number": 5,
      "inner_hex": "08 96 01"
    },
    "expect": "2B 08 96 01 2C"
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

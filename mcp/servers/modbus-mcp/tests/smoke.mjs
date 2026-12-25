/**
 * Offline smoke test over stdio. No network.
 */
import { spawn } from "node:child_process"

const REQUIRED = ["build_read_request", "build_write_request", "parse_frame", "decode_registers", "encode_registers", "crc16", "append_crc", "build_exception_response", "build_mask_write_register", "build_read_write_registers", "build_device_id_request", "decode_device_id_response", "build_diagnostic_request", "encode_coils", "decode_coils", "encode_ascii_registers", "decode_ascii_registers", "float_orders", "build_custom_request", "check_response"]
const CASES = [
  {
    "tool": "build_read_request",
    "args": {
      "unit_id": 1,
      "function": "read_holding_registers",
      "start": 0,
      "quantity": 10
    },
    "expect": "01 03 00 00 00 0A C5 CD"
  },
  {
    "tool": "build_write_request",
    "args": {
      "unit_id": 1,
      "function": "write_single_register",
      "address": 1,
      "value": 3
    },
    "expect": "01 06 00 01 00 03"
  },
  {
    "tool": "parse_frame",
    "args": {
      "frame": "01 83 02 C0 F1"
    },
    "expect": "Illegal Data Address"
  },
  {
    "tool": "decode_registers",
    "args": {
      "data": "1, 2",
      "data_type": "uint32"
    },
    "expect": "65538"
  },
  {
    "tool": "encode_registers",
    "args": {
      "values": [
        1.5
      ],
      "data_type": "float32"
    },
    "expect": "3F C0 00 00"
  },
  {
    "tool": "crc16",
    "args": {
      "data": "01 03 00 00 00 0A"
    },
    "expect": "0xCDC5"
  },
  {
    "tool": "append_crc",
    "args": {
      "body": "01 03 00 00 00 0A"
    },
    "expect": "01 03 00 00 00 0A C5 CD"
  },
  {
    "tool": "build_exception_response",
    "args": {
      "unit_id": 1,
      "function_code": 3,
      "exception_code": 2
    },
    "expect": "Illegal Data Address"
  },
  {
    "tool": "build_mask_write_register",
    "args": {
      "unit_id": 1,
      "address": 4,
      "and_mask": 242,
      "or_mask": 37
    },
    "expect": "01 16 00 04 00 F2 00 25"
  },
  {
    "tool": "build_read_write_registers",
    "args": {
      "unit_id": 1,
      "read_start": 0,
      "read_quantity": 2,
      "write_start": 10,
      "values": [
        1,
        2
      ]
    },
    "expect": "01 17 00 00 00 02 00 0A 00 02 04 00 01 00 02"
  },
  {
    "tool": "build_device_id_request",
    "args": {
      "unit_id": 1
    },
    "expect": "01 2B 0E 01 00"
  },
  {
    "tool": "decode_device_id_response",
    "args": {
      "frame": "01 2B 0E 01 01 00 00 02 00 04 41 63 6D 65 01 04 4D 31 30 30 6B 43"
    },
    "expect": "VendorName (0): Acme"
  },
  {
    "tool": "build_diagnostic_request",
    "args": {
      "unit_id": 1,
      "sub_function": 0
    },
    "expect": "01 08 00 00 00 00"
  },
  {
    "tool": "encode_coils",
    "args": {
      "values": [
        1,
        0,
        1,
        1,
        0,
        0,
        0,
        0,
        1
      ]
    },
    "expect": "0D 01"
  },
  {
    "tool": "decode_coils",
    "args": {
      "data": "0D 01",
      "count": 9
    },
    "expect": "Bits (LSB first): 1, 0, 1, 1, 0, 0, 0, 0, 1"
  },
  {
    "tool": "encode_ascii_registers",
    "args": {
      "text": "ABCD"
    },
    "expect": "16706, 17220"
  },
  {
    "tool": "decode_ascii_registers",
    "args": {
      "data": "16706, 17220"
    },
    "expect": "Text: ABCD"
  },
  {
    "tool": "float_orders",
    "args": {
      "value": 1.5
    },
    "expect": "ABCD (big-endian, 1-2-3-4): registers 16320, 0 — hex 3F C0 00 00"
  },
  {
    "tool": "build_custom_request",
    "args": {
      "unit_id": 1,
      "function_code": 7
    },
    "expect": "01 07 41 E2"
  },
  {
    "tool": "check_response",
    "args": {
      "request_frame": "01 03 00 00 00 02 C4 0B",
      "response_frame": "01 03 04 00 01 00 02 2A 32"
    },
    "expect": "Result: OK"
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

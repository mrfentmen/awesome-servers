/**
 * Offline smoke test over stdio. No network.
 */
import { spawn } from "node:child_process"

const REQUIRED = ["parse_packet", "decode_object_id", "encode_object_id", "decode_value", "encode_value", "build_who_is", "build_i_am", "build_read_property", "build_read_property_multiple", "build_write_property", "build_subscribe_cov", "encode_bacnet_time", "decode_bacnet_time", "encode_bacnet_date", "decode_bacnet_date", "encode_bit_string", "decode_apdu", "decode_npdu", "property_id_lookup", "object_type_lookup"]
const CASES = [
  {
    "tool": "build_who_is",
    "args": {},
    "expect": "81 0B 00 0C 01 20 FF FF 00 FF 10 08"
  },
  {
    "tool": "parse_packet",
    "args": {
      "packet": "81 0B 00 0C 01 20 FF FF 00 FF 10 08"
    },
    "expect": "Service: who-Is (8)"
  },
  {
    "tool": "decode_object_id",
    "args": {
      "value": "33554692"
    },
    "expect": "Object type: device (8)"
  },
  {
    "tool": "encode_object_id",
    "args": {
      "object_type": "device",
      "instance": 260
    },
    "expect": "Hex: 0x02000104"
  },
  {
    "tool": "decode_value",
    "args": {
      "value": "21 96"
    },
    "expect": "unsigned — 150"
  },
  {
    "tool": "encode_value",
    "args": {
      "type": "real",
      "value": "1.5"
    },
    "expect": "Hex: 44 3F C0 00 00"
  },
  {
    "tool": "build_i_am",
    "args": {
      "device_instance": 1234
    },
    "expect": "Device instance: 1234"
  },
  {
    "tool": "build_read_property",
    "args": {
      "object_type": "analog-input",
      "instance": 1,
      "property": "present-value"
    },
    "expect": "81 0A 00 11 01 04 00 05 01 0C 0C 00 00 00 01 19 55"
  },
  {
    "tool": "build_read_property_multiple",
    "args": {
      "object_type": "analog-input",
      "instance": 1,
      "properties": [
        "present-value",
        "units"
      ]
    },
    "expect": "09 55 09 75 1F"
  },
  {
    "tool": "build_write_property",
    "args": {
      "object_type": "analog-value",
      "instance": 1,
      "property": "present-value",
      "value_type": "real",
      "value": "22.5"
    },
    "expect": "3E 44 41 B4 00 00 3F"
  },
  {
    "tool": "build_subscribe_cov",
    "args": {
      "process_id": 1,
      "object_type": "analog-input",
      "instance": 1
    },
    "expect": "3A 01 2C"
  },
  {
    "tool": "encode_bacnet_time",
    "args": {
      "hour": 12,
      "minute": 30,
      "second": 15,
      "hundredths": 50
    },
    "expect": "B4 0C 1E 0F 32"
  },
  {
    "tool": "decode_bacnet_time",
    "args": {
      "data": "B4 0C 1E 0F 32"
    },
    "expect": "Time: 12:30:15.50"
  },
  {
    "tool": "encode_bacnet_date",
    "args": {
      "year": 2026,
      "month": 1,
      "day": 2
    },
    "expect": "A4 7E 01 02 FF"
  },
  {
    "tool": "decode_bacnet_date",
    "args": {
      "data": "A4 7E 01 02 05"
    },
    "expect": "Date: 2026-01-02"
  },
  {
    "tool": "encode_bit_string",
    "args": {
      "bits": "1011001"
    },
    "expect": "82 01 B2"
  },
  {
    "tool": "decode_apdu",
    "args": {
      "apdu": "00 05 01 0C 0C 00 00 00 01 19 55"
    },
    "expect": "Service: readProperty (12)"
  },
  {
    "tool": "decode_npdu",
    "args": {
      "npdu": "01 04 00 05 01 0C"
    },
    "expect": "Expecting reply: yes"
  },
  {
    "tool": "property_id_lookup",
    "args": {
      "property": "present-value"
    },
    "expect": "present-value (85)"
  },
  {
    "tool": "object_type_lookup",
    "args": {
      "query": "analog-input"
    },
    "expect": "analog-input (0)"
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

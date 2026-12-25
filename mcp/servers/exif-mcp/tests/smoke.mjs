/**
 * Offline smoke test over stdio. No network.
 */
import { spawn } from "node:child_process"

const REQUIRED = ["read_exif", "gps_position", "camera_summary", "read_xmp", "read_iptc", "list_segments", "dump_exif_tags", "exif_json", "exif_dates", "image_info", "orientation_info", "gps_dms", "list_xmp_fields", "read_xmp_raw", "list_iptc_datasets", "list_png_chunks", "list_webp_chunks", "read_jpeg_comment", "icc_profile_summary", "metadata_inventory"]
const CASES = [
  {
    "tool": "read_exif",
    "args": {
      "path": "tests/fixtures/sample.jpg"
    },
    "expect": "Make: TestCam"
  },
  {
    "tool": "gps_position",
    "args": {
      "path": "tests/fixtures/sample.jpg"
    },
    "expect": "Latitude: 48.117722 (N)"
  },
  {
    "tool": "camera_summary",
    "args": {
      "path": "tests/fixtures/sample.jpg"
    },
    "expect": "Camera: TestCam Model X"
  },
  {
    "tool": "read_xmp",
    "args": {
      "path": "tests/fixtures/sample.jpg"
    },
    "expect": "Title: Test Image"
  },
  {
    "tool": "read_iptc",
    "args": {
      "path": "tests/fixtures/sample.jpg"
    },
    "expect": "ObjectName: Test Object"
  },
  {
    "tool": "list_segments",
    "args": {
      "path": "tests/fixtures/sample.jpg"
    },
    "expect": "APP1 Exif"
  },
  {
    "tool": "dump_exif_tags",
    "args": {
      "path": "tests/fixtures/sample.jpg"
    },
    "expect": "IFD0 0x010f Make (type 2, count 8): TestCam"
  },
  {
    "tool": "exif_json",
    "args": {
      "path": "tests/fixtures/sample.jpg"
    },
    "expect": "\"Make\": \"TestCam\""
  },
  {
    "tool": "exif_dates",
    "args": {
      "path": "tests/fixtures/sample.jpg"
    },
    "expect": "(ISO: 2026-01-02T03:04:05)"
  },
  {
    "tool": "image_info",
    "args": {
      "path": "tests/fixtures/sample.jpg"
    },
    "expect": "Dimensions: 400 x 300"
  },
  {
    "tool": "orientation_info",
    "args": {
      "path": "tests/fixtures/sample.jpg"
    },
    "expect": "Meaning: Normal"
  },
  {
    "tool": "gps_dms",
    "args": {
      "path": "tests/fixtures/sample.jpg"
    },
    "expect": "Latitude: 48° 7' 3.8\" N (48.117722)"
  },
  {
    "tool": "list_xmp_fields",
    "args": {
      "path": "tests/fixtures/sample.jpg"
    },
    "expect": "xmp:Rating: 4"
  },
  {
    "tool": "read_xmp_raw",
    "args": {
      "path": "tests/fixtures/sample.jpg"
    },
    "expect": "<x:xmpmeta"
  },
  {
    "tool": "list_iptc_datasets",
    "args": {
      "path": "tests/fixtures/sample.jpg"
    },
    "expect": "2:105 (Headline): Test Headline"
  },
  {
    "tool": "list_png_chunks",
    "args": {
      "path": "tests/fixtures/sample.png"
    },
    "expect": "- IHDR: 13 bytes — 1 x 1, 8-bit, color type 2"
  },
  {
    "tool": "list_webp_chunks",
    "args": {
      "path": "tests/fixtures/sample.webp"
    },
    "expect": "Chunks: 3"
  },
  {
    "tool": "read_jpeg_comment",
    "args": {
      "path": "tests/fixtures/comment.jpg"
    },
    "expect": "1. Hello JPEG comment"
  },
  {
    "tool": "icc_profile_summary",
    "args": {
      "path": "tests/fixtures/icc.jpg"
    },
    "expect": "Description: Test ICC"
  },
  {
    "tool": "metadata_inventory",
    "args": {
      "path": "tests/fixtures/sample.jpg"
    },
    "expect": "EXIF: yes (IFD0 8 entries, Exif 9, GPS 8)"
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

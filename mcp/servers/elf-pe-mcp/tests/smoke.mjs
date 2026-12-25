/**
 * Offline smoke test over stdio. No network.
 */
import { spawn } from "node:child_process"

const REQUIRED = ["identify_binary", "elf_info", "elf_segments", "pe_info", "macho_info", "binary_strings", "elf_interpreter", "elf_symbols", "elf_notes", "pe_imports", "pe_exports", "pe_checksum", "pe_timestamp", "pe_overlay", "macho_symbols", "macho_dylibs", "section_entropy", "hex_dump", "utf16_strings", "search_bytes"]
const CASES = [
  {
    "tool": "identify_binary",
    "args": {
      "path": "tests/fixtures/sample.elf"
    },
    "expect": "Format: ELF"
  },
  {
    "tool": "elf_info",
    "args": {
      "path": "tests/fixtures/sample.elf"
    },
    "expect": "[1] .text — PROGBITS"
  },
  {
    "tool": "elf_segments",
    "args": {
      "path": "tests/fixtures/sample.elf"
    },
    "expect": "[0] LOAD (1), flags R X"
  },
  {
    "tool": "pe_info",
    "args": {
      "path": "tests/fixtures/sample.exe"
    },
    "expect": "Optional header: PE32+ (64-bit)"
  },
  {
    "tool": "macho_info",
    "args": {
      "path": "tests/fixtures/sample.macho"
    },
    "expect": "__text — addr 0x100000f00"
  },
  {
    "tool": "binary_strings",
    "args": {
      "path": "tests/fixtures/sample.elf"
    },
    "expect": "hello_elf_string_1234"
  },
  {
    "tool": "elf_interpreter",
    "args": {
      "path": "tests/fixtures/rich.elf"
    },
    "expect": "Interpreter: /lib64/ld-linux-x86-64.so.2"
  },
  {
    "tool": "elf_symbols",
    "args": {
      "path": "tests/fixtures/rich.elf"
    },
    "expect": "[1] main — FUNC, GLOBAL"
  },
  {
    "tool": "elf_notes",
    "args": {
      "path": "tests/fixtures/rich.elf"
    },
    "expect": "Build ID: 0102030405060708090a0b0c0d0e0f1011121314"
  },
  {
    "tool": "pe_imports",
    "args": {
      "path": "tests/fixtures/imports.exe"
    },
    "expect": "CreateFileA (hint 0)"
  },
  {
    "tool": "pe_exports",
    "args": {
      "path": "tests/fixtures/imports.exe"
    },
    "expect": "ordinal 2: ExportedFunc -> RVA 0x1020"
  },
  {
    "tool": "pe_checksum",
    "args": {
      "path": "tests/fixtures/sample.exe"
    },
    "expect": "Match: yes"
  },
  {
    "tool": "pe_timestamp",
    "args": {
      "path": "tests/fixtures/imports.exe"
    },
    "expect": "2023-11-14T22:13:20.000Z"
  },
  {
    "tool": "pe_overlay",
    "args": {
      "path": "tests/fixtures/overlay.exe"
    },
    "expect": "OVERLAY-DATA-1234"
  },
  {
    "tool": "macho_symbols",
    "args": {
      "path": "tests/fixtures/symbols.macho"
    },
    "expect": "_main — SECT, external"
  },
  {
    "tool": "macho_dylibs",
    "args": {
      "path": "tests/fixtures/dylib.macho"
    },
    "expect": "LC_LOAD_DYLIB: /usr/lib/libSystem.B.dylib"
  },
  {
    "tool": "section_entropy",
    "args": {
      "path": "tests/fixtures/sample.elf",
      "section": ".text"
    },
    "expect": "Section: .text"
  },
  {
    "tool": "hex_dump",
    "args": {
      "path": "tests/fixtures/sample.exe",
      "offset": 1024,
      "length": 16
    },
    "expect": "hello_pe_string_"
  },
  {
    "tool": "utf16_strings",
    "args": {
      "path": "tests/fixtures/utf16.bin"
    },
    "expect": "[LE] WideWorld"
  },
  {
    "tool": "search_bytes",
    "args": {
      "path": "tests/fixtures/sample.elf",
      "pattern": "7F 45 4C 46"
    },
    "expect": "Matches: 1"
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

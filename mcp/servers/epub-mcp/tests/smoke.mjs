/**
 * Offline smoke test over stdio. No network.
 */
import { spawn } from "node:child_process"

const REQUIRED = ["get_metadata", "list_chapters", "read_chapter", "search_chapters", "list_files", "read_file", "get_manifest", "get_spine", "get_toc", "get_cover", "get_guide", "validate_epub", "check_encryption", "extract_text", "chapter_stats", "list_links", "read_chapter_html", "search_regex", "book_summary", "archive_info"]
const CASES = [
  {
    "tool": "get_metadata",
    "args": {
      "path": "tests/fixtures/sample.epub"
    },
    "expect": "Title: Test Book"
  },
  {
    "tool": "list_chapters",
    "args": {
      "path": "tests/fixtures/sample.epub"
    },
    "expect": "1. Chapter One — OEBPS/ch1.xhtml"
  },
  {
    "tool": "read_chapter",
    "args": {
      "path": "tests/fixtures/sample.epub",
      "index": 1
    },
    "expect": "Hello EPUB world."
  },
  {
    "tool": "search_chapters",
    "args": {
      "path": "tests/fixtures/sample.epub",
      "query": "fox"
    },
    "expect": "Matches: 2 in 2 chapter(s)"
  },
  {
    "tool": "list_files",
    "args": {
      "path": "tests/fixtures/sample.epub"
    },
    "expect": "OEBPS/ch2.xhtml"
  },
  {
    "tool": "read_file",
    "args": {
      "path": "tests/fixtures/sample.epub",
      "entry": "mimetype"
    },
    "expect": "application/epub+zip"
  },
  {
    "tool": "get_manifest",
    "args": {
      "path": "/Users/dtaxk/Desktop/awesome-servers/mcp/servers/epub-mcp/tests/fixtures/sample.epub"
    },
    "expect": "- cover: cover.svg -> OEBPS/cover.svg"
  },
  {
    "tool": "get_spine",
    "args": {
      "path": "/Users/dtaxk/Desktop/awesome-servers/mcp/servers/epub-mcp/tests/fixtures/sample.epub"
    },
    "expect": "1. ch1 -> OEBPS/ch1.xhtml (linear: yes, file: present)"
  },
  {
    "tool": "get_toc",
    "args": {
      "path": "/Users/dtaxk/Desktop/awesome-servers/mcp/servers/epub-mcp/tests/fixtures/sample.epub"
    },
    "expect": "EPUB 3 nav (OEBPS/nav.xhtml)"
  },
  {
    "tool": "get_cover",
    "args": {
      "path": "/Users/dtaxk/Desktop/awesome-servers/mcp/servers/epub-mcp/tests/fixtures/sample.epub"
    },
    "expect": "Path: OEBPS/cover.svg"
  },
  {
    "tool": "get_guide",
    "args": {
      "path": "/Users/dtaxk/Desktop/awesome-servers/mcp/servers/epub-mcp/tests/fixtures/sample.epub"
    },
    "expect": "cover: Cover -> OEBPS/cover.svg"
  },
  {
    "tool": "validate_epub",
    "args": {
      "path": "/Users/dtaxk/Desktop/awesome-servers/mcp/servers/epub-mcp/tests/fixtures/sample.epub"
    },
    "expect": "Valid: yes"
  },
  {
    "tool": "check_encryption",
    "args": {
      "path": "/Users/dtaxk/Desktop/awesome-servers/mcp/servers/epub-mcp/tests/fixtures/encrypted.epub"
    },
    "expect": "Encrypted entries: 1"
  },
  {
    "tool": "extract_text",
    "args": {
      "path": "/Users/dtaxk/Desktop/awesome-servers/mcp/servers/epub-mcp/tests/fixtures/sample.epub"
    },
    "expect": "--- Chapter 2: Chapter Two ---"
  },
  {
    "tool": "chapter_stats",
    "args": {
      "path": "/Users/dtaxk/Desktop/awesome-servers/mcp/servers/epub-mcp/tests/fixtures/sample.epub"
    },
    "expect": "Total: 121 chars, 22 words, 4 paragraphs"
  },
  {
    "tool": "list_links",
    "args": {
      "path": "/Users/dtaxk/Desktop/awesome-servers/mcp/servers/epub-mcp/tests/fixtures/sample.epub"
    },
    "expect": "Links: 2 (1 internal, 1 external)"
  },
  {
    "tool": "read_chapter_html",
    "args": {
      "path": "/Users/dtaxk/Desktop/awesome-servers/mcp/servers/epub-mcp/tests/fixtures/sample.epub",
      "index": 1
    },
    "expect": "<h1>Chapter One</h1>"
  },
  {
    "tool": "search_regex",
    "args": {
      "path": "/Users/dtaxk/Desktop/awesome-servers/mcp/servers/epub-mcp/tests/fixtures/sample.epub",
      "pattern": "fox\\s+\\w+"
    },
    "expect": "Matches: 2 in 2 chapter(s)"
  },
  {
    "tool": "book_summary",
    "args": {
      "path": "/Users/dtaxk/Desktop/awesome-servers/mcp/servers/epub-mcp/tests/fixtures/sample.epub"
    },
    "expect": "Title: Test Book"
  },
  {
    "tool": "archive_info",
    "args": {
      "path": "/Users/dtaxk/Desktop/awesome-servers/mcp/servers/epub-mcp/tests/fixtures/sample.epub"
    },
    "expect": "Stored: 1, deflate: 7, other: 0"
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

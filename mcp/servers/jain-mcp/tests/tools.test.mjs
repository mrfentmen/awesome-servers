import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getSection, listSections, listTexts, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const HEART_PAGE_HTML = `<style>.x{}</style><div class="wst-header"><span>header</span></div><div class="ws-noexport" id="ws-data"><span>header data</span></div></div><div><p>CHAPTER I</p><p>Jainism is an Indian religion &amp; philosophy.<sup class="reference"><a>[1]</a></sup></p><p>It teaches non-violence.</p></div><!-- footer --><div class="licenseContainer">Licence text</div>`
const DRAVYA_HTML = `<div class="ws-noexport" id="ws-data"><span>header data</span></div></div><p>Dravyasaṃgraha text here.</p>`
const ACARANGA_HTML = `<div class="ws-noexport" id="ws-data"><span>header data</span></div></div><p>The first lecture begins.<br />Thus I say.</p>`

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = new URL(String(rawUrl))
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    const page = u.searchParams.get("page") ?? ""
    if (u.searchParams.get("action") === "parse" && u.searchParams.get("prop") === "text") {
      if (page === "The Heart of Jainism/Chapter 1") return json({ parse: { text: { "*": HEART_PAGE_HTML } } })
      if (page === "The Heart of Jainism/Appendix") return json({ parse: { text: { "*": "" } } })
      if (page === "Dravyasamgraha") return json({ parse: { text: { "*": DRAVYA_HTML } } })
      if (page === "Sacred Books of the East/Volume 22/Âkârâṅga Sûtra/Book 1/Lecture 1") {
        return json({ parse: { text: { "*": ACARANGA_HTML } } })
      }
    }
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_texts names all four texts with credits and section counts", () => {
  const out = listTexts()
  assert.match(out, /^Jain texts on Wikisource — English translations/m)
  assert.match(out, /dravyasamgraha — Dravyasamgraha/)
  assert.match(out, /Nemicandra, translated by Sarat Chandra Ghoshal \(1917\) · 1 sections/)
  assert.match(out, /acaranga-sutra — Âkârâṅga Sûtra/)
  assert.match(out, /heart-of-jainism — The Heart of Jainism/)
  assert.match(out, /Alice Margaret Sinclair Stevenson \(1915\) · 17 sections/)
  assert.match(out, /outlines-of-jainism — Outlines of Jainism/)
  assert.match(out, /Jagmanderlal Jaini \(1916\) · 15 sections/)
})

test("list_sections lists chapters and rejects unknown texts", () => {
  const heart = listSections({ text: "heart-of-jainism" })
  assert.match(heart, /^The Heart of Jainism — Alice Margaret Sinclair Stevenson \(1915\) — 17 sections$/m)
  assert.match(heart, /^1 — Chapter 1$/m)
  assert.match(heart, /^17 — Appendix$/m)
  const outlines = listSections({ text: "outlines-of-jainism" })
  assert.match(outlines, /^8 — Part 2, Chapter 1$/m)
  assert.match(outlines, /^15 — Bibliographical Note$/m)
  const acaranga = listSections({ text: "acaranga-sutra" })
  assert.match(acaranga, /^1 — Book 1, Lecture 1: Knowledge of the Weapon$/m)
  assert.throws(() => listSections({ text: "bible" }), /Unknown text/)
})

test("get_section reads and cleans Wikisource text", async () => {
  const heart = await getSection({ text: "heart-of-jainism", section: 1 })
  assert.match(heart, /^# The Heart of Jainism — Chapter 1$/m)
  assert.match(heart, /Credit: Alice Margaret Sinclair Stevenson \(1915, Wikisource\)/)
  assert.match(heart, /Source: https:\/\/en\.wikisource\.org\/wiki\/The_Heart_of_Jainism\/Chapter_1/)
  assert.match(heart, /CHAPTER I\n\nJainism is an Indian religion & philosophy\.\n\nIt teaches non-violence\./)
  assert.doesNotMatch(heart, /header data|Licence text|\[1\]|wst-header/)

  const dravya = await getSection({ text: "dravyasamgraha", section: 1 })
  assert.match(dravya, /^# Dravyasamgraha — Dravyasamgraha \(complete text\)$/m)
  assert.match(dravya, /Dravyasaṃgraha text here\./)

  const acaranga = await getSection({ text: "acaranga-sutra", section: 1 })
  assert.match(acaranga, /The first lecture begins\.\nThus I say\./)

  await assert.rejects(() => getSection({ text: "heart-of-jainism", section: 18 }), /between 1 and 17 for heart-of-jainism/)
  await assert.rejects(() => getSection({ text: "heart-of-jainism", section: 0 }), /positive integer/)
  await assert.rejects(() => getSection({ text: "dravyasamgraha", section: 2 }), /between 1 and 1 for dravyasamgraha/)
  await assert.rejects(() => getSection({ text: "heart-of-jainism", section: 17 }), /returned no text/)
})

test("caching and HTTP errors are clear", async () => {
  const first = await getSection({ text: "dravyasamgraha", section: 1 })
  const before = fetchCalls
  const second = await getSection({ text: "dravyasamgraha", section: 1 })
  assert.equal(fetchCalls, before)
  assert.equal(first, second)
  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 500 })
  await assert.rejects(() => getSection({ text: "dravyasamgraha", section: 1 }), /Wikisource responded HTTP 500/)
})

function listTools() {
  return new Promise((resolve, reject) => {
    const child = spawn("node", ["dist/index.js"], { cwd: root, stdio: ["pipe", "pipe", "pipe"] })
    let buf = ""
    let tools = null
    const timer = setTimeout(() => {
      child.kill()
      reject(new Error("server did not answer tools/list within 8s"))
    }, 8000)
    child.stdout.on("data", (chunk) => {
      buf += chunk.toString()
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
        if (msg.id === 2 && msg.result) tools = msg.result.tools
      }
      if (tools) {
        clearTimeout(timer)
        child.kill()
        resolve(tools)
      }
    })
    child.stderr.on("data", () => {})
    child.on("error", reject)
    const send = (o) => child.stdin.write(JSON.stringify(o) + "\n")
    send({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "1.0.0" } } })
    setTimeout(() => send({ jsonrpc: "2.0", method: "notifications/initialized" }), 100)
    setTimeout(() => send({ jsonrpc: "2.0", id: 2, method: "tools/list" }), 200)
  })
}

test("server boots and registers its 3 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 3)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["list_texts", "list_sections", "get_section"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

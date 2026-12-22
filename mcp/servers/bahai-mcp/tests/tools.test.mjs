import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getSection, listSections, listWorks, resetCache, searchWork } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const LONG_A = "a".repeat(4000)
const LONG_B = "b".repeat(4000)
const LONG_C = "c".repeat(4000)

const XHTML = `<!DOCTYPE html><html><head><style>.x{color:red}</style></head><body>
<div class="b"><h1>The Test Work</h1><p class="re">Bahá’u’lláh</p>
<nav class="gc"><ul><li><a href="#a">Preface</a></li><li><a href="#b">Part One</a></li></ul></nav>
<h2><a id="a"></a>Preface</h2><p>In 1953 Shoghi Effendi wrote about the <span>Book &amp; its laws</span>.</p>
<h2>Part One</h2><h3>From the Arabic</h3><p>First paragraph.</p><p>Second paragraph speaks of mercy.</p>
<h2>Empty Section</h2>
<h2>Gleanings</h2><p>– I –</p><p>Gleaning one text.</p><p>– II –</p><p>Gleaning two text.</p>
<h2>Long Section</h2><p>${LONG_A}</p><p>${LONG_B}</p><p>${LONG_C}</p>
</div></body></html>`

const NO_HEADINGS_XHTML = `<html><body><h1>Short Prayer</h1><p>O Thou Whose face is the object of my adoration.</p><p>Second paragraph.</p></body></html>`

let fetchCalls = 0
const seenUrls = []
function stubFetch() {
  fetchCalls = 0
  seenUrls.length = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    seenUrls.push(u)
    const ok = (body) => new Response(body, { status: 200, headers: { "content-type": "application/xhtml+xml" } })
    if (u.endsWith("/bahaullah/kitab-i-aqdas/kitab-i-aqdas.xhtml")) return ok(XHTML)
    if (u.endsWith("/bahaullah/hidden-words/hidden-words.xhtml")) return ok(NO_HEADINGS_XHTML)
    return new Response("not found", { status: 404 })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_works lists all 32 works with authors", () => {
  const out = listWorks()
  assert.match(out, /^Baháʼí Reference Library — 32 works in English$/m)
  assert.match(out, /^kitab-i-aqdas — The Kitáb-i-Aqdas \(Bahá’u’lláh\)$/m)
  assert.match(out, /^hidden-words — The Hidden Words \(Bahá’u’lláh\)$/m)
  assert.match(out, /^some-answered-questions — Some Answered Questions \(‘Abdu’l-Bahá\)$/m)
  assert.match(out, /^bahai-prayers — Bahá’í Prayers /m)
  assert.match(out, /^turning-point — Turning Point \(Universal House of Justice\)$/m)
  assert.equal(out.split("\n").filter((l) => /^[a-z0-9-]+ — /.test(l)).length, 32)
})

test("list_sections builds sections from headings and Gleanings, drops navigation and empty sections", async () => {
  const out = await listSections({ work: "kitab-i-aqdas" })
  assert.match(out, /^The Kitáb-i-Aqdas — Bahá’u’lláh — 6 sections$/m)
  assert.match(out, /^1 — Preface$/m)
  assert.match(out, /^2 — From the Arabic$/m)
  assert.match(out, /^3 — Gleaning I$/m)
  assert.match(out, /^4 — Gleaning II$/m)
  assert.match(out, /^5 — Long Section \(part 1 of 2\)$/m)
  assert.match(out, /^6 — Long Section \(part 2 of 2\)$/m)
  assert.doesNotMatch(out, /Part One|Empty Section/)
  assert.equal(seenUrls[0], "https://www.bahai.org/library/authoritative-texts/bahaullah/kitab-i-aqdas/kitab-i-aqdas.xhtml")

  const noHeadings = await listSections({ work: "hidden-words" })
  assert.match(noHeadings, /^The Hidden Words — Bahá’u’lláh — 1 sections$/m)
  assert.match(noHeadings, /^1 — Full text$/m)

  await assert.rejects(() => listSections({ work: "nope" }), /unknown work "nope"/)
})

test("get_section returns cleaned text with source and validates the section number", async () => {
  const preface = await getSection({ work: "kitab-i-aqdas", section: 1 })
  assert.match(preface, /^# The Kitáb-i-Aqdas — Preface$/m)
  assert.match(preface, /Author: Bahá’u’lláh/)
  assert.match(preface, /Source: https:\/\/www\.bahai\.org\/library\/authoritative-texts\/bahaullah\/kitab-i-aqdas/)
  assert.match(preface, /In 1953 Shoghi Effendi wrote about the Book & its laws\./)
  assert.doesNotMatch(preface, /<a |<p>|\.x\{/)

  const glean = await getSection({ work: "kitab-i-aqdas", section: 3 })
  assert.match(glean, /^# The Kitáb-i-Aqdas — Gleaning I$/m)
  assert.match(glean, /Gleaning one text\./)
  assert.doesNotMatch(glean, /Gleaning two text/)

  const part1 = await getSection({ work: "kitab-i-aqdas", section: 5 })
  assert.match(part1, /^# The Kitáb-i-Aqdas — Long Section \(part 1 of 2\)$/m)
  assert.match(part1, new RegExp(LONG_A + "\\n\\n" + LONG_B))
  assert.doesNotMatch(part1, new RegExp(LONG_C))

  const whole = await getSection({ work: "hidden-words", section: 1 })
  assert.match(whole, /^# The Hidden Words — Full text$/m)
  assert.match(whole, /O Thou Whose face is the object of my adoration\.\n\nSecond paragraph\./)

  await assert.rejects(() => getSection({ work: "kitab-i-aqdas", section: 7 }), /between 1 and 6 for kitab-i-aqdas/)
  await assert.rejects(() => getSection({ work: "kitab-i-aqdas", section: 0 }), /positive integer/)
})

test("search_work finds matching paragraphs with section titles", async () => {
  const out = await searchWork({ work: "kitab-i-aqdas", query: "mercy" })
  assert.match(out, /^Search "mercy" in The Kitáb-i-Aqdas — 1 match$/m)
  assert.match(out, /^1\. \[From the Arabic\] Second paragraph speaks of mercy\.$/m)
  assert.match(out, /Use list_sections with work="kitab-i-aqdas"/)

  const multi = await searchWork({ work: "kitab-i-aqdas", query: "Gleaning", limit: 1 })
  assert.match(multi, /2 matches \(showing 1\)/)

  const none = await searchWork({ work: "kitab-i-aqdas", query: "zzzznotfound" })
  assert.match(none, /^No matches for "zzzznotfound" in The Kitáb-i-Aqdas/)

  await assert.rejects(() => searchWork({ work: "kitab-i-aqdas", query: "  " }), /must not be empty/)
  await assert.rejects(() => searchWork({ work: "kitab-i-aqdas", query: "mercy", limit: 0 }), /between 1 and 20/)
  await assert.rejects(() => searchWork({ work: "nope", query: "mercy" }), /unknown work/)
})

test("caching and HTTP errors are clear", async () => {
  await listSections({ work: "kitab-i-aqdas" })
  await listSections({ work: "kitab-i-aqdas" })
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 503 })
  await assert.rejects(() => listSections({ work: "kitab-i-aqdas" }), /Baháʼí Reference Library responded HTTP 503/)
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

test("server boots and registers its 4 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 4)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["list_works", "list_sections", "get_section", "search_work"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

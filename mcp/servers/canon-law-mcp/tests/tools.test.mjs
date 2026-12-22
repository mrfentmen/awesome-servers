import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getCanon, getCanons, listSections, resetCache, searchCanonLaw } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const INDEX_HTML = `<html><body>
<a name="lib1"></a>
<a href="eng/documents/cic_lib1-cann1-3_en.html">BOOK I. GENERAL NORMS</a>
<a href="eng/documents/cic_lib1-cann1-3_en.html#x"></a>
<a href="eng/documents/cic_lib1-cann4-6_en.html">TITLE I. ECCLESIASTICAL LAWS</a>
<a href="eng/documents/cic_lib2-cann7-9_en.html">PART I. THE CHRISTIAN FAITHFUL</a>
</body></html>`

const PAGE_1_3 = `<html><head><style>.x{color:red}</style></head><body>
<p><a name="c1"></a><b>Can. 1</b> This Code is in force only for the Latin Church.</p>
<p>Second paragraph of canon one.</p>
<p>n Can. 2</p><p>Canons do not abrogate acquired rights.</p>
<p>Can. 3&nbsp; The canons of this Code do not derogate from treaties.</p>
<p>[Earlier version]</p>
<p>Can. 1 This old text must be ignored.</p>
<p>Can. 2 Old text also ignored.</p>
<p>Can. 4 This belongs to the next page.</p>
</body></html>`

const PAGE_4_6 = `<html><body><p>Can. 4 Acquired rights and privileges are retained.<br>Can. 5 Customs contrary to the canons are reprobated.<br>Can. 6 Decrees are not abrogated unless stated.</p></body></html>`

const PAGE_7_9 = `<html><body><p>Can. 7 A law is established by promulgation.<br>Can. 8 Laws take effect after three months.<br>Can. 9 Laws bind the baptized.</p></body></html>`

const PAGES = {
  "https://www.vatican.va/archive/cod-iuris-canonici/eng/documents/cic_lib1-cann1-3_en.html": PAGE_1_3,
  "https://www.vatican.va/archive/cod-iuris-canonici/eng/documents/cic_lib1-cann4-6_en.html": PAGE_4_6,
  "https://www.vatican.va/archive/cod-iuris-canonici/eng/documents/cic_lib2-cann7-9_en.html": PAGE_7_9,
}

let fetchCalls = []
function stubFetch() {
  fetchCalls = []
  globalThis.fetch = async (rawUrl) => {
    const u = String(rawUrl)
    fetchCalls.push(u)
    if (u === "https://www.vatican.va/archive/cod-iuris-canonici/cic_index_en.html") {
      return new Response(INDEX_HTML, { status: 200, headers: { "content-type": "text/html" } })
    }
    if (PAGES[u]) return new Response(PAGES[u], { status: 200, headers: { "content-type": "text/html" } })
    return new Response("missing", { status: 404 })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_sections lists books, ranges and titles", async () => {
  const out = await listSections()
  assert.match(out, /^Code of Canon Law \(1983\) — 2 books · 3 sections · 9 canons/m)
  assert.match(out, /Book 1 — General Norms:/)
  assert.match(out, /  Cann\. 1-3 — BOOK I\. GENERAL NORMS/)
  assert.match(out, /  Cann\. 4-6 — TITLE I\. ECCLESIASTICAL LAWS/)
  assert.match(out, /Book 2 — The People of God:/)
  assert.match(out, /  Cann\. 7-9 — PART I\. THE CHRISTIAN FAITHFUL/)
})

test("get_canon parses HTML, joins paragraphs and drops earlier-version blocks", async () => {
  const one = await getCanon({ number: 1 })
  assert.match(one, /^Canon 1 — Code of Canon Law \(1983\)/m)
  assert.match(one, /Book 1 — General Norms/)
  assert.match(one, /Section: BOOK I\. GENERAL NORMS/)
  assert.match(one, /Source: https:\/\/www\.vatican\.va\/archive\/cod-iuris-canonici\/eng\/documents\/cic_lib1-cann1-3_en\.html/)
  assert.match(one, /Can\. 1 This Code is in force only for the Latin Church\.\nSecond paragraph of canon one\./)
  const three = await getCanon({ number: 3 })
  assert.match(three, /Can\. 3 The canons of this Code do not derogate from treaties\./)
  assert.doesNotMatch(three, /old text|Old text also ignored/)
  const six = await getCanon({ number: 6 })
  assert.match(six, /Can\. 6 Decrees are not abrogated unless stated\./)
  assert.doesNotMatch(six, /Can\. 5/)
  const nine = await getCanon({ number: 9 })
  assert.match(nine, /Can\. 9 Laws bind the baptized\./)
  await assert.rejects(() => getCanon({ number: 0 }), /between 1 and 9/)
  await assert.rejects(() => getCanon({ number: 10 }), /between 1 and 9/)
  await assert.rejects(() => getCanon({ number: 2.5 }), /integer/)
})

test("get_canons spans pages and enforces the range limit", async () => {
  const out = await getCanons({ from: 2, to: 5 })
  assert.match(out, /^Canons 2-5 \(4 canons\) — Code of Canon Law \(1983\)/m)
  assert.match(out, /Can\. 2 Canons do not abrogate acquired rights\./)
  assert.match(out, /Can\. 3 The canons of this Code do not derogate from treaties\./)
  assert.match(out, /Can\. 4 Acquired rights and privileges are retained\./)
  assert.match(out, /Can\. 5 Customs contrary to the canons are reprobated\./)
  assert.match(out, /cic_lib1-cann1-3_en\.html/)
  assert.match(out, /cic_lib1-cann4-6_en\.html/)
  await assert.rejects(() => getCanons({ from: 5, to: 2 }), /from must be less than or equal to to/)
  await assert.rejects(() => getCanons({ from: 1, to: 30 }), /at most 25 canons/)
  await assert.rejects(() => getCanons({ from: 1, to: 10 }), /between 1 and 9/)
})

test("search_canon_law matches, ranks phrases and can narrow to a book", async () => {
  const out = await searchCanonLaw({ query: "acquired rights", limit: 5 })
  assert.match(out, /^Matches for "acquired rights" in the whole Code of Canon Law — showing 2 of 2/m)
  assert.ok(out.indexOf("Can. 2") < out.indexOf("Can. 4"))
  const limited = await searchCanonLaw({ query: "acquired rights", limit: 1 })
  assert.match(limited, /showing 1 of 2/)
  const book = await searchCanonLaw({ query: "laws", book: 2 })
  assert.match(book, /^Matches for "laws" in Book 2 \(The People of God\) — showing 2 of 2/m)
  assert.match(book, /Can\. 8/)
  assert.match(book, /Can\. 9/)
  assert.doesNotMatch(book, /Can\. [1-6] \(/)
  const pageTwo = await searchCanonLaw({ query: "promulgation", book: 2 })
  assert.match(pageTwo, /showing 1 of 1/)
  const none = await searchCanonLaw({ query: "zzzznothing" })
  assert.match(none, /No canons matched "zzzznothing" in the whole Code of Canon Law\./)
  await assert.rejects(() => searchCanonLaw({ query: "a" }), /2 to 80 characters/)
  await assert.rejects(() => searchCanonLaw({ query: "law", book: 3 }), /Book 3 is not in the Code \(books 1-2\)/)
  await assert.rejects(() => searchCanonLaw({ query: "law", limit: 50 }), /between 1 and 20/)
})

test("pages are cached and HTTP errors are clear", async () => {
  await getCanon({ number: 1 })
  await getCanon({ number: 2 })
  await searchCanonLaw({ query: "baptized" })
  const indexCalls = fetchCalls.filter((u) => u.endsWith("cic_index_en.html")).length
  assert.equal(indexCalls, 1)
  const pageCalls = fetchCalls.filter((u) => u.includes("cic_lib")).length
  assert.equal(pageCalls, 3)

  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 500 })
  await assert.rejects(() => listSections(), /Vatican\.va responded HTTP 500/)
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
  for (const required of ["list_sections", "get_canon", "get_canons", "search_canon_law"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  getParagraph,
  getParagraphs,
  getSection,
  listSections,
  parsePage,
  resetCache,
  searchCatechism,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const TOC = `<html><body>
<a href=__P1.HTM>PROLOGUE</a>
<a href=__P2.HTM>I. The life of man - to know and love God</a>
<a href=__P79.HTM>Article 1 THE DECALOGUE</a>
<a href=__P8Z.HTM>Article 2 &quot;PRAYER&quot;</a>
<a href=__PAE.HTM>IN BRIEF</a>
</body></html>`

const PAGES_HTML = {
  "__P2.HTM": `<html><body>
<p class=MsoNormal><b>I. The life of man - to know and love God</b></p>
<p class=MsoNormal>1 God, infinitely perfect and blessed in himself.<font face=Verdana size=2><sup><a name=-7 href=#$7>7</a></sup></font></p>
<p class=MsoNormal>2 God our Saviour desires all men to be saved.</p>
<p class=MsoNormal>3 There is no other name under heaven.</p>
</body></html>`,
  "__P79.HTM": `<html><body>
<p class=MsoNormal>2075 The first paragraph about the commandments.</p>
<p class=MsoNormal><i>2076 By his life and by his preaching Jesus attested to the permanent validity of the Decalogue. 2077 The</i></p>
<p class=MsoNormal><i>gift of the Decalogue is bestowed from within the covenant concluded by God with his people.</i></p>
<p class=MsoNormal>2078 The next paragraph continues the teaching.</p>
</body></html>`,
  "__P8Z.HTM": `<html><body>
<p class=MsoNormal>2559 &quot;Prayer is the raising of one's mind and heart to God.&quot;</p>
</body></html>`,
  "__PAE.HTM": `<html><body>
<p class=MsoNormal><i>2857 In the Our Father, the first three petitions concern the glory of the Father.</i></p>
<p class=MsoNormal><i>2865 The Church blesses and encourages prayer.</i></p>
</body></html>`,
}

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (url) => {
    fetchCalls += 1
    const u = String(url)
    if (u.endsWith("_INDEX.HTM")) return new Response(TOC, { status: 200, headers: { "content-type": "text/html" } })
    const page = Object.keys(PAGES_HTML).find((p) => u.endsWith(p))
    const body = page ? PAGES_HTML[page] : "<html><body><p>no paragraphs</p></body></html>"
    return new Response(body, { status: 200, headers: { "content-type": "text/html" } })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("parsePage strips footnotes and splits the run-on paragraph 2077", () => {
  const parsed = parsePage(PAGES_HTML["__P79.HTM"])
  assert.equal(parsed.get(2076), "By his life and by his preaching Jesus attested to the permanent validity of the Decalogue.")
  assert.equal(
    parsed.get(2077),
    "The gift of the Decalogue is bestowed from within the covenant concluded by God with his people."
  )
  assert.equal(parsed.get(2078), "The next paragraph continues the teaching.")
  const first = parsePage(PAGES_HTML["__P2.HTM"])
  assert.equal(first.get(1), "God, infinitely perfect and blessed in himself.")
  assert.doesNotMatch(first.get(1), /7/)
})

test("get_paragraph returns text with section title and caches pages and TOC", async () => {
  const out = await getParagraph({ number: 1 })
  assert.match(out, /^CCC 1 — I\. The life of man - to know and love God/m)
  assert.match(out, /God, infinitely perfect and blessed in himself\./)
  const before = fetchCalls
  const again = await getParagraph({ number: 1 })
  assert.equal(again, out)
  assert.equal(fetchCalls, before)

  const prayer = await getParagraph({ number: 2559 })
  assert.match(prayer, /^CCC 2559 — Article 2 "PRAYER"/m)
  assert.match(prayer, /"Prayer is the raising of one's mind and heart to God\."/)

  const fixed = await getParagraph({ number: 2077 })
  assert.match(fixed, /^CCC 2077 — Article 1 THE DECALOGUE/m)
  assert.match(fixed, /The gift of the Decalogue is bestowed/)
})

test("get_paragraphs returns a range and validates bounds", async () => {
  const out = await getParagraphs({ start: 1, end: 3 })
  assert.match(out, /^CCC paragraphs 1–3 \(3\)/m)
  assert.match(out, /1\. God, infinitely perfect/)
  assert.match(out, /2\. God our Saviour desires all men to be saved\./)
  assert.match(out, /3\. There is no other name under heaven\./)
  await assert.rejects(() => getParagraphs({ start: 3, end: 1 }), /start must be less than or equal to end/)
  await assert.rejects(() => getParagraphs({ start: 1, end: 52 }), /at most 50/)
  await assert.rejects(() => getParagraph({ number: 0 }), /between 1 and 2865/)
  await assert.rejects(() => getParagraph({ number: 2866 }), /between 1 and 2865/)
})

test("search_catechism searches live pages and caches the crawl", async () => {
  const out = await searchCatechism({ query: "Decalogue", limit: 5 })
  assert.match(out, /^Catechism search — "Decalogue" — 2 matches/m)
  assert.match(out, /- CCC 2076: .*permanent validity of the Decalogue/)
  assert.match(out, /- CCC 2077: The gift of the Decalogue is bestowed/)
  const before = fetchCalls
  const second = await searchCatechism({ query: "Deluge" })
  assert.match(second, /No Catechism paragraphs match "Deluge"\./)
  assert.equal(fetchCalls, before)
  await assert.rejects(() => searchCatechism({ query: "a" }), /at least 2 characters/)
  await assert.rejects(() => searchCatechism({ query: "God", limit: 50 }), /between 1 and 25/)
})

test("list_sections filters the TOC and get_section reads a section or asks for a fuller title", async () => {
  const all = await listSections({ limit: 10 })
  assert.match(all, /^Catechism sections — 5 \(of 5 entries\)/m)
  assert.match(all, /1\. PROLOGUE — front matter/)
  assert.match(all, /2\. I\. The life of man - to know and love God — CCC 1–3/)
  assert.match(all, /4\. Article 2 "PRAYER" — CCC 2558–2565/)

  const filtered = await listSections({ query: "prayer" })
  assert.match(filtered, /^Catechism sections — 1 matching "prayer" \(of 5 entries\)/m)
  assert.match(filtered, /Article 2 "PRAYER" — CCC 2558–2565/)

  const none = await listSections({ query: "zzz" })
  assert.match(none, /No Catechism sections match "zzz"/)

  const section = await getSection({ title: "I. The life of man - to know and love God" })
  assert.match(section, /^CCC section — I\. The life of man - to know and love God/m)
  assert.match(section, /1\. God, infinitely perfect/)
  assert.match(section, /3\. There is no other name under heaven\./)

  const multi = await getSection({ title: "Article" })
  assert.match(multi, /Multiple Catechism sections match "Article" — use a fuller title/)
  assert.match(multi, /- Article 1 THE DECALOGUE \(CCC 2075–2082\)/)

  const front = await getSection({ title: "PROLOGUE" })
  assert.match(front, /has no numbered paragraphs/)

  await assert.rejects(() => getSection({ title: "no such section" }), /No Catechism section matches/)
})

test("HTTP errors are clear and not cached", async () => {
  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 503 })
  await assert.rejects(() => getParagraph({ number: 1 }), /Vatican archive responded HTTP 503/)
  stubFetch()
  const out = await getParagraph({ number: 2 })
  assert.match(out, /God our Saviour desires all men to be saved\./)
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

test("server boots and registers its 5 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 5)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["get_paragraph", "get_paragraphs", "search_catechism", "list_sections", "get_section"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

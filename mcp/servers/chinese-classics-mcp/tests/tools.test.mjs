import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getText, listTexts, resetCache, searchText } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const TAO_META = {
  data: {
    slug: "tao-te-ching",
    title: "The Tao Te Ching",
    translator: "James Legge",
    year: 1891,
    divisionLabel: "chapter",
    unitLabel: "paragraph",
    passageCount: 236,
    divisions: [
      { division: 1, title: null, passageCount: 4 },
      { division: 2, title: null, passageCount: 4 },
      { division: 3, title: null, passageCount: 3 },
    ],
  },
}

const ANALECTS_META = {
  data: {
    slug: "analects",
    title: "The Analects of Confucius",
    translator: "James Legge",
    year: 1861,
    divisionLabel: "book",
    unitLabel: "chapter",
    passageCount: 499,
    divisions: [
      { division: 1, title: "HSIO R", passageCount: 16 },
      { division: 2, title: "WEI CHANG", passageCount: 24 },
    ],
  },
}

const TAO_1 = {
  data: {
    corpus: { slug: "tao-te-ching" },
    passages: [
      { ref: "TTC 1.1", division: 1, divisionTitle: null, text: "The Tao that can be trodden is not the enduring and unchanging Tao." },
      { ref: "TTC 1.2", division: 1, divisionTitle: null, text: "The name that can be named is not the enduring and unchanging name." },
    ],
  },
}

const ANALECTS_1 = {
  data: {
    corpus: { slug: "analects" },
    passages: [
      { ref: "Analects 1.1", division: 1, divisionTitle: "HSIO R", text: "The Master said, 'Is it not pleasant to learn with a constant perseverance and application?'" },
    ],
  },
}

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u.endsWith("/scriptures/tao-te-ching")) return json(TAO_META)
    if (u.endsWith("/scriptures/analects")) return json(ANALECTS_META)
    if (u.endsWith("/scriptures/tao-te-ching/1")) return json(TAO_1)
    if (u.endsWith("/scriptures/analects/1")) return json(ANALECTS_1)
    if (u.includes("/works/search?")) {
      const url = new URL(u)
      const work = url.searchParams.get("work")
      const q = url.searchParams.get("q")
      if (q === "zzzznothing") return json({ data: [], meta: { page: 0, limit: 5, total: 0, totalPages: 0 } })
      if (work === "tao-te-ching") {
        return json({
          data: [{ work: { id: "tao-te-ching", title: "The Tao Te Ching" }, reference: "TTC 8.1", text: "The highest excellence is like (that of) water." }],
          meta: { page: 0, limit: 5, total: 1, totalPages: 1 },
        })
      }
      if (work === "analects") {
        return json({
          data: [{ work: { id: "analects", title: "The Analects of Confucius" }, reference: "Analects 14.42", text: "The philosopher Yu said, 'Water is like the Tao.'" }],
          meta: { page: 0, limit: 5, total: 1, totalPages: 1 },
        })
      }
      return json({ data: [], meta: { page: 0, limit: 5, total: 0, totalPages: 0 } })
    }
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_texts names the four classics and their translators", () => {
  const out = listTexts()
  assert.match(out, /^Taoist and Confucian classics on urantia\.dev — 4 texts/m)
  assert.match(out, /tao-te-ching — The Tao Te Ching/)
  assert.match(out, /analects — The Analects of Confucius/)
  assert.match(out, /chuang-tzu — Chuang Tzu: Mystic, Moralist, and Social Reformer/)
  assert.match(out, /shu-king — The Shû King \(Book of Documents\)/)
  assert.match(out, /James Legge \(1861\)/)
})

test("get_text lists divisions and reads one division", async () => {
  const tao = await getText({ work: "tao-te-ching" })
  assert.match(tao, /^The Tao Te Ching$/m)
  assert.match(tao, /Laozi · James Legge \(1891\)/)
  assert.match(tao, /Divisions: 1–3/)
  const analects = await getText({ work: "analects" })
  assert.match(analects, /1 — HSIO R/)
  assert.match(analects, /2 — WEI CHANG/)
  const chapter = await getText({ work: "tao-te-ching", division: 1 })
  assert.match(chapter, /^# The Tao Te Ching — chapter 1$/m)
  assert.match(chapter, /Translation: James Legge \(1891\)/)
  assert.match(chapter, /TTC 1\.1 The Tao that can be trodden/)
  const book = await getText({ work: "analects", division: 1 })
  assert.match(book, /^# The Analects of Confucius — book 1: HSIO R$/m)
  assert.match(book, /Analects 1\.1 The Master said/)
  await assert.rejects(() => getText({ work: "tao-te-ching", division: 4 }), /between 1 and 3/)
  await assert.rejects(() => getText({ work: "tao-te-ching", division: 0 }), /between 1 and 3/)
  await assert.rejects(() => getText({ work: "bible" }), /Unknown text/)
})

test("search_text searches all four texts by default and one when asked", async () => {
  const all = await searchText({ query: "water", limit: 5 })
  assert.match(all, /^Matches for "water" in the four Chinese classics — showing 2 of 2/m)
  assert.match(all, /- The Tao Te Ching, TTC 8\.1: "The highest excellence/)
  assert.match(all, /- The Analects of Confucius, Analects 14\.42:/)
  assert.equal(fetchCalls, 4)
  resetCache()
  stubFetch()
  const one = await searchText({ query: "water", work: "analects", limit: 3 })
  assert.match(one, /^Matches for "water" in The Analects of Confucius — showing 1 of 1/m)
  assert.equal(fetchCalls, 1)
  const none = await searchText({ query: "zzzznothing" })
  assert.match(none, /No matches for "zzzznothing" in the four Chinese classics/)
  await assert.rejects(() => searchText({ query: "a" }), /2 to 100 characters/)
  await assert.rejects(() => searchText({ query: "water", limit: 50 }), /between 1 and 20/)
  await assert.rejects(() => searchText({ query: "water", work: "nope" }), /Unknown text/)
})

test("caching and HTTP errors are clear", async () => {
  const first = await getText({ work: "tao-te-ching", division: 1 })
  const before = fetchCalls
  const second = await getText({ work: "tao-te-ching", division: 1 })
  assert.equal(fetchCalls, before)
  assert.equal(first, second)
  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 500 })
  await assert.rejects(() => getText({ work: "analects" }), /urantia\.dev responded HTTP 500/)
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
  for (const required of ["list_texts", "get_text", "search_text"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

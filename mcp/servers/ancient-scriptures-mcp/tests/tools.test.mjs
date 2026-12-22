import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getText, listTexts, resetCache, searchText } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const POETIC_META = {
  data: {
    slug: "poetic-edda",
    title: "The Poetic Edda",
    translator: "Henry Adams Bellows",
    year: 1923,
    divisionLabel: "poem",
    unitLabel: "stanza",
    passageCount: 1567,
    divisions: [
      { division: 1, title: "Voluspo", passageCount: 66 },
      { division: 2, title: "Havamal", passageCount: 100 },
    ],
  },
}

const POETIC_1 = {
  data: {
    passages: [
      { ref: "Voluspo 1", division: 1, divisionTitle: "Voluspo", text: "Hearing I ask from the holy races, From Heimdall's sons, both high and low." },
      { ref: "Voluspo 2", division: 1, divisionTitle: "Voluspo", text: "I remember yet the giants of yore." },
    ],
  },
}

const HYMNS_META = {
  data: {
    slug: "homeric-hymns",
    title: "The Homeric Hymns",
    translator: "Hugh G. Evelyn-White",
    year: 1914,
    divisionLabel: "hymn",
    unitLabel: "line",
    divisions: [{ division: 1, title: "To Dionysus", passageCount: 21 }],
  },
}

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u.endsWith("/scriptures/poetic-edda")) return json(POETIC_META)
    if (u.endsWith("/scriptures/homeric-hymns")) return json(HYMNS_META)
    if (u.endsWith("/scriptures/poetic-edda/1")) return json(POETIC_1)
    if (u.endsWith("/scriptures/homeric-hymns/1")) {
      return json({ data: { passages: [{ ref: "Hymn 1.1", division: 1, divisionTitle: "To Dionysus", text: "I will sing of Dionysus." }] } })
    }
    if (u.includes("/works/search?")) {
      const url = new URL(u)
      const work = url.searchParams.get("work")
      const q = url.searchParams.get("q")
      if (q === "zzzznothing") return json({ data: [], meta: { total: 0 } })
      if (work === "poetic-edda") {
        return json({
          data: [{ work: { id: "poetic-edda" }, reference: "Voluspo 1", text: "Hearing I ask from the holy races." }],
          meta: { total: 4 },
        })
      }
      if (work === "homeric-hymns") {
        return json({
          data: [{ work: { id: "homeric-hymns" }, reference: "Hymn 1.1", text: "I will sing of Dionysus." }],
          meta: { total: 1 },
        })
      }
      return json({ data: [], meta: { total: 0 } })
    }
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_texts names all six texts and their translators", () => {
  const out = listTexts()
  assert.match(out, /^Ancient scriptures on urantia\.dev — 6 texts/m)
  assert.match(out, /poetic-edda — The Poetic Edda/)
  assert.match(out, /prose-edda — The Prose Edda/)
  assert.match(out, /book-of-the-dead — The Egyptian Book of the Dead/)
  assert.match(out, /aztec-hymns — Rig Veda Americanus: Aztec Hymns/)
  assert.match(out, /hesiod — Hesiod: Theogony and Works and Days/)
  assert.match(out, /homeric-hymns — The Homeric Hymns/)
  assert.match(out, /Henry Adams Bellows \(1923\)/)
})

test("get_text lists divisions and reads one division", async () => {
  const meta = await getText({ work: "poetic-edda" })
  assert.match(meta, /^The Poetic Edda$/m)
  assert.match(meta, /Old Norse tradition · Henry Adams Bellows \(1923\)/)
  assert.match(meta, /2 poems · 1567 stanzas/)
  assert.match(meta, /1 — Voluspo/)
  assert.match(meta, /2 — Havamal/)
  const poem = await getText({ work: "poetic-edda", division: 1 })
  assert.match(poem, /^# The Poetic Edda — poem 1: Voluspo$/m)
  assert.match(poem, /Translation: Henry Adams Bellows \(1923\)/)
  assert.match(poem, /Voluspo 1 Hearing I ask from the holy races/)
  const hymn = await getText({ work: "homeric-hymns", division: 1 })
  assert.match(hymn, /^# The Homeric Hymns — hymn 1: To Dionysus$/m)
  await assert.rejects(() => getText({ work: "poetic-edda", division: 3 }), /between 1 and 2/)
  await assert.rejects(() => getText({ work: "poetic-edda", division: 0 }), /between 1 and 2/)
  await assert.rejects(() => getText({ work: "bible" }), /Unknown text/)
})

test("search_text searches all six texts by default and one when asked", async () => {
  const all = await searchText({ query: "Dionysus", limit: 5 })
  assert.match(all, /^Matches for "Dionysus" in the ancient scriptures collection — showing 2 of 5/m)
  assert.match(all, /- The Poetic Edda, Voluspo 1: "Hearing I ask/)
  assert.match(all, /- The Homeric Hymns, Hymn 1\.1: "I will sing of Dionysus\."/)
  assert.equal(fetchCalls, 6)
  resetCache()
  stubFetch()
  const one = await searchText({ query: "Dionysus", work: "homeric-hymns", limit: 3 })
  assert.match(one, /^Matches for "Dionysus" in The Homeric Hymns — showing 1 of 1/m)
  assert.equal(fetchCalls, 1)
  const none = await searchText({ query: "zzzznothing" })
  assert.match(none, /No matches for "zzzznothing" in the ancient scriptures collection/)
  await assert.rejects(() => searchText({ query: "a" }), /2 to 100 characters/)
  await assert.rejects(() => searchText({ query: "Odin", limit: 50 }), /between 1 and 20/)
  await assert.rejects(() => searchText({ query: "Odin", work: "nope" }), /Unknown text/)
})

test("caching and HTTP errors are clear", async () => {
  const first = await getText({ work: "poetic-edda", division: 1 })
  const before = fetchCalls
  const second = await getText({ work: "poetic-edda", division: 1 })
  assert.equal(fetchCalls, before)
  assert.equal(first, second)
  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 500 })
  await assert.rejects(() => getText({ work: "poetic-edda" }), /urantia\.dev responded HTTP 500/)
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

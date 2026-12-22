import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getChapter, listBooks, resetCache, searchScriptures } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const CHAPTER_1 = {
  data: {
    passages: [
      { ref: "1 Nephi 1:1", division: 1, divisionTitle: "1 Nephi", subdivision: 1, text: "I, Nephi, having been born of goodly parents, therefore I was taught somewhat in all the learning of my father." },
      { ref: "1 Nephi 1:2", division: 1, divisionTitle: "1 Nephi", subdivision: 1, text: "Yea, I make a record in the language of my father." },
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
    if (u.endsWith("/scriptures/book-of-mormon/1.1")) return json(CHAPTER_1)
    if (u.endsWith("/scriptures/book-of-mormon/9.64")) return json({ status: 404 }, 404)
    if (u.includes("/works/search?")) {
      const url = new URL(u)
      const q = url.searchParams.get("q")
      if (q === "zzzznothing") return json({ data: [], meta: { total: 0 } })
      return json({
        data: [{ work: { id: "book-of-mormon" }, reference: "1 Nephi 1:1", text: "I, Nephi, having been born of goodly parents." }],
        meta: { total: 3 },
      })
    }
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_books lists all 15 books and chapter counts", () => {
  const out = listBooks()
  assert.match(out, /^The Book of Mormon — 15 books, 239 chapters$/m)
  assert.match(out, /^1\. 1 Nephi — 22 chapters$/m)
  assert.match(out, /^4\. Enos — 1 chapter$/m)
  assert.match(out, /^9\. Alma — 63 chapters$/m)
  assert.match(out, /^15\. Moroni — 10 chapters$/m)
})

test("get_chapter reads a chapter and validates book and chapter", async () => {
  const out = await getChapter({ book: 1, chapter: 1 })
  assert.match(out, /^# 1 Nephi 1$/m)
  assert.match(out, /Translation: Joseph Smith \(1830 edition\)/)
  assert.match(out, /1 Nephi 1:1 I, Nephi, having been born of goodly parents/)
  assert.match(out, /1 Nephi 1:2 Yea, I make a record/)
  await assert.rejects(() => getChapter({ book: 16, chapter: 1 }), /between 1 and 15/)
  await assert.rejects(() => getChapter({ book: 4, chapter: 2 }), /between 1 and 1 for Enos/)
  await assert.rejects(() => getChapter({ book: 9, chapter: 64 }), /between 1 and 63 for Alma/)
  await assert.rejects(() => getChapter({ book: 9, chapter: 64.5 }), /between 1 and 63 for Alma/)
})

test("get_chapter caches and reports HTTP errors", async () => {
  await getChapter({ book: 1, chapter: 1 })
  const before = fetchCalls
  await getChapter({ book: 1, chapter: 1 })
  assert.equal(fetchCalls, before)
  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 500 })
  await assert.rejects(() => getChapter({ book: 1, chapter: 1 }), /urantia\.dev responded HTTP 500/)
})

test("search_scriptures returns hits and handles no match and bad input", async () => {
  const out = await searchScriptures({ query: "Nephi", limit: 3 })
  assert.match(out, /^Matches for "Nephi" in The Book of Mormon — showing 1 of 3/m)
  assert.match(out, /- 1 Nephi 1:1: "I, Nephi, having been born of goodly parents\./)
  const none = await searchScriptures({ query: "zzzznothing" })
  assert.match(none, /No matches for "zzzznothing" in The Book of Mormon/)
  await assert.rejects(() => searchScriptures({ query: "a" }), /2 to 100 characters/)
  await assert.rejects(() => searchScriptures({ query: "faith", limit: 100 }), /between 1 and 20/)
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
  for (const required of ["list_books", "get_chapter", "search_scriptures"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

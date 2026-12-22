import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  getHymn,
  hymnOfTheDay,
  listHymnCategories,
  listHymns,
  randomHymn,
  resetCache,
  searchHymns,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const FIXTURE = {
  version: 4,
  lastUpdated: "2025-10-06",
  hymns: [
    {
      id: 1,
      number: "1",
      title: "Amazing Grace",
      category: "Grace",
      lyrics: [
        { verse: 1, content: "Amazing grace! how sweet the sound\nThat saved a wretch like me.", type: "verse" },
        { verse: 2, content: "Through many dangers, toils and snares\nI have already come.", type: "verse" },
      ],
    },
    {
      id: 5,
      number: "5",
      title: "We Praise Thee, O God",
      category: "Praise and Worship",
      lyrics: [
        { verse: 1, content: "We praise Thee, O God,\nFor the Son of Thy love.", type: "verse" },
        { content: "Hallelujah! Thine the glory;\nHallelujah! Amen!", type: "chorus" },
        { verse: 2, content: "We praise Thee, O God,\nFor Thy Spirit of light.", type: "verse" },
      ],
    },
    {
      id: 9,
      number: "9",
      title: "Silent Night",
      category: "Christmas",
      lyrics: [{ verse: 1, content: "Silent night, holy night,\nAll is calm, all is bright.", type: "verse" }],
    },
  ],
}

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async () => {
    fetchCalls += 1
    return new Response(JSON.stringify(FIXTURE), { status: 200, headers: { "content-type": "application/json" } })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_hymns pages through hymns and reports categories", async () => {
  const out = await listHymns({ limit: 2, offset: 0 })
  assert.match(out, /showing 1–2 of 3/)
  assert.match(out, /1\. Hymn 1 — Amazing Grace \[Grace\]/)
  assert.match(out, /2\. Hymn 5 — We Praise Thee, O God \[Praise and Worship\]/)
  assert.doesNotMatch(out, /Silent Night/)
  assert.match(out, /offset=2/)

  const only = await listHymns({ category: "christmas" })
  assert.match(only, /Silent Night/)
  assert.doesNotMatch(only, /Amazing Grace/)

  const none = await listHymns({ category: "Nope" })
  assert.match(none, /No hymns in category "Nope"/)
})

test("hymn data is cached across calls", async () => {
  await listHymns({})
  await listHymnCategories()
  await getHymn("1")
  assert.equal(fetchCalls, 1)
})

test("search_hymns matches titles and lyrics, ignoring case", async () => {
  const byTitle = await searchHymns({ query: "grace" })
  assert.match(byTitle, /Amazing Grace/)
  assert.match(byTitle, /Title|found/)

  const byLyric = await searchHymns({ query: "hallelujah" })
  assert.match(byLyric, /We Praise Thee, O God/)
  assert.match(byLyric, /Hallelujah! Thine the glory/)

  const none = await searchHymns({ query: "zzzznothing" })
  assert.match(none, /No hymns match/)

  await assert.rejects(() => searchHymns({ query: "a" }), /at least 2 characters/)
})

test("get_hymn accepts a number or a title and labels sections", async () => {
  const byNumber = await getHymn("5")
  assert.match(byNumber, /^Hymn 5 — We Praise Thee, O God/m)
  assert.match(byNumber, /\[Verse 1\]/)
  assert.match(byNumber, /\[Chorus\]/)
  assert.match(byNumber, /\[Verse 2\]/)

  const byTitle = await getHymn("silent night")
  assert.match(byTitle, /^Hymn 9 — Silent Night/m)

  const partial = await getHymn("amazing")
  assert.match(partial, /^Hymn 1 — Amazing Grace/m)

  await assert.rejects(() => getHymn("No Such Hymn"), /No hymn found/)
})

test("random_hymn respects category and list_categories counts", async () => {
  const pick = await randomHymn("Christmas")
  assert.match(pick, /Hymn 9 — Silent Night/)
  assert.match(pick, /Random pick/)

  const categories = await listHymnCategories()
  assert.match(categories, /3 categories, 3 hymns/)
  assert.match(categories, /Praise and Worship \(1\)/)
})

test("hymn_of_the_day is deterministic for a date", async () => {
  const a = await hymnOfTheDay("2026-12-22")
  const b = await hymnOfTheDay("2026-12-22")
  assert.equal(a, b)
  assert.match(a, /^Hymn of the day for 2026-12-22/m)
  assert.match(a, /^Hymn \d+ — /m)
  await assert.rejects(() => hymnOfTheDay("2026-02-31"), /not a real calendar day/)
  await assert.rejects(() => hymnOfTheDay("22-12-2026"), /YYYY-MM-DD/)
})

test("fetch failure surfaces as a clear error and is not cached", async () => {
  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 503 })
  await assert.rejects(() => listHymns({}), /Open Hymnal returned HTTP 503/)

  stubFetch()
  const out = await listHymns({})
  assert.match(out, /Amazing Grace/)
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

test("server boots and registers its 6 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 6)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["list_hymns", "search_hymns", "get_hymn", "random_hymn", "list_categories", "hymn_of_the_day"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getDay, getMonth, getReadings, getSaints, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const DAY = {
  year: 2026,
  month: 12,
  day: 21,
  weekday: 1,
  tone: 4,
  titles: ["Monday of the 30th week after Pentecost"],
  summary_title: "Virgin Martyr Juliana and Companions",
  feast_level: 0,
  feast_level_description: "Liturgy",
  fast_level: 5,
  fast_level_desc: "Nativity Fast",
  fast_abstentions: ["meat", "dairy"],
  saints: ["Virgin Martyr Juliana and Companions", "Our Holy Father Peter, Metropolitan of Moscow (1326)"],
  readings: [
    {
      source: "Epistle",
      book: "Apostol",
      display: "Hebrews 8.7-13",
      short_display: "Heb 8.7-13",
      passage: [
        { book: "HEB", chapter: 8, verse: 7, content: "For if that first covenant had been faultless, then should no place have been sought for the second.", paragraph_start: true },
        { book: "HEB", chapter: 8, verse: 8, content: "For finding fault with them, he saith, Behold, the days come." },
      ],
    },
    {
      source: "Gospel",
      book: "Mark",
      display: "Mark 9.42-10.1",
      passage: [{ book: "MRK", chapter: 9, verse: 42, content: "And whosoever shall offend one of these little ones." }],
    },
  ],
  stories: [
    {
      title: "Virgin Martyr Juliana and Companions",
      story: "<p>She was the daughter of a prominent family in Nicomedia.</p><p>She gave her life to Christ &amp; refused the suitor.</p>",
    },
  ],
}

const JULIAN_DAY = {
  ...DAY,
  titles: ["Monday of the 30th week after Pentecost"],
  saints: ["Ven. Patapius of Thebes"],
  stories: [{ title: "Ven. Patapius of Thebes", story: "<p>A hermit of Thebes.</p>" }],
}

const NO_READINGS = { ...DAY, day: 22, weekday: 2, titles: ["Tuesday of the 30th week after Pentecost"], saints: [], readings: [], stories: [] }

let fetchCalls = 0
const seenUrls = []
function stubFetch() {
  fetchCalls = 0
  seenUrls.length = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    seenUrls.push(u)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u === "https://orthocal.info/api/gregorian/") return json(DAY)
    if (u === "https://orthocal.info/api/gregorian/2026/12/21/") return json(DAY)
    if (u === "https://orthocal.info/api/gregorian/2026/12/22/") return json(NO_READINGS)
    if (u === "https://orthocal.info/api/julian/2026/12/21/") return json(JULIAN_DAY)
    if (u === "https://orthocal.info/api/greek/gregorian/2026/12/21/") return json(JULIAN_DAY)
    if (u === "https://orthocal.info/api/gregorian/2026/12/") return json([DAY, NO_READINGS])
    if (u === "https://orthocal.info/api/julian/2026/12/") return json([JULIAN_DAY])
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("get_day shows date, title, feast, fast, saints and reading references", async () => {
  const out = await getDay({})
  assert.match(out, /^Orthodox calendar — Monday, 21 December 2026 \(gregorian\)/m)
  assert.match(out, /^Monday of the 30th week after Pentecost$/m)
  assert.match(out, /Feast: Liturgy \(level 0\)/)
  assert.match(out, /Fast: Nativity Fast — abstain from: meat, dairy/)
  assert.match(out, /Tone: 4/)
  assert.match(out, /- Virgin Martyr Juliana and Companions/)
  assert.match(out, /- Epistle: Hebrews 8\.7-13/)
  assert.match(out, /- Gospel: Mark 9\.42-10\.1/)
  assert.equal(seenUrls[0], "https://orthocal.info/api/gregorian/")

  const julian = await getDay({ date: "2026-12-21", calendar: "julian" })
  assert.match(julian, /\(julian\)$/m)
  assert.match(julian, /- Ven\. Patapius of Thebes/)
  assert.equal(seenUrls[seenUrls.length - 1], "https://orthocal.info/api/julian/2026/12/21/")

  const greek = await getDay({ date: "2026-12-21", calendar: "greek-gregorian" })
  assert.match(greek, /\(greek-gregorian\)/m)
  assert.equal(seenUrls[seenUrls.length - 1], "https://orthocal.info/api/greek/gregorian/2026/12/21/")

  await assert.rejects(() => getDay({ date: "2026-02-31" }), /not a real calendar day/)
  await assert.rejects(() => getDay({ date: "21-12-2026" }), /YYYY-MM-DD/)
  await assert.rejects(() => getDay({ date: "1899-12-31" }), /between 1900-01-01 and 2100-12-31/)
  await assert.rejects(() => getDay({ calendar: "roman" }), /calendar must be one of/)
})

test("get_readings returns verse text for each reading", async () => {
  const out = await getReadings({ date: "2026-12-21" })
  assert.match(out, /^Orthodox readings — Monday, 21 December 2026 \(gregorian\)/m)
  assert.match(out, /^## Epistle — Hebrews 8\.7-13$/m)
  assert.match(out, /8:7 For if that first covenant had been faultless/)
  assert.match(out, /8:8 For finding fault with them/)
  assert.match(out, /^## Gospel — Mark 9\.42-10\.1$/m)
  assert.match(out, /9:42 And whosoever shall offend/)

  const empty = await getDay({ date: "2026-12-22" })
  assert.match(empty, /^Orthodox calendar — Tuesday, 22 December 2026/m)
})

test("get_saints lists saints and strips HTML from their lives", async () => {
  const out = await getSaints({ date: "2026-12-21" })
  assert.match(out, /^Orthodox saints — Monday, 21 December 2026 \(gregorian\)/m)
  assert.match(out, /- Our Holy Father Peter, Metropolitan of Moscow \(1326\)/)
  assert.match(out, /^## Virgin Martyr Juliana and Companions$/m)
  assert.match(out, /She was the daughter of a prominent family in Nicomedia\.\n\nShe gave her life to Christ & refused the suitor\./)
  assert.doesNotMatch(out, /<p>|<\/p>/)
})

test("get_month lists every day with title, fast rule and saints", async () => {
  const out = await getMonth({ year: 2026, month: 12 })
  assert.match(out, /^Orthodox calendar — December 2026 \(gregorian, 2 days\)$/m)
  assert.match(out, /^21 — Monday of the 30th week after Pentecost · fast: Nativity Fast · Virgin Martyr Juliana/m)
  assert.match(out, /^22 — Tuesday of the 30th week after Pentecost · fast: Nativity Fast$/m)
  assert.equal(seenUrls[0], "https://orthocal.info/api/gregorian/2026/12/")

  await assert.rejects(() => getMonth({ year: 2026, month: 13 }), /month must be an integer between 1 and 12/)
  await assert.rejects(() => getMonth({ year: 1800, month: 1 }), /year must be an integer between 1900 and 2100/)
})

test("caching and HTTP errors are clear", async () => {
  await getDay({ date: "2026-12-21" })
  await getDay({ date: "2026-12-21" })
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 500 })
  await assert.rejects(() => getDay({ date: "2026-12-21" }), /orthocal.info responded HTTP 500/)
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
  for (const required of ["get_day", "get_readings", "get_saints", "get_month"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  churchCalendar,
  dailyOffice,
  listTraditions,
  readingsForDate,
  resetCache,
  searchReadings,
  todayReadings,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const FIXTURES = {
  "/readings?date=2026-12-25&tradition=rcl": {
    data: {
      id: "rcl-2026-12-25",
      date: "2026-12-25",
      traditionId: "rcl",
      season: "Christmas",
      year: "B",
      dayName: "Christmas Day",
      liturgicalColor: "white",
      readings: [
        { type: "gospel", citation: "John 1:1-14", text: "", isAlternative: false, office: "sunday" },
        { type: "second", citation: "Hebrews 1:1-4 (5-12)", text: "", isAlternative: true, office: "sunday" },
        { type: "psalm", citation: "Psalm 98", text: "", isAlternative: false, office: "sunday" },
        { type: "first", citation: "Isaiah 52:7-10", text: "", isAlternative: false, office: "sunday" },
      ],
    },
  },
  "/readings/today?tradition=rcl": {
    date: "2026-12-21",
    dayOfWeek: "Monday",
    timeZone: "America/New_York",
    tradition: "rcl",
    dailyOffice: {
      morning: [
        { type: "old_testament", citation: "Isaiah 11:1-9", text: "", isAlternative: false, office: "morning" },
        { type: "morning_psalm", citation: "Psalm 62; Psalm 61", text: "", isAlternative: false, office: "morning" },
      ],
      evening: [{ type: "gospel", citation: "John 5:30-47", text: "", isAlternative: false, office: "evening" }],
    },
    data: {
      id: "bcp-daily-2026-12-21",
      date: "2026-12-21",
      traditionId: "bcp-daily-office",
      season: "Advent",
      year: null,
      dayName: null,
      liturgicalColor: "purple",
      readings: [
        { type: "old_testament", citation: "Isaiah 11:1-9", text: "", isAlternative: false, office: "morning" },
        { type: "evening_psalm", citation: "Psalm 115; Psalm 112", text: "", isAlternative: false, office: "evening" },
      ],
    },
  },
  "/readings/daily-office?date=2026-12-21": {
    data: {
      id: "bcp-daily-2026-12-21",
      date: "2026-12-21",
      season: "Advent",
      liturgicalColor: "purple",
      readings: [
        { type: "old_testament", citation: "Isaiah 11:1-9", office: "morning" },
        { type: "new_testament", citation: "Revelation 20:1-10", office: "morning" },
        { type: "evening_psalm", citation: "Psalm 115; Psalm 112", office: "evening" },
        { type: "gospel", citation: "John 5:30-47", office: "evening" },
      ],
    },
  },
  "/traditions": {
    data: [
      { id: "bcp", name: "BCP Daily Office Lectionary", description: "Book of Common Prayer Daily Office readings." },
      { id: "episcopal", name: "Episcopal Church Lectionary", description: "Episcopal Sunday and daily readings." },
      { id: "rcl", name: "Revised Common Lectionary", description: "Used by many Protestant denominations." },
      { id: "rc", name: "Roman Catholic", description: "Order of Readings for Mass." },
    ],
  },
  "/calendar/current": {
    data: {
      currentSeason: { name: "Advent", color: "purple", startDate: "2026-11-29", endDate: "2026-12-24" },
      currentYear: 2026,
      today: "2026-12-21",
      upcomingSpecialDays: [],
    },
  },
  "/calendar/2026/seasons": {
    data: [
      { name: "Advent", color: "purple", startDate: "2026-11-29", endDate: "2026-12-24", traditionId: "rcl" },
      { name: "Christmas", color: "white", startDate: "2026-12-25", endDate: "2027-01-10", traditionId: "rcl" },
    ],
  },
  "/readings/search?q=psalm&limit=2": {
    data: [
      { date: "2024-12-01", traditionId: "rcl", type: "psalm", citation: "Psalm 25:1-10", dayName: "First Sunday of Advent", season: "Advent" },
      { date: "2024-12-01", traditionId: "rc", type: "psalm", citation: "Psalm 25:4-5, 8-9, 10, 14", dayName: "First Sunday of Advent", season: "Advent" },
    ],
    pagination: { page: 1, limit: 2, total: 5318, totalPages: 2659 },
  },
}

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (url) => {
    fetchCalls += 1
    const u = String(url)
    const path = u.replace("https://lectio-api.org/api/v1", "")
    if (FIXTURES[path]) return new Response(JSON.stringify(FIXTURES[path]), { status: 200, headers: { "content-type": "application/json" } })
    return new Response(JSON.stringify({ error: "not found" }), { status: 404, headers: { "content-type": "application/json" } })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("readings_for_date formats season, year, colour and labelled citations", async () => {
  const out = await readingsForDate({ date: "2026-12-25", tradition: "rcl" })
  assert.match(out, /^Readings — Revised Common Lectionary/m)
  assert.match(out, /Friday, 25 December 2026 — Christmas Day/)
  assert.match(out, /Christmas · Year B · white · Revised Common Lectionary/)
  assert.match(out, /- Gospel: John 1:1-14/)
  assert.match(out, /- Second Reading: Hebrews 1:1-4 \(5-12\) \(alternative\)/)
  assert.match(out, /- First Reading: Isaiah 52:7-10/)
})

test("today_readings includes the Daily Office and handles today's data", async () => {
  const out = await todayReadings({ tradition: "rcl" })
  assert.match(out, /^Today's lectionary — Monday, 21 December 2026 · Revised Common Lectionary \(America\/New_York\)/m)
  assert.match(out, /Advent · purple · BCP Daily Office/)
  assert.match(out, /- Evening Psalm: Psalm 115; Psalm 112/)
  assert.match(out, /Daily Office \(Book of Common Prayer\):/)
  assert.match(out, /Morning Prayer:\n- Old Testament: Isaiah 11:1-9\n- Morning Psalm: Psalm 62; Psalm 61/)
  assert.match(out, /Evening Prayer:\n- Gospel: John 5:30-47/)
})

test("daily_office groups readings into Morning and Evening Prayer", async () => {
  const out = await dailyOffice({ date: "2026-12-21" })
  assert.match(out, /^Daily Office \(Book of Common Prayer\) — Monday, 21 December 2026 · Advent · purple/m)
  assert.match(out, /Morning Prayer:\n- Old Testament: Isaiah 11:1-9\n- New Testament: Revelation 20:1-10/)
  assert.match(out, /Evening Prayer:\n- Evening Psalm: Psalm 115; Psalm 112\n- Gospel: John 5:30-47/)
})

test("list_traditions and church_calendar read the API", async () => {
  const traditions = await listTraditions()
  assert.match(traditions, /Lectionary traditions — 4/)
  assert.match(traditions, /- rcl: Revised Common Lectionary — Used by many Protestant denominations\./)

  const current = await churchCalendar({})
  assert.match(current, /Today: 2026-12-21 · year 2026/)
  assert.match(current, /Season: Advent \(2026-11-29 to 2026-12-24\) · purple/)

  const year = await churchCalendar({ year: 2026 })
  assert.match(year, /Liturgical calendar — 2026 \(RCL seasons, 2\)/)
  assert.match(year, /- Christmas \(2026-12-25 to 2027-01-10\) · white/)
})

test("search_readings shows pagination and validates inputs", async () => {
  const out = await searchReadings({ query: "psalm", limit: 2 })
  assert.match(out, /^Readings matching "psalm" — showing 2 of 5318/m)
  assert.match(out, /- Sunday, 1 December 2024 · First Sunday of Advent · Revised Common Lectionary · Psalm: Psalm 25:1-10 · Advent/)
  await assert.rejects(() => searchReadings({ query: "p" }), /at least 2 characters/)
  await assert.rejects(() => searchReadings({ query: "psalm", limit: 99 }), /between 1 and 25/)
  await assert.rejects(() => readingsForDate({ date: "2026-02-31" }), /not a real calendar day/)
  await assert.rejects(() => readingsForDate({ date: "2026-12-25", tradition: "lutheran" }), /unknown tradition/)
})

test("responses are cached and HTTP errors are clear", async () => {
  await readingsForDate({ date: "2026-12-25", tradition: "rcl" })
  await readingsForDate({ date: "2026-12-25", tradition: "rcl" })
  assert.equal(fetchCalls, 1)
  await assert.rejects(() => readingsForDate({ date: "2026-12-26", tradition: "rcl" }), /HTTP 404: not found/)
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
  for (const required of ["today_readings", "readings_for_date", "daily_office", "list_traditions", "church_calendar", "search_readings"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  calendarMeta,
  englishText,
  formatNanakshahi,
  holidays,
  lookupDate,
  nanakshahiToGregorian,
  today,
  upcomingHolidays,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const PRAKASH = {
  id: "guru-nanak-prakash",
  type: "gurpurab_lunar",
  isGurpurab: true,
  importance: 1,
  name: {
    guru: { en: "Sri Guru Nanak Dev Ji", pa: "ਸ੍ਰੀ ਗੁਰੂ ਨਾਨਕ ਦੇਵ ਜੀ", transliteration: "Sri Guru Nanak Dev Ji" },
    gurpurab: { en: "Prakash Gurpurab", pa: "ਪ੍ਰਕਾਸ਼ ਗੁਰਪੁਰਬ", transliteration: "Prakash Gurpurab" },
  },
  significance: { en: "Celebrates the birth of the founder of Sikhism.", pa: "..." },
  nanakshahi: { day: 9, month: 9, monthName: { en: "Maghar" }, year: 558 },
  gregorian: "2026-11-24",
}

const HISTORICAL = {
  id: "baba-phula-singh-shaheedi",
  type: "historical",
  isGurpurab: false,
  importance: 3,
  name: {
    person: { en: "Baba Phula Singh Ji" },
    event: { en: "Shaheedi Divas" },
  },
  significance: { en: "Honors the Akali leader." },
  nanakshahi: { day: 1, month: 1, monthName: { en: "Chet" }, year: 558 },
  gregorian: "2026-03-14",
}

const TODAY = {
  gregorian: "2026-12-22",
  nanakshahi: { day: 7, month: 10, monthName: { en: "Poh" }, year: 558, yearLabel: "NS 558" },
  holidays: [
    {
      id: "baba-jivan-singh-shaheedi",
      type: "historical",
      isGurpurab: false,
      importance: 3,
      name: { en: "Baba Jivan Singh Ji Shaheedi Divas", pa: "..." },
      significance: { en: "Honors martyrdom and sacrifice.", pa: "..." },
    },
  ],
  isGurpurabToday: false,
  nextGurpurab: {
    gregorian: "2027-01-15",
    nanakshahi: { day: 2, month: 11, year: 558 },
    daysUntil: 24,
    name: { en: "Sri Guru Gobind Singh Ji Prakash Gurpurab", pa: "..." },
  },
}

let lastUrl = ""
function stubFetch(overrides = {}) {
  globalThis.fetch = async (input) => {
    const url = new URL(String(input))
    lastUrl = url.toString()
    const path = url.pathname
    if (overrides[path]) return overrides[path](url)
    if (path === "/v1/today") return new Response(JSON.stringify(TODAY), { status: 200 })
    if (path === "/v1/meta") return new Response(JSON.stringify({ calendar: { loadedThrough: "2027-03-13" } }), { status: 200 })
    if (path === "/v1/date/2026-11-24") {
      return new Response(
        JSON.stringify({
          gregorian: "2026-11-24",
          nanakshahi: { day: 9, month: 9, monthName: { en: "Maghar" }, year: 558, yearLabel: "NS 558" },
          holidays: [PRAKASH],
        }),
        { status: 200 }
      )
    }
    if (path === "/v1/ns/558/9/9") {
      return new Response(
        JSON.stringify({
          gregorian: "2026-11-24",
          nanakshahi: { day: 9, month: 9, monthName: { en: "Maghar" }, year: 558, yearLabel: "NS 558" },
          holidays: [PRAKASH],
        }),
        { status: 200 }
      )
    }
    if (path === "/v1/holidays") {
      return new Response(JSON.stringify({ year: 558, count: 2, holidays: [HISTORICAL, PRAKASH] }), { status: 200 })
    }
    if (path === "/v1/holidays/upcoming") {
      return new Response(
        JSON.stringify({
          from: "2026-12-31",
          limit: 2,
          count: 2,
          holidays: [
            { ...HISTORICAL, name: { en: "Kehar Satwant Shaheedi" } },
            { ...PRAKASH, gregorian: "2027-01-15" },
          ],
        }),
        { status: 200 }
      )
    }
    return new Response(JSON.stringify({ error: true, message: "not found" }), { status: 404 })
  }
}

test.beforeEach(() => stubFetch())

test("englishText flattens all three holiday name shapes", () => {
  assert.equal(englishText({ en: "Plain name", pa: "x" }), "Plain name")
  assert.equal(englishText({ guru: { en: "Sri Guru Nanak Dev Ji" }, gurpurab: { en: "Prakash Gurpurab" } }), "Sri Guru Nanak Dev Ji — Prakash Gurpurab")
  assert.equal(englishText({ person: { en: "Baba Phula Singh Ji" }, event: { en: "Shaheedi Divas" } }), "Baba Phula Singh Ji — Shaheedi Divas")
  assert.equal(formatNanakshahi({ day: 7, month: 10, monthName: { en: "Poh" }, year: 558 }), "7 Poh 558 NS")
  assert.equal(formatNanakshahi({ day: 2, month: 11, year: 558 }), "2/11/558 NS")
})

test("today reports date, holidays and the next Gurpurab", async () => {
  const out = await today()
  assert.match(out, /Gregorian 2026-12-22 · Nanakshahi 7 Poh 558 NS/)
  assert.match(out, /Baba Jivan Singh Ji Shaheedi Divas — historical/)
  assert.match(out, /Next Gurpurab: Sri Guru Gobind Singh Ji Prakash Gurpurab on 2027-01-15 \(in 24 days\)/)
})

test("lookup_date and nanakshahi_to_gregorian resolve the same Gurpurab", async () => {
  const byGregorian = await lookupDate("2026-11-24")
  assert.match(byGregorian, /Gregorian 2026-11-24 · Nanakshahi 9 Maghar 558/)
  assert.match(byGregorian, /Sri Guru Nanak Dev Ji — Prakash Gurpurab — gurpurab_lunar/)
  assert.match(byGregorian, /2026-11-24 · 9 Maghar 558 NS · Gurpurab · importance 1/)

  const byNanakshahi = await nanakshahiToGregorian(558, 9, 9)
  assert.match(byNanakshahi, /Nanakshahi 558\/9\/9/)
  assert.match(byNanakshahi, /Gregorian 2026-11-24/)
  assert.match(lastUrl, /\/v1\/ns\/558\/9\/9$/)

  await assert.rejects(() => lookupDate("24-11-2026"), /today, tomorrow, yesterday, or YYYY-MM-DD/)
  await assert.rejects(() => nanakshahiToGregorian(558, 13, 1), /month must be 1 to 12/)
  await assert.rejects(() => nanakshahiToGregorian(558, 1, 40), /day must be 1 to 31/)
})

test("API error messages are passed through", async () => {
  stubFetch({
    "/v1/date/2026-13-40": () =>
      new Response(JSON.stringify({ error: true, code: "INVALID_DATE", message: "Invalid date. Use YYYY-MM-DD, 'today', 'tomorrow', or 'yesterday'." }), { status: 400 }),
  })
  await assert.rejects(() => lookupDate("2026-13-40"), /Gurpurab API: Invalid date/)
})

test("holidays passes filters to the API and filters by keyword", async () => {
  const out = await holidays({ year: 558, gurupurab: true, guru: 1, limit: 5 })
  assert.match(lastUrl, /\/v1\/holidays\?/)
  assert.match(lastUrl, /year=558/)
  assert.match(lastUrl, /gurupurab=true/)
  assert.match(lastUrl, /guru=1/)
  assert.match(out, /Nanakshahi year 558 — 2 holidays \(filters: gurupurab=true, guru=1\)/)
  assert.match(out, /Baba Phula Singh Ji — Shaheedi Divas/)

  const filtered = await holidays({ year: 558, query: "nanak" })
  assert.match(filtered, /1 holiday \(filters: query="nanak"\) of 2/)
  assert.match(filtered, /Prakash Gurpurab/)
  assert.doesNotMatch(filtered, /Shaheedi Divas/)

  const capped = await holidays({ year: 558, limit: 1 })
  assert.match(capped, /Showing 1 of 2/)

  const empty = await holidays({ year: 558, query: "nothing-like-this" })
  assert.match(empty, /No holidays match/)

  await assert.rejects(() => holidays({ year: 558, type: "nope" }), /type must be one of/)
  await assert.rejects(() => holidays({ year: 558, guru: 12 }), /guru must be 1 to 11/)
})

test("upcoming_holidays uses from and limit parameters", async () => {
  const out = await upcomingHolidays({ from: "2026-12-31", limit: 2 })
  assert.match(lastUrl, /from=2026-12-31/)
  assert.match(lastUrl, /limit=2/)
  assert.match(out, /Upcoming holidays from 2026-12-31 — 2 shown/)
  assert.match(out, /Kehar Satwant Shaheedi/)
  assert.match(out, /Sri Guru Nanak Dev Ji — Prakash Gurpurab/)
  await assert.rejects(() => upcomingHolidays({ from: "31-12-2026" }), /from must be YYYY-MM-DD/)
})

test("calendar_meta reports coverage", async () => {
  const out = await calendarMeta()
  assert.match(out, /loaded through 2027-03-13/)
  assert.match(lastUrl, /\/v1\/meta$/)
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
  for (const required of ["today", "lookup_date", "nanakshahi_to_gregorian", "holidays", "upcoming_holidays", "calendar_meta"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  asmaAlHusna,
  gregorianToHijri,
  hijriMonth,
  hijriToGregorian,
  islamicHolidays,
  qibla,
  resetCache,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

function g(day, monthName, monthNumber, year, weekday) {
  return {
    date: `${String(day).padStart(2, "0")}-${String(monthNumber).padStart(2, "0")}-${year}`,
    day: String(day),
    weekday: { en: weekday },
    month: { number: monthNumber, en: monthName },
    year: String(year),
  }
}

function h(day, monthName, monthNumber, year, days = 30, holidays = []) {
  return {
    date: `${String(day).padStart(2, "0")}-${String(monthNumber).padStart(2, "0")}-${year}`,
    day: String(day),
    weekday: { en: "Al Athnayn" },
    month: { number: monthNumber, en: monthName, days },
    year: String(year),
    designation: { abbreviated: "AH", expanded: "Anno Hegirae" },
    holidays,
    adjustedHolidays: [],
    method: "HJCoSA",
  }
}

const GTOH = {
  code: 200,
  status: "OK",
  data: {
    hijri: h(12, "Rajab", 7, 1448, 30, []),
    gregorian: g(21, "December", 12, 2026, "Monday"),
  },
}

const H2G = {
  "01-01-1448": { code: 200, data: { hijri: h(1, "Muḥarram", 1, 1448), gregorian: g(16, "June", 6, 2026, "Tuesday") } },
  "10-01-1448": { code: 200, data: { hijri: h(10, "Muḥarram", 1, 1448), gregorian: g(25, "June", 6, 2026, "Thursday") } },
  "12-03-1448": { code: 200, data: { hijri: h(12, "Rabīʿ al-Awwal", 3, 1448), gregorian: g(25, "August", 8, 2026, "Tuesday") } },
  "27-07-1448": { code: 200, data: { hijri: h(27, "Rajab", 7, 1448), gregorian: g(5, "January", 1, 2027, "Tuesday") } },
  "01-09-1448": { code: 200, data: { hijri: h(1, "Ramaḍān", 9, 1448), gregorian: g(8, "February", 2, 2027, "Monday") } },
  "27-09-1448": { code: 200, data: { hijri: h(27, "Ramaḍān", 9, 1448), gregorian: g(6, "March", 3, 2027, "Saturday") } },
  "01-10-1448": { code: 200, data: { hijri: h(1, "Shawwāl", 10, 1448, 30, ["Eid-ul-Fitr"]), gregorian: g(9, "March", 3, 2027, "Tuesday") } },
  "09-12-1448": { code: 200, data: { hijri: h(9, "Ḏū al-Ḥijja", 12, 1448), gregorian: g(15, "May", 5, 2027, "Saturday") } },
  "10-12-1448": { code: 200, data: { hijri: h(10, "Ḏū al-Ḥijja", 12, 1448, 30, ["Eid-ul-Adha"]), gregorian: g(16, "May", 5, 2027, "Sunday") } },
}

const HIJRI_MONTH_FIRST = { code: 200, data: { hijri: h(1, "Rajab", 7, 1448, 30), gregorian: g(28, "December", 12, 2026, "Monday") } }
const HIJRI_MONTH_LAST = { code: 200, data: { hijri: h(30, "Rajab", 7, 1448, 30), gregorian: g(26, "January", 1, 2027, "Tuesday") } }

const CAL_DEC = {
  code: 200,
  data: [
    { hijri: h(1, "Rajab", 7, 1448, 30, []), gregorian: g(28, "December", 12, 2026, "Monday") },
    { hijri: h(2, "Rajab", 7, 1448, 30, []), gregorian: g(29, "December", 12, 2026, "Tuesday") },
  ],
}
const CAL_JAN = {
  code: 200,
  data: [
    { hijri: h(5, "Rajab", 7, 1448, 30, []), gregorian: g(1, "January", 1, 2027, "Friday") },
    { hijri: h(30, "Rajab", 7, 1448, 30, []), gregorian: g(26, "January", 1, 2027, "Tuesday") },
  ],
}

const ASMA = {
  code: 200,
  data: [
    { number: 1, name: "الرَّحْمَٰنُ", transliteration: "Ar Rahmaan", en: { meaning: "The Beneficent" } },
    { number: 2, name: "الرَّحِيمُ", transliteration: "Ar Raheem", en: { meaning: "The Merciful" } },
  ],
}

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } })
    if (u.includes("/gToH?")) return json(GTOH)
    if (u.includes("/hToG?date=")) {
      const dmy = u.split("date=")[1]
      if (dmy === "01-07-1448") return json(HIJRI_MONTH_FIRST)
      if (dmy === "30-07-1448") return json(HIJRI_MONTH_LAST)
      return json(H2G[dmy] ?? { code: 200, data: { hijri: h(1, "Muḥarram", 1, 1448), gregorian: g(1, "July", 7, 2026, "Wednesday") } })
    }
    if (u.includes("/gToHCalendar/12/2026")) return json(CAL_DEC)
    if (u.includes("/gToHCalendar/1/2027")) return json(CAL_JAN)
    if (u.includes("/qibla/")) return json({ code: 200, data: { latitude: 51.5074, longitude: -0.1278, direction: 118.98724251452296 } })
    if (u.includes("/asmaAlHusna")) return json(ASMA)
    return json({ code: 404, status: "ERROR", data: "Unknown endpoint" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("gregorian_to_hijri formats both dates and holidays", async () => {
  const out = await gregorianToHijri({ date: "2026-12-21" })
  assert.match(out, /^Hijri date for 2026-12-21/m)
  assert.match(out, /Gregorian: Monday, 21 December 2026/)
  assert.match(out, /Hijri: 12 Rajab 1448 AH \(Al Athnayn\)/)
  assert.match(out, /Holidays \/ observances: none/)
  assert.match(out, /Hijri method: HJCoSA/)
})

test("hijri_to_gregorian converts and validates ranges", async () => {
  const out = await hijriToGregorian({ day: 1, month: 10, year: 1448 })
  assert.match(out, /Gregorian date for 1 10-1448 AH/)
  assert.match(out, /Gregorian: Tuesday, 9 March 2027/)
  assert.match(out, /Hijri: 1 Shawwāl 1448 AH/)
  assert.match(out, /Holidays \/ observances: Eid-ul-Fitr/)
  await assert.rejects(() => hijriToGregorian({ day: 1, month: 13, year: 1448 }), /month must be/)
  await assert.rejects(() => hijriToGregorian({ day: 31, month: 1, year: 1448 }), /day must be/)
})

test("islamic_holidays lists the 9 major holidays sorted by Gregorian date", async () => {
  const out = await islamicHolidays({ year: 1448 })
  assert.match(out, /^Islamic holidays — Hijri year 1448 AH \(9\)/m)
  const lines = out.split("\n").filter((l) => l.startsWith("- "))
  assert.equal(lines.length, 9)
  assert.match(lines[0], /- Islamic New Year \(1 Muḥarram 1448\) — Tuesday, 16 June 2026/)
  assert.match(out, /- Eid al-Fitr \(1 Shawwāl 1448\) — Tuesday, 9 March 2027/)
  assert.match(out, /- Eid al-Adha \(10 Ḏū al-Ḥijja 1448\) — Sunday, 16 May 2027/)
  assert.match(out, /local moon sighting can shift a day/)
})

test("hijri_month lists each day with its Gregorian date", async () => {
  const out = await hijriMonth({ year: 1448, month: 7 })
  assert.match(out, /^Hijri month — Rajab 1448 AH \(4 days\)/m)
  assert.match(out, /Gregorian range: 2026-12-28 to 2027-01-26/)
  assert.match(out, /- 1 Rajab 1448 — Monday, 28 December 2026/)
  assert.match(out, /- 2 Rajab 1448 — Tuesday, 29 December 2026/)
  assert.match(out, /- 30 Rajab 1448 — Tuesday, 26 January 2027/)
})

test("qibla and asma_al_husna format live data", async () => {
  const q = await qibla({ latitude: 51.5074, longitude: -0.1278 })
  assert.match(q, /Qibla direction — 51\.5074, -0\.1278/)
  assert.match(q, /Bearing: 118\.99° from true north \(clockwise\)/)
  await assert.rejects(() => qibla({ latitude: 91, longitude: 0 }), /latitude must be/)

  const one = await asmaAlHusna({ number: 1 })
  assert.match(one, /Name 1: Ar Rahmaan/)
  assert.match(one, /Meaning: The Beneficent/)
  const all = await asmaAlHusna({})
  assert.match(all, /The 99 Names of Allah — 2 names/)
  assert.match(all, /2\. Ar Raheem — The Merciful/)
  await assert.rejects(() => asmaAlHusna({ number: 100 }), /between 1 and 99/)
})

test("validation, caching and HTTP errors behave", async () => {
  await assert.rejects(() => gregorianToHijri({ date: "2026-02-31" }), /real calendar day/)
  await assert.rejects(() => gregorianToHijri({ date: "21-12-2026" }), /YYYY-MM-DD/)
  await gregorianToHijri({ date: "2026-12-21" })
  const before = fetchCalls
  await gregorianToHijri({ date: "2026-12-21" })
  assert.equal(fetchCalls, before)

  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 503 })
  await assert.rejects(() => gregorianToHijri({ date: "2026-12-21" }), /AlAdhan responded HTTP 503/)
})

test("a 429 from AlAdhan is retried after a pause", async () => {
  resetCache()
  let calls = 0
  globalThis.fetch = async () => {
    calls += 1
    const headers = { "content-type": "application/json" }
    if (calls === 1) {
      return new Response(JSON.stringify({ code: 429, status: "ERROR", data: "Too many requests" }), { status: 429, headers })
    }
    return new Response(JSON.stringify(GTOH), { status: 200, headers })
  }
  const out = await gregorianToHijri({ date: "2026-12-21" })
  assert.match(out, /Hijri: 12 Rajab 1448 AH/)
  assert.equal(calls, 2)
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
  for (const required of ["gregorian_to_hijri", "hijri_to_gregorian", "islamic_holidays", "hijri_month", "qibla", "asma_al_husna"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

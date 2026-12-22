import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  holyDays,
  listCalendars,
  liturgicalDay,
  massReadings,
  resetCache,
  traditionalMass,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const DAY = {
  date: "2026-12-21",
  calendar: { id: "us", label: "United States" },
  ordinaryForm: {
    celebration: { id: "advent_december_21", name: "December 21", rank: "WEEKDAY", colors: ["purple"], holyDayOfObligation: false },
    optionalMemorials: [{ id: "peter_canisius_priest", name: "Saint Peter Canisius, Priest and Doctor of the Church", colors: [] }],
    season: "Advent",
    sundayCycle: "B",
    weekdayCycle: 1,
    psalterWeek: 4,
    readingsSource: "proper",
    translation: "World English Bible (Catholic Edition)",
    officialReadings: "https://bible.usccb.org/bible/readings/122126.cfm",
    readings: [
      {
        kind: "first",
        label: "First Reading",
        citation: "Song of Songs 2:8-14",
        alternatives: ["Zephaniah 3:14-18a"],
        universalLectionary: false,
        text: [[{ ref: "2:8", text: "The voice of my beloved! Behold, he comes." }]],
      },
      {
        kind: "psalm",
        label: "Responsorial Psalm",
        citation: "Psalm 33:2-3, 11-12, 20-21",
        alternatives: [],
        universalLectionary: false,
        text: [
          [{ ref: "33:2", text: "Give thanks to the LORD with the lyre." }],
          [{ ref: "33:11", text: "The counsel of the LORD stands fast forever." }],
        ],
      },
      {
        kind: "gospel",
        label: "Gospel",
        citation: "Luke 1:39-45",
        alternatives: [],
        universalLectionary: false,
        text: [[{ ref: "1:39", text: "Mary arose in those days and went into the hill country with haste." }]],
      },
    ],
  },
  missal1962: {
    celebration: { id: "sancti:10-06:3:w", title: "St. Bruno", class: 3, colors: ["w"] },
    commemorations: [],
    masses: [
      {
        title: "St. Bruno",
        titleLatin: "S. Brunonis Confessoris",
        sections: [
          { id: "Introitus", label: "Introit", english: "The mouth of the just man tells of wisdom.", latin: "Os justi meditabitur sapientiam." },
          { id: "Oratio", label: "Collect", english: "O God, who gave Saint Bruno.", latin: "Deus, qui sanctum Brunonem." },
        ],
      },
    ],
  },
}

const ICS = [
  "BEGIN:VCALENDAR",
  "BEGIN:VEVENT",
  "DTSTART;VALUE=DATE:20270101",
  "SUMMARY:The Octave Day of the Nativity: Solemnity of Mary\\, the Holy Mother of God",
  "DESCRIPTION:Solemnity · white · holy day of obligation",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTSTART;VALUE=DATE:20270317",
  "SUMMARY:St. Patrick",
  "DESCRIPTION:Solemnity · white",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTSTART;VALUE=DATE:20261225",
  "SUMMARY:The Nativity of the Lord (Christmas)",
  "DESCRIPTION:Solemnity · white · holy day of obligation",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n")

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (url) => {
    fetchCalls += 1
    const u = String(url)
    if (u.includes(".ics")) return new Response(ICS, { status: 200, headers: { "content-type": "text/calendar" } })
    if (u.includes("2026-13-01") || u.includes("cal=rom")) {
      return new Response(JSON.stringify({ error: "unknown calendar" }), { status: 400, headers: { "content-type": "application/json" } })
    }
    return new Response(JSON.stringify(DAY), { status: 200, headers: { "content-type": "application/json" } })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("mass_readings shows celebration, season, citations, alternatives and scripture text", async () => {
  const out = await massReadings({ date: "2026-12-21", calendar: "us" })
  assert.match(out, /^Mass readings — Monday, 21 December 2026 · United States/m)
  assert.match(out, /Celebration: December 21 \[WEEKDAY · purple\]/)
  assert.match(out, /Season: Advent · Sunday cycle B · Weekday cycle 1 · Psalter week 4/)
  assert.match(out, /Optional memorials: Saint Peter Canisius/)
  assert.match(out, /First Reading — Song of Songs 2:8-14/)
  assert.match(out, /Alternative: Zephaniah 3:14-18a/)
  assert.match(out, /2:8 The voice of my beloved! Behold, he comes\./)
  assert.match(out, /33:11 The counsel of the LORD stands fast forever\./)
  assert.match(out, /Gospel — Luke 1:39-45/)
  assert.match(out, /Official readings: https:\/\/bible\.usccb\.org/)
})

test("mass_readings can omit scripture text and is cached", async () => {
  const plain = await massReadings({ date: "2026-12-21", calendar: "us", includeText: false })
  assert.match(plain, /First Reading — Song of Songs 2:8-14/)
  assert.doesNotMatch(plain, /The voice of my beloved/)
  const again = await massReadings({ date: "2026-12-21", calendar: "us", includeText: false })
  assert.equal(again, plain)
  assert.equal(fetchCalls, 1)
  const full = await massReadings({ date: "2026-12-21", calendar: "us" })
  assert.match(full, /The voice of my beloved/)
  assert.equal(fetchCalls, 2)
})

test("liturgical_day lists rank, optional memorials and 1962 Missal line", async () => {
  const out = await liturgicalDay({ date: "2026-12-21", calendar: "us" })
  assert.match(out, /^Liturgical day — Monday, 21 December 2026 · United States/m)
  assert.match(out, /Rank: WEEKDAY/)
  assert.match(out, /Readings source: proper/)
  assert.match(out, /- First Reading: Song of Songs 2:8-14/)
  assert.match(out, /Optional memorials:\n- Saint Peter Canisius/)
  assert.match(out, /1962 Missal: St\. Bruno · class 3 · w/)
})

test("traditional_mass prints propers in English, with Latin only when asked", async () => {
  const en = await traditionalMass({ date: "2026-10-06" })
  assert.match(en, /^Traditional Latin Mass \(1962 Missal\) — Tuesday, 6 October 2026/m)
  assert.match(en, /Celebration: St\. Bruno · class 3 · w/)
  assert.match(en, /\[Introit\]\nThe mouth of the just man tells of wisdom\./)
  assert.doesNotMatch(en, /Os justi/)

  const both = await traditionalMass({ date: "2026-10-06", includeLatin: true })
  assert.match(both, /Latin: Os justi meditabitur sapientiam\./)
  assert.match(both, /\[Collect\]/)
  assert.equal(fetchCalls, 1)
})

test("holy_days filters the iCal feed by year and sorts by date", async () => {
  const out = await holyDays({ calendar: "us", year: 2027 })
  assert.match(out, /Feasts and holy days of obligation — 2027 · United States \(2\)/)
  assert.match(out, /2027-01-01 · Friday — The Octave Day of the Nativity: Solemnity of Mary, the Holy Mother of God/)
  assert.match(out, /2027-03-17 · Wednesday — St\. Patrick/)
  assert.doesNotMatch(out, /2026-12-25/)
  const none = await holyDays({ calendar: "us", year: 2024 })
  assert.match(none, /No feasts or holy days of obligation found for 2024/)
  await assert.rejects(() => holyDays({ calendar: "us", year: 1800 }), /between 1900 and 2100/)
})

test("validation and fetch errors are clear", async () => {
  await assert.rejects(() => massReadings({ date: "2026-02-31" }), /not a real calendar day|real calendar day/)
  await assert.rejects(() => massReadings({ date: "22-12-2026" }), /YYYY-MM-DD/)
  await assert.rejects(() => massReadings({ date: "2026-12-21", calendar: "rom" }), /unknown calendar/)
  const cal = listCalendars()
  assert.match(cal, /Calendars on The Daily Missal — 8/)
  assert.match(cal, /us — United States/)

  resetCache()
  globalThis.fetch = async () => new Response(JSON.stringify({ error: "date must be YYYY-MM-DD between 1900 and 2100" }), { status: 400 })
  await assert.rejects(() => massReadings({ date: "2026-12-21" }), /The Daily Missal responded HTTP 400: date must be/)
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
  for (const required of ["mass_readings", "liturgical_day", "traditional_mass", "holy_days", "list_calendars"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

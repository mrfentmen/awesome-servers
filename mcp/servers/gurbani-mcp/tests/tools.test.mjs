import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { dailyHukamnama, getAng, getLine, getShabad, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const LINE1 = {
  id: "J92N",
  type: 4,
  shabadid: "DMP",
  gurmukhi: { akhar: "Awid scu jugwid scu ]", unicode: "ਆਦਿ ਸਚੁ ਜੁਗਾਦਿ ਸਚੁ ॥" },
  translation: { english: { default: "True In The Primal Beginning. True Throughout The Ages." } },
  transliteration: { english: { text: "aad sach jugaad sach |" } },
}
const LINE2 = {
  id: "T08D",
  type: 2,
  shabadid: "K96",
  gurmukhi: { unicode: "ਆਸਾ ਮਹਲਾ ੩ ॥" },
  translation: { english: { default: "Aasaa, Third Mehl:" } },
  transliteration: { english: { text: "aasaa mahalaa 3 |" } },
}

const ANG = {
  pageno: 1,
  source: { id: 1, english: "Sri Guru Granth Sahib Ji", length: 1430 },
  count: 2,
  page: [{ line: LINE1 }, { line: LINE2 }],
}

const SHABAD = {
  shabadinfo: {
    shabadid: "K96",
    pageno: 363,
    source: { english: "Sri Guru Granth Sahib Ji" },
    writer: { english: "Guru Amar Das Ji" },
    raag: { english: "Raag Aasaa" },
  },
  shabad: [{ line: LINE2 }],
  error: false,
}

const HUK = {
  date: {
    gregorian: { month: "December", monthno: 12, date: 21, year: 2026, day: "Monday" },
    nanakshahi: { english: { month: "Poh", monthno: 10, date: 8, year: 558, day: "Somvaar" } },
  },
  hukamnamainfo: {
    pageno: 680,
    source: { english: "Sri Guru Granth Sahib Ji" },
    writer: { english: "Guru Arjan Dev Ji" },
    raag: { english: "Raag Dhanaasree" },
  },
  hukamnama: [{ line: LINE2 }],
  error: false,
}

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u.endsWith("/v2/ang/1")) return json(ANG)
    if (u.endsWith("/v2/ang/2/D")) return json({ pageno: 2, source: { english: "Sri Dasam Granth" }, page: [{ line: LINE2 }] })
    if (u.endsWith("/v2/ang/1/D")) return json({ error: { message: "Ang not found" } })
    if (u.endsWith("/v2/ang/9999")) return json({ error: { message: "Ang not found" } })
    if (u.endsWith("/v2/shabad/K96")) return json(SHABAD)
    if (u.endsWith("/v2/shabad/ZZZZ")) return json({ error: { message: "Shabad not found" } })
    if (u.endsWith("/v2/line/T08D")) return json({ line: LINE2 })
    if (u.endsWith("/v2/hukamnama/today")) return json(HUK)
    if (u.endsWith("/v2/hukamnama/2026/12/21")) return json(HUK)
    if (u.endsWith("/v2/hukamnama/2001/12/31")) return json({ error: false, hukamnama: [] })
    return json({ error: { message: "not found" } }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("get_ang shows source, Ang number, Gurmukhi, transliteration and English", async () => {
  const out = await getAng({ ang: 1 })
  assert.match(out, /^Sri Guru Granth Sahib Ji — Ang 1 \(2 lines\)/m)
  assert.match(out, /1\. ਆਦਿ ਸਚੁ ਜੁਗਾਦਿ ਸਚੁ ॥/)
  assert.match(out, /Transliteration: aad sach jugaad sach \|/)
  assert.match(out, /English: True In The Primal Beginning\. True Throughout The Ages\./)
  assert.match(out, /2\. ਆਸਾ ਮਹਲਾ ੩ ॥/)
  const other = await getAng({ ang: 2, source: "D" })
  assert.match(other, /^Sri Dasam Granth — Ang 2/m)
  await assert.rejects(() => getAng({ ang: 0 }), /between 1 and 1430/)
  await assert.rejects(() => getAng({ ang: 1431 }), /between 1 and 1430/)
  await assert.rejects(() => getAng({ ang: 1, source: "X" }), /source must be one of/)
  await assert.rejects(() => getAng({ ang: 9999 }), /between 1 and 1430/)
  await assert.rejects(() => getAng({ ang: 1, source: "D" }), /GurbaniNow error: Ang not found/)
})

test("get_shabad shows shabad info and lines", async () => {
  const out = await getShabad({ shabadId: "K96" })
  assert.match(out, /^Shabad K96 — Ang 363/m)
  assert.match(out, /Guru Amar Das Ji · Raag Aasaa · Sri Guru Granth Sahib Ji/)
  assert.match(out, /1\. ਆਸਾ ਮਹਲਾ ੩ ॥/)
  assert.match(out, /English: Aasaa, Third Mehl:/)
  await assert.rejects(() => getShabad({ shabadId: "ZZZZ" }), /Shabad not found/)
  await assert.rejects(() => getShabad({ shabadId: "bad id!" }), /letters or digits/)
})

test("get_line shows one line with its translation", async () => {
  const out = await getLine({ lineId: "T08D" })
  assert.match(out, /^Line T08D/m)
  assert.match(out, /ਆਸਾ ਮਹਲਾ ੩ ॥/)
  assert.match(out, /Transliteration: aasaa mahalaa 3 \|/)
  assert.match(out, /English: Aasaa, Third Mehl:/)
  await assert.rejects(() => getLine({ lineId: "bad id!" }), /letters or digits/)
})

test("daily_hukamnama shows date, Nanakshahi date, Ang, Guru, Raag and lines", async () => {
  const out = await dailyHukamnama({})
  assert.match(out, /^Hukamnama — Monday, 21 December 2026 \(Poh 8, 558 NS\)/m)
  assert.match(out, /Ang 680 · Guru Arjan Dev Ji · Raag Dhanaasree · Sri Guru Granth Sahib Ji/)
  assert.match(out, /1\. ਆਸਾ ਮਹਲਾ ੩ ॥/)
  const archived = await dailyHukamnama({ date: "2026-12-21" })
  assert.match(archived, /^Hukamnama — Monday, 21 December 2026/m)
  await assert.rejects(() => dailyHukamnama({ date: "2001-12-31" }), /start on 2002-01-01/)
  await assert.rejects(() => dailyHukamnama({ date: "2026-02-31" }), /not a real calendar day/)
  await assert.rejects(() => dailyHukamnama({ date: "21-12-2026" }), /YYYY-MM-DD/)
  await assert.rejects(() => dailyHukamnama({ date: "2001-12-30" }), /start on 2002-01-01/)
})

test("caching and HTTP errors are handled", async () => {
  await getAng({ ang: 1 })
  const before = fetchCalls
  await getAng({ ang: 1 })
  assert.equal(fetchCalls, before)

  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 503 })
  await assert.rejects(() => getShabad({ shabadId: "K96" }), /GurbaniNow responded HTTP 503/)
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
  for (const required of ["get_ang", "get_shabad", "get_line", "daily_hukamnama"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

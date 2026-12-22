import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { dailyHukamnama, getAng, getLine, getShabad, resetCache, searchGurbani } from "../dist/api.js"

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

const SEARCH = {
  resultsInfo: { totalResults: 5262, pageResults: 20, pages: { page: 1, resultsPerPage: 20, totalPages: 527 } },
  verses: [
    {
      verseId: 123,
      shabadId: 456,
      verse: { gurmukhi: "ਹਰਿ ਜਸੁ", unicode: "हरि जसु" },
      translation: { en: { ms: "Praise of the Lord.", bdb: "Other translation", ssk: "Another" } },
      transliteration: { english: "har jas" },
      pageNo: 10,
      lineNo: 3,
      writer: { english: "Guru Nanak Dev Ji" },
      source: { english: "Sri Guru Granth Sahib Ji" },
      raag: { english: "Raag Sri" },
    },
    {
      verseId: 124,
      shabadId: 457,
      verse: { gurmukhi: "ਦੂਜੀ ਪੰਕਤੀ" },
      translation: { en: { bdb: "Second line." } },
      transliteration: { english: "dooji panktee" },
      pageNo: 11,
      lineNo: 1,
      writer: { english: "Guru Nanak Dev Ji" },
      source: { english: "Sri Guru Granth Sahib Ji" },
      raag: { english: "Raag Sri" },
    },
  ],
  error: false,
}

let fetchCalls = 0
let lastSearchUrl = ""
function stubFetch() {
  fetchCalls = 0
  lastSearchUrl = ""
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u.startsWith("https://api.banidb.com/v2/search/")) {
      lastSearchUrl = u
      const query = decodeURIComponent(new URL(u).pathname.split("/").pop() ?? "")
      if (query === "zzzzqqq") {
        return json({ resultsInfo: { totalResults: 0, pageResults: 0, pages: { page: 1, resultsPerPage: 20, totalPages: 0 } }, verses: [], error: false })
      }
      return json(SEARCH)
    }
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

test("search_gurbani searches BaniDB and formats lines", async () => {
  const out = await searchGurbani({ query: "love" })
  assert.match(out, /^Search "love" — English translation word \(5262 results, page 1 of 527\)/m)
  assert.match(out, /1\. ਹਰਿ ਜਸੁ/)
  assert.match(out, /Transliteration: har jas/)
  assert.match(out, /English: Praise of the Lord\./)
  assert.match(out, /Ang 10 · Guru Nanak Dev Ji · Raag Sri · Shabad 456 · Line 3/)
  assert.match(out, /2\. ਦੂਜੀ ਪੰਕਤੀ/)
  assert.match(out, /English: Second line\./)
  assert.match(out, /Ang 11 · Guru Nanak Dev Ji · Raag Sri · Shabad 457 · Line 1/)
  assert.ok(lastSearchUrl.startsWith("https://api.banidb.com/v2/search/love?"))
  assert.ok(lastSearchUrl.includes("searchtype=3"))
  assert.ok(lastSearchUrl.includes("source=G"))
  assert.ok(lastSearchUrl.includes("resultsPerPage=10"))

  const one = await searchGurbani({ query: "love", limit: 1 })
  assert.match(one, /1\. ਹਰਿ ਜਸੁ/)
  assert.doesNotMatch(one, /2\. ਦੂਜੀ ਪੰਕਤੀ/)

  const roman = await searchGurbani({ query: "har", searchType: "transliteration", page: 2, limit: 5 })
  assert.match(roman, /^Search "har" — Romanized Gurmukhi word \(5262 results, page 2 of 527\)/m)
  assert.ok(lastSearchUrl.includes("searchtype=4"))
  assert.ok(lastSearchUrl.includes("page=2"))
  assert.ok(lastSearchUrl.includes("resultsPerPage=5"))
  assert.ok(lastSearchUrl.includes("source=G"))

  const gurmukhi = await searchGurbani({ query: "ਸਤਿਗੁਰ", searchType: "gurmukhi", source: "D" })
  assert.match(gurmukhi, /^Search "ਸਤਿਗੁਰ" — Gurmukhi full word/m)
  assert.ok(lastSearchUrl.includes("searchtype=2"))
  assert.ok(lastSearchUrl.includes("source=D"))

  const ang = await searchGurbani({ query: "1", searchType: "ang" })
  assert.match(ang, /^Search "1" — Ang number/m)
  assert.ok(lastSearchUrl.includes("searchtype=5"))

  const none = await searchGurbani({ query: "zzzzqqq" })
  assert.match(none, /^No Gurbani lines found for "zzzzqqq" \(English translation word\)/)

  await assert.rejects(() => searchGurbani({ query: "  " }), /must not be empty/)
  await assert.rejects(() => searchGurbani({ query: "x".repeat(101) }), /100 characters or fewer/)
  await assert.rejects(() => searchGurbani({ query: "love", searchType: "bogus" }), /search_type must be one of/)
  await assert.rejects(() => searchGurbani({ query: "abc", searchType: "ang" }), /ang search needs a page number/)
  await assert.rejects(() => searchGurbani({ query: "1431", searchType: "ang" }), /between 1 and 1430/)
  await assert.rejects(() => searchGurbani({ query: "love", page: 0 }), /page must be an integer between 1 and 1000/)
  await assert.rejects(() => searchGurbani({ query: "love", limit: 21 }), /limit must be an integer between 1 and 20/)
  await assert.rejects(() => searchGurbani({ query: "love", source: "X" }), /source must be one of/)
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

test("server boots and registers its 5 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 5)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["get_ang", "get_shabad", "get_line", "search_gurbani", "daily_hukamnama"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

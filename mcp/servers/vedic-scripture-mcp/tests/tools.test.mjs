import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  getGitaChapter,
  getGitaVerse,
  getUpanishad,
  listGitaChapters,
  listUpanishads,
  readRigVeda,
  resetCache,
  searchScriptures,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const VERSE_COUNTS = [47, 72, 43, 42, 29, 47, 30, 28, 34, 42, 55, 20, 35, 27, 20, 24, 28, 78]
const HYMN_COUNTS = [191, 43, 62, 58, 87, 75, 104, 103, 114, 191]

const GITA_CHAPTERS = VERSE_COUNTS.map((count, i) => ({
  chapter_number: i + 1,
  verses_count: count,
  name: `अध्याय ${i + 1}`,
  translation: i === 0 ? "Arjuna Visada Yoga" : `Chapter Title ${i + 1}`,
  transliteration: `Chapter ${i + 1}`,
  meaning: { en: i === 0 ? "Arjuna's Dilemma" : `Meaning ${i + 1}` },
  summary: { en: `Summary of chapter ${i + 1}.` },
}))

const GITA_1_1 = {
  chapter: 1,
  verse: 1,
  speaker: "धृतराष्ट्र",
  slok: "धृतराष्ट्र उवाच |\nधर्मक्षेत्रे कुरुक्षेत्रे समवेता युयुत्सवः |",
  iast: "dhṛtarāṣṭra uvāca |\ndharmakṣetre kurukṣetre samavetā yuyutsavaḥ |",
  siva: { author: "Swami Sivananda", et: "Dhritarashtra said: O Sanjaya, gathered on the sacred plain of Kurukshetra..." },
  purohit: { author: "Shri Purohit Swami", et: "Dhritarashtra said: Sanjaya, tell me what happened on the field of Kurukshetra." },
  san: { author: "Sri Aurobindo", et: "Dhritarashtra said: On the field of Kurukshetra, the field of the Kurus..." },
  prabhu: { author: "Swami Prabhupada", et: "Dhritarashtra said: O Sanjaya, after assembling on the holy field of Kurukshetra..." },
}

const UPANISHADS = [
  { id: "isha", title: "Isha Upanishad", name: "ईशोपनिषत्", language: "sa", mantra_count: 18 },
  { id: "kena", title: "Kena Upanishad", name: "केनोपनिषद्", language: "sa", mantra_count: 35 },
]

const RIG_META = {
  data: {
    title: "The Hymns of the Rigveda",
    translator: "Ralph T. H. Griffith",
    year: 1896,
    passageCount: 10505,
    divisions: HYMN_COUNTS.map((hymns, i) => ({
      division: i + 1,
      title: i === 0 ? "Agni" : null,
      firstRef: `RV ${i + 1}.1.1`,
      lastRef: `RV ${i + 1}.${hymns}.16`,
      passageCount: (i + 1) * 100,
    })),
  },
}

const RIG_1_1 = {
  data: {
    passages: [
      { ref: "RV 1.1.1", text: "I laud Agni, the chosen Priest, God, minister of sacrifice." },
      { ref: "RV 1.1.2", text: "Worthy is Agni to be praised by living as by ancient seers." },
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
    if (u === "https://vedicscriptures.github.io/bhagavad-gita/") return json(GITA_CHAPTERS)
    if (u === "https://vedicscriptures.github.io/bhagavad-gita/1/1/") return json(GITA_1_1)
    if (u === "https://vedicscriptures.github.io/upanishads/") return json(UPANISHADS)
    if (u === "https://vedicscriptures.github.io/upanishads/isha/") {
      return json({
        id: "isha",
        title: "Isha Upanishad",
        name: "ईशोपनिषत्",
        veda: "Shukla Yajurveda",
        mantra_count: 18,
        opening_invocation: "ॐ पूर्णमदः पूर्णमिदं पूर्णात् पूर्णमुदच्यते ।",
      })
    }
    if (u === "https://vedicscriptures.github.io/upanishads/isha/1/") {
      return json({
        work: "isha",
        number: 1,
        text: "ॐ ईशा वास्यमिदँ सर्वं यत्किञ्च जगत्यां जगत् ।",
        iast: "oṃ īśā vāsyamidam̐ sarvaṃ yatkiñca jagatyāṃ jagat |",
      })
    }
    if (u === "https://api.urantia.dev/scriptures/rig-veda") return json(RIG_META)
    if (u === "https://api.urantia.dev/scriptures/rig-veda/1.1") return json(RIG_1_1)
    if (u.startsWith("https://api.urantia.dev/works/search?")) {
      const url = new URL(u)
      const work = url.searchParams.get("work")
      const q = url.searchParams.get("q")
      if (q === "zzzznothing") return json({ data: [], meta: { total: 0 } })
      if (work === "rig-veda") {
        return json({
          data: [{ work: { id: "rig-veda", title: "The Hymns of the Rigveda" }, reference: "RV 1.162.5", text: "Invoker, ministering priest, atoner, fire-kindler." }],
          meta: { total: 125 },
        })
      }
      if (work === "bhagavad-gita") {
        return json({
          data: [{ work: { id: "bhagavad-gita", title: "The Bhagavad Gita" }, reference: "BG 4.24", text: "The act of offering is Brahman; the oblation is Brahman." }],
          meta: { total: 7 },
        })
      }
      if (work === "upanishads") {
        return json({
          data: [{ work: { id: "upanishads", title: "The Upanishads" }, reference: "Isha 1", text: "All this is pervaded by the Lord." }],
          meta: { total: 3 },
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

test("list_gita_chapters lists 18 chapters and their verse counts", async () => {
  const out = await listGitaChapters()
  assert.match(out, /^Bhagavad Gita — 18 chapters, 701 verses/m)
  assert.match(out, /^1\. Arjuna Visada Yoga \(Arjuna's Dilemma\) — 47 verses/m)
  assert.match(out, /^2\. Chapter Title 2 \(Meaning 2\) — 72 verses/m)
  assert.match(out, /^18\. Chapter Title 18 \(Meaning 18\) — 78 verses/m)
})

test("get_gita_chapter shows names, verse count and summary", async () => {
  const one = await getGitaChapter({ chapter: 1 })
  assert.match(one, /^# Chapter 1: Arjuna Visada Yoga \(Arjuna's Dilemma\)/m)
  assert.match(one, /47 verses · Sanskrit: अध्याय 1 · IAST: Chapter 1/)
  assert.match(one, /Summary \(English\):\nSummary of chapter 1\./)
  assert.match(one, /get_gita_verse\(\{ chapter: 1, verse: 1 \}\)/)
  await assert.rejects(() => getGitaChapter({ chapter: 19 }), /between 1 and 18/)
  await assert.rejects(() => getGitaChapter({ chapter: 0 }), /between 1 and 18/)
})

test("get_gita_verse shows sloka, IAST and translations and checks verse bounds", async () => {
  const out = await getGitaVerse({ chapter: 1, verse: 1 })
  assert.match(out, /^Bhagavad Gita 1:1 — Chapter 1: Arjuna Visada Yoga/m)
  assert.match(out, /Speaker: धृतराष्ट्र/)
  assert.match(out, /Sanskrit:\nधृतराष्ट्र उवाच \|\nधर्मक्षेत्रे/)
  assert.match(out, /IAST:\ndhṛtarāṣṭra uvāca \|/)
  assert.match(out, /English translations:/)
  assert.match(out, /- Swami Sivananda: Dhritarashtra said/)
  assert.match(out, /- Shri Purohit Swami: Dhritarashtra said/)
  assert.match(out, /- Sri Aurobindo: Dhritarashtra said/)
  assert.match(out, /- Swami Prabhupada: Dhritarashtra said/)
  assert.doesNotMatch(out, /Adi Shankara|Gambirananda/)
  assert.match(out, /Source: https:\/\/vedicscriptures\.github\.io\/bhagavad-gita\/1\/1\//)
  await assert.rejects(() => getGitaVerse({ chapter: 1, verse: 48 }), /between 1 and 47 for chapter 1/)
  await assert.rejects(() => getGitaVerse({ chapter: 1, verse: 0 }), /positive integer/)
  await assert.rejects(() => getGitaVerse({ chapter: 19, verse: 1 }), /between 1 and 18/)
})

test("list_upanishads and get_upanishad read details and mantras", async () => {
  const list = await listUpanishads()
  assert.match(list, /^Upanishads — 2 works/m)
  assert.match(list, /- isha — Isha Upanishad \(18 mantras\)/)
  assert.match(list, /- kena — Kena Upanishad \(35 mantras\)/)
  const detail = await getUpanishad({ work: "isha" })
  assert.match(detail, /^# Isha Upanishad \(ईशोपनिषत्\)/m)
  assert.match(detail, /Id: isha · Veda: Shukla Yajurveda · 18 mantras/)
  assert.match(detail, /Opening invocation:\nॐ पूर्णमदः/)
  const mantra = await getUpanishad({ work: "Isha", mantra: 1 })
  assert.match(mantra, /^Isha Upanishad — Mantra 1/m)
  assert.match(mantra, /Sanskrit:\nॐ ईशा वास्यमिदँ/)
  assert.match(mantra, /IAST:\noṃ īśā vāsyamidam̐/)
  await assert.rejects(() => getUpanishad({ work: "isha", mantra: 19 }), /between 1 and 18 for isha/)
  await assert.rejects(() => getUpanishad({ work: "isha", mantra: 0 }), /between 1 and 18 for isha/)
  await assert.rejects(() => getUpanishad({ work: "zzzz" }), /Unknown Upanishad "zzzz"/)
  await assert.rejects(() => getUpanishad({ work: "ish" }), /Close matches: isha/)
})

test("read_rig_veda lists books, shows a book and reads a hymn", async () => {
  const books = await readRigVeda({})
  assert.match(books, /^The Hymns of the Rigveda — Ralph T\. H\. Griffith \(1896\)/m)
  assert.match(books, /^10 books · 10505 verses/m)
  assert.match(books, /- Book 1: Agni — 191 hymns · RV 1\.1\.1 to RV 1\.1\.191\.16 · 100 verses|^- Book 1: Agni — 191 hymns · RV 1\.1\.1 to RV 1\.191\.16 · 100 verses/m)
  assert.match(books, /^- Book 2 — 43 hymns/m)
  const book = await readRigVeda({ book: 1 })
  assert.match(book, /^The Hymns of the Rigveda — Book 1: Agni/m)
  assert.match(book, /Ralph T\. H\. Griffith \(1896\) · RV 1\.1\.1 to RV 1\.191\.16 · 191 hymns · 100 verses/)
  const hymn = await readRigVeda({ book: 1, hymn: 1 })
  assert.match(hymn, /^# The Hymns of the Rigveda — Book 1: Agni, Hymn 1/m)
  assert.match(hymn, /Translation: Ralph T\. H\. Griffith \(1896\)/)
  assert.match(hymn, /RV 1\.1\.1 I laud Agni, the chosen Priest/)
  assert.match(hymn, /RV 1\.1\.2 Worthy is Agni/)
  await assert.rejects(() => readRigVeda({ hymn: 1 }), /Give a book \(1-10\)/)
  await assert.rejects(() => readRigVeda({ book: 11 }), /between 1 and 10/)
  await assert.rejects(() => readRigVeda({ book: 1, hymn: 192 }), /between 1 and 191 for book 1/)
  await assert.rejects(() => readRigVeda({ book: 2, hymn: 44 }), /between 1 and 43 for book 2/)
})

test("search_scriptures searches one text or all three, and validates input", async () => {
  const one = await searchScriptures({ query: "fire", text: "rig-veda", limit: 2 })
  assert.match(one, /^Matches for "fire" in the Rig Veda — showing 1 of 125/m)
  assert.match(one, /- The Hymns of the Rigveda, RV 1\.162\.5: "Invoker, ministering priest/)
  assert.equal(fetchCalls, 1)
  resetCache()
  stubFetch()
  const all = await searchScriptures({ query: "brahman", limit: 5 })
  assert.match(all, /^Matches for "brahman" in the Hindu scriptures \(Rig Veda, Bhagavad Gita, Upanishads\) — showing 3 of 135/m)
  assert.match(all, /- The Bhagavad Gita, BG 4\.24:/)
  assert.match(all, /- The Upanishads, Isha 1:/)
  assert.equal(fetchCalls, 3)
  const none = await searchScriptures({ query: "zzzznothing" })
  assert.match(none, /No matches for "zzzznothing" in the Hindu scriptures/)
  await assert.rejects(() => searchScriptures({ query: "a" }), /2 to 100 characters/)
  await assert.rejects(() => searchScriptures({ query: "fire", text: "bible" }), /text must be one of/)
  await assert.rejects(() => searchScriptures({ query: "fire", limit: 50 }), /between 1 and 20/)
})

test("cache avoids repeat calls and HTTP errors are clear", async () => {
  await getGitaVerse({ chapter: 1, verse: 1 })
  const calls = fetchCalls
  await getGitaVerse({ chapter: 1, verse: 1 })
  assert.equal(fetchCalls, calls)
  await getUpanishad({ work: "isha" })
  const afterUpanishad = fetchCalls
  assert.equal(afterUpanishad, calls + 2)
  await getUpanishad({ work: "isha" })
  assert.equal(fetchCalls, afterUpanishad)
  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 503 })
  await assert.rejects(() => listGitaChapters(), /vedicscriptures\.github\.io responded HTTP 503/)
  await assert.rejects(() => readRigVeda({}), /urantia\.dev responded HTTP 503/)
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

test("server boots and registers its 7 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 7)
  const names = new Set(tools.map((t) => t.name))
  for (const required of [
    "list_gita_chapters",
    "get_gita_chapter",
    "get_gita_verse",
    "list_upanishads",
    "get_upanishad",
    "read_rig_veda",
    "search_scriptures",
  ]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

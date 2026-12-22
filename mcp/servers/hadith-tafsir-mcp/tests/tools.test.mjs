import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getHadith, getTafsir, listHadithCollections, listTafsirs, resetCache, searchHadith } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const EDITIONS = {
  bukhari: {
    name: "Sahih al Bukhari",
    collection: [
      { name: "ara-bukhari", language: "Arabic" },
      { name: "eng-bukhari", language: "English" },
    ],
  },
  nawawi: {
    name: "Forty Hadith of an-Nawawi",
    collection: [{ name: "eng-nawawi", language: "English" }],
  },
}

const BUKHARI = {
  metadata: { name: "Sahih al Bukhari" },
  hadiths: [
    { hadithnumber: 1, arabicnumber: 1, text: "Narrated 'Umar bin Al-Khattab: The reward of deeds depends upon the intentions." },
    { hadithnumber: 3, arabicnumber: 3, text: "Narrated 'Aisha: The commencement of the Divine Inspiration to Allah's Messenger was in the form of good dreams." },
  ],
}

const NAWAWI = {
  metadata: { name: "Forty Hadith of an-Nawawi" },
  hadiths: [{ hadithnumber: 1, text: "Actions are but by intentions." }],
}

const TAFSIRS = {
  tafsirs: [
    { id: 169, name: "Ibn Kathir (Abridged)", author_name: "Hafiz Ibn Kathir", language_name: "english" },
    { id: 99, name: "Tafsir Arabic", author_name: "Someone", language_name: "arabic" },
  ],
}

const TAFSIR_1_1 = {
  tafsir: {
    resource_id: 169,
    resource_name: "Ibn Kathir (Abridged)",
    text: "<h1>Introduction</h1><p>This Surah is called &quot;Al-Fatihah&quot; &amp; more.</p><p>Second paragraph.</p>",
  },
}

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u.endsWith("/editions.json")) return json(EDITIONS)
    if (u.endsWith("/editions/eng-bukhari.min.json")) return json(BUKHARI)
    if (u.endsWith("/editions/eng-nawawi.min.json")) return json(NAWAWI)
    if (u.endsWith("/resources/tafsirs")) return json(TAFSIRS)
    if (u.endsWith("/tafsirs/169/by_ayah/1:1")) return json(TAFSIR_1_1)
    if (u.endsWith("/tafsirs/169/by_ayah/1:8")) return json({ error: "not found" }, 404)
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_hadith_collections lists English collections", async () => {
  const out = await listHadithCollections()
  assert.match(out, /^Hadith collections on the fawazahmed0 hadith API — 2 English collections/m)
  assert.match(out, /bukhari — Sahih al Bukhari \(English edition: eng-bukhari\)/)
  assert.match(out, /nawawi — Forty Hadith of an-Nawawi \(English edition: eng-nawawi\)/)
})

test("get_hadith reads a hadith, caches the edition, and validates input", async () => {
  const out = await getHadith({ collection: "bukhari", number: 1 })
  assert.match(out, /^# Sahih al Bukhari — Hadith 1$/m)
  assert.match(out, /Collection: bukhari \(eng-bukhari\)/)
  assert.match(out, /The reward of deeds depends upon the intentions\./)
  const before = fetchCalls
  await getHadith({ collection: "bukhari", number: 3 })
  assert.equal(fetchCalls, before)
  await assert.rejects(() => getHadith({ collection: "bukhari", number: 2 }), /was not found in Sahih al Bukhari.*search_hadith/s)
  await assert.rejects(() => getHadith({ collection: "nope", number: 1 }), /Unknown hadith collection.*bukhari, nawawi/s)
  await assert.rejects(() => getHadith({ collection: "bukhari", number: 0 }), /between 1 and 20000/)
  await assert.rejects(() => getHadith({ collection: "bukhari", number: 1.5 }), /between 1 and 20000/)
})

test("search_hadith searches one collection with all query words", async () => {
  const one = await searchHadith({ query: "intentions" })
  assert.match(one, /^Matches for "intentions" in Sahih al Bukhari — showing 1 of 1/m)
  assert.match(one, /- Sahih al Bukhari 1: "Narrated 'Umar.*intentions\."/)
  assert.match(one, /get_hadith: collection="bukhari"/)
  const multi = await searchHadith({ query: "divine inspiration", collection: "bukhari", limit: 5 })
  assert.match(multi, /^Matches for "divine inspiration" in Sahih al Bukhari — showing 1 of 1/m)
  assert.match(multi, /Sahih al Bukhari 3:/)
  const nawawi = await searchHadith({ query: "intentions", collection: "nawawi" })
  assert.match(nawawi, /^Matches for "intentions" in Forty Hadith of an-Nawawi — showing 1 of 1/m)
  const none = await searchHadith({ query: "zzzznothing" })
  assert.match(none, /No matches for "zzzznothing" in Sahih al Bukhari/)
  await assert.rejects(() => searchHadith({ query: "a" }), /2 to 100 characters/)
  await assert.rejects(() => searchHadith({ query: "intentions", limit: 50 }), /between 1 and 20/)
  await assert.rejects(() => searchHadith({ query: "intentions", collection: "nope" }), /Unknown hadith collection/)
})

test("tafsir list filters English and get_tafsir strips HTML", async () => {
  const list = await listTafsirs()
  assert.match(list, /^Quran\.com tafsirs in English — 1 of 2 tafsirs/m)
  assert.match(list, /169 — Ibn Kathir \(Abridged\) by Hafiz Ibn Kathir/)
  assert.doesNotMatch(list, /Tafsir Arabic/)
  const out = await getTafsir({ verse_key: "1:1" })
  assert.match(out, /^# Ibn Kathir \(Abridged\) — Quran 1:1$/m)
  assert.match(out, /Source: https:\/\/api\.quran\.com\/api\/v4\/tafsirs\/169\/by_ayah\/1:1/)
  assert.match(out, /Introduction\n\nThis Surah is called "Al-Fatihah" & more\.\n\nSecond paragraph\./)
  assert.doesNotMatch(out, /<h1>|<p>/)
  await assert.rejects(() => getTafsir({ verse_key: "1-1" }), /must look like surah:ayah/)
  await assert.rejects(() => getTafsir({ verse_key: "115:1" }), /surah must be between 1 and 114/)
  await assert.rejects(() => getTafsir({ verse_key: "2:300" }), /ayah must be between 1 and 286/)
  await assert.rejects(() => getTafsir({ verse_key: "1:8" }), /No tafsir found for Quran 1:8/)
})

test("HTTP errors are clear and cache resets", async () => {
  globalThis.fetch = async () => new Response("nope", { status: 500 })
  await assert.rejects(() => listHadithCollections(), /hadith CDN responded HTTP 500/)
  await assert.rejects(() => listTafsirs(), /quran\.com responded HTTP 500/)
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
  for (const required of ["list_hadith_collections", "get_hadith", "search_hadith", "list_tafsirs", "get_tafsir"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

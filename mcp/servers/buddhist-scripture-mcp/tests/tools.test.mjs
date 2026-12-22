import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  getDhammapadaChapter,
  getSutta,
  listCollections,
  listDhammapadaChapters,
  listSuttas,
  resetCache,
  searchDhammapada,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const DHP_META = {
  data: {
    slug: "dhammapada",
    title: "The Dhammapada",
    translator: "F. Max Müller",
    year: 1881,
    divisionLabel: "chapter",
    unitLabel: "verse",
    passageCount: 414,
    divisions: [
      { division: 1, title: "The Twin Verses", passageCount: 20 },
      { division: 2, title: "On Earnestness", passageCount: 12 },
    ],
  },
}

const DHP_1 = {
  data: {
    passages: [
      { ref: "Dhp 1", division: 1, divisionTitle: "The Twin Verses", text: "All that we are is the result of what we have thought." },
      { ref: "Dhp 2", division: 1, divisionTitle: "The Twin Verses", text: "All that we are is the result of what we have thought, it is founded on our thoughts." },
    ],
  },
}

const DN_PLEX = [
  { uid: "dn", acronym: "DN", type: "root", translated_title: "Long Discourses" },
  { uid: "dn-silakkhandhavagga", acronym: null, type: "branch", translated_title: "The Chapter on Ethics" },
  { uid: "dn1", acronym: "DN 1", type: "leaf", translated_title: "The Prime Net" },
  { uid: "dn2", acronym: "DN 2", type: "leaf", translated_title: "The Fruits of the Ascetic Life" },
]

const DN1_INFO = {
  suttaplex: { uid: "dn1", acronym: "DN 1", translated_title: "The Prime Net" },
  translation: { title: "The Prime Net", author: "Bhikkhu Sujato" },
}

const DN1_BILARA = {
  keys_order: ["dn1:0.1", "dn1:0.2", "dn1:1.1", "dn1:1.2", "dn1:2.1", "dn1:2.2"],
  translation_text: {
    "dn1:0.1": "Long Discourses 1 ",
    "dn1:0.2": "The Prime Net ",
    "dn1:1.1": "So I have heard. ",
    "dn1:1.2": "At one time the Buddha was traveling along the road between Rājagaha and Nālandā. ",
    "dn1:2.1": "Now at that time a wanderer named Suppiya was also traveling. ",
    "dn1:2.2": "He spoke in praise of the Buddha. ",
  },
}

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u.endsWith("/scriptures/dhammapada")) return json(DHP_META)
    if (u.endsWith("/scriptures/dhammapada/1")) return json(DHP_1)
    if (u.includes("/works/search?")) {
      const url = new URL(u)
      const q = url.searchParams.get("q")
      if (q === "zzzznothing") return json({ data: [], meta: { total: 0 } })
      return json({
        data: [{ work: { id: "dhammapada" }, reference: "Dhp 222", text: "Let a man overcome anger by love, let him overcome evil by good." }],
        meta: { total: 9 },
      })
    }
    if (u.endsWith("/api/suttaplex/dn?lang=en")) return json(DN_PLEX)
    if (u.endsWith("/api/suttas/dn1?lang=en")) return json(DN1_INFO)
    if (u.endsWith("/api/bilarasuttas/dn1/sujato?lang=en")) return json(DN1_BILARA)
    if (u.endsWith("/api/bilarasuttas/zzz99/sujato?lang=en")) return json({ msg: "Not Found" })
    if (u.endsWith("/api/suttas/zzz99?lang=en")) return json({ suttaplex: { uid: null } })
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_collections names the six collections", () => {
  const out = listCollections()
  assert.match(out, /^SuttaCentral collections/m)
  assert.match(out, /dn — Dīgha Nikāya: Long Discourses/)
  assert.match(out, /mn — Majjhima Nikāya: Middle Discourses/)
  assert.match(out, /kn — Khuddaka Nikāya: Minor Collection/)
  assert.match(out, /dhp — Dhammapada/)
})

test("list_suttas lists leaf suttas and supports paging", async () => {
  const out = await listSuttas({ collection: "dn" })
  assert.match(out, /Dīgha Nikāya \(dn\) — Long Discourses\. 2 suttas\. Showing 1–2\./)
  assert.match(out, /dn1 — DN 1 — The Prime Net/)
  assert.match(out, /dn2 — DN 2 — The Fruits of the Ascetic Life/)
  assert.doesNotMatch(out, /dn-silakkhandhavagga/)
  resetCache()
  stubFetch()
  const paged = await listSuttas({ collection: "dn", limit: 1, offset: 1 })
  assert.match(paged, /Showing 2–2\./)
  assert.match(paged, /dn2 — DN 2/)
  assert.doesNotMatch(paged, /dn1 — DN 1/)
  const past = await listSuttas({ collection: "dn", offset: 5 })
  assert.match(past, /No suttas at offset 5/)
  await assert.rejects(() => listSuttas({ collection: "xx" }), /Unknown collection/)
  await assert.rejects(() => listSuttas({ collection: "dn", limit: 500 }), /between 1 and 100/)
  await assert.rejects(() => listSuttas({ collection: "dn", offset: -1 }), /offset must be 0 or more/)
})

test("get_sutta joins headings and paragraphs from SuttaCentral", async () => {
  const out = await getSutta({ uid: "DN1" })
  assert.match(out, /^# DN 1 — The Prime Net$/m)
  assert.match(out, /Translation: Bhikkhu Sujato \(SuttaCentral\)/)
  assert.match(out, /Source: https:\/\/suttacentral\.net\/dn1\/en\/sujato/)
  assert.match(out, /Long Discourses 1\n\nThe Prime Net\n\nSo I have heard\. At one time the Buddha/)
  assert.match(out, /\n\nNow at that time a wanderer named Suppiya/)
  await assert.rejects(() => getSutta({ uid: "zzz99" }), /was not found on SuttaCentral/)
  await assert.rejects(() => getSutta({ uid: "../evil" }), /must be a SuttaCentral sutta id/)
  await assert.rejects(() => getSutta({ uid: "a" }), /must be a SuttaCentral sutta id/)
})

test("Dhammapada chapters and search work with validation and caching", async () => {
  const list = await listDhammapadaChapters()
  assert.match(list, /^The Dhammapada — F\. Max Müller \(1881\)$/m)
  assert.match(list, /2 chapters · 414 verses/)
  assert.match(list, /1 — The Twin Verses/)
  const chapter = await getDhammapadaChapter({ chapter: 1 })
  assert.match(chapter, /^# The Dhammapada — chapter 1: The Twin Verses$/m)
  assert.match(chapter, /Translation: F\. Max Müller \(1881\)/)
  assert.match(chapter, /Dhp 1 All that we are is the result of what we have thought\./)
  await assert.rejects(() => getDhammapadaChapter({ chapter: 3 }), /between 1 and 2/)
  await assert.rejects(() => getDhammapadaChapter({ chapter: 0 }), /between 1 and 2/)
  const before = fetchCalls
  await getDhammapadaChapter({ chapter: 1 })
  assert.equal(fetchCalls, before)
  const search = await searchDhammapada({ query: "anger", limit: 3 })
  assert.match(search, /^Matches for "anger" in The Dhammapada — showing 1 of 9/m)
  assert.match(search, /- Dhp 222: "Let a man overcome anger by love/)
  const none = await searchDhammapada({ query: "zzzznothing" })
  assert.match(none, /No matches for "zzzznothing" in The Dhammapada/)
  await assert.rejects(() => searchDhammapada({ query: "a" }), /2 to 100 characters/)
  await assert.rejects(() => searchDhammapada({ query: "anger", limit: 50 }), /between 1 and 20/)
})

test("HTTP errors are clear", async () => {
  globalThis.fetch = async () => new Response("nope", { status: 500 })
  await assert.rejects(() => listDhammapadaChapters(), /urantia\.dev responded HTTP 500/)
  await assert.rejects(() => listSuttas({ collection: "dn" }), /SuttaCentral responded HTTP 500/)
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
  for (const required of [
    "list_collections",
    "list_suttas",
    "get_sutta",
    "list_dhammapada_chapters",
    "get_dhammapada_chapter",
    "search_dhammapada",
  ]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { findShrines, getText, listTexts, resetCache, searchShrines, searchText } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const KOJIKI_META = {
  data: {
    slug: "kojiki",
    title: "Kojiki: Records of Ancient Matters",
    passageCount: 291,
    divisions: [
      { division: 1, title: "The Beginning of Heaven and Earth", passageCount: 1 },
      { division: 2, title: "The Seven Divine Generations", passageCount: 1 },
      { division: 3, title: "The Island of Onogoro", passageCount: 1 },
    ],
  },
}

const KOJIKI_1 = {
  data: {
    passages: [
      {
        ref: "Kojiki 1.1",
        division: 1,
        divisionTitle: "The Beginning of Heaven and Earth",
        text: "The names of the Deities that were born in the Plain of High Heaven when the Heaven and Earth began were the Deity Master-of-the-August-Centre-of-Heaven.",
      },
    ],
  },
}

const ORACLES = {
  data: {
    passages: [
      { ref: "Oracle 1", text: "The first oracle text." },
      { ref: "Oracle 2", text: "The second oracle text." },
    ],
  },
}

const OVERPASS = {
  elements: [
    { type: "node", id: 2, lat: 34.98, lon: 135.78, tags: { name: "Far Shrine", religion: "shinto", "addr:city": "Kyoto" } },
    {
      type: "way",
      id: 1,
      center: { lat: 34.9675, lon: 135.7729 },
      tags: { name: "Fushimi Inari Taisha", name_en: "Fushimi Inari", website: "https://example.org" },
    },
  ],
}

const NOMINATIM = [
  { display_name: "Fushimi Inari Taisha, Kyoto, Japan", name: "Fushimi Inari Taisha", lat: "34.9671", lon: "135.7727" },
]

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl, init) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u.startsWith("https://overpass.")) {
      assert.match(String(init?.body ?? ""), /religion/)
      return json(OVERPASS)
    }
    if (u.startsWith("https://nominatim.openstreetmap.org/search")) {
      if (u.includes("nowhere")) return json([])
      return json(NOMINATIM)
    }
    if (u.endsWith("/scriptures/kojiki")) return json(KOJIKI_META)
    if (u.endsWith("/scriptures/kojiki/1")) return json(KOJIKI_1)
    if (u.endsWith("/scriptures/shinto-oracles/1")) return json(ORACLES)
    if (u.includes("/works/search?")) {
      const url = new URL(u)
      const work = url.searchParams.get("work")
      const q = url.searchParams.get("q")
      if (q === "zzzznothing") return json({ data: [], meta: { total: 0 } })
      if (work === "kojiki") {
        return json({
          data: [{ work: { id: "kojiki" }, reference: "Kojiki 1.1", text: "The names of the Deities that were born in the Plain of High Heaven." }],
          meta: { total: 1 },
        })
      }
      if (work === "shinto-oracles") {
        return json({ data: [{ work: { id: "shinto-oracles" }, reference: "Oracle 1", text: "The first oracle text." }], meta: { total: 1 } })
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

test("list_texts names the Kojiki and Shinto Oracles", () => {
  const out = listTexts()
  assert.match(out, /^Shinto texts on urantia\.dev — 2 texts/m)
  assert.match(out, /kojiki — Kojiki: Records of Ancient Matters/)
  assert.match(out, /Basil Hall Chamberlain \(1882\)/)
  assert.match(out, /shinto-oracles — Shinto Oracles/)
  assert.match(out, /W\. G\. Aston \(1905\)/)
})

test("get_text lists Kojiki sections and reads one, and returns the oracles", async () => {
  const index = await getText({ work: "kojiki" })
  assert.match(index, /^Kojiki: Records of Ancient Matters$/m)
  assert.match(index, /1 — The Beginning of Heaven and Earth/)
  assert.match(index, /3 — The Island of Onogoro/)
  assert.match(index, /1-180/)

  const section = await getText({ work: "kojiki", division: 1 })
  assert.match(section, /^# Kojiki: Records of Ancient Matters — section 1: The Beginning of Heaven and Earth/m)
  assert.match(section, /Translation: Basil Hall Chamberlain \(1882\)/)
  assert.match(section, /Kojiki 1\.1 The names of the Deities/)
  await assert.rejects(() => getText({ work: "kojiki", division: 4 }), /between 1 and 3/)
  await assert.rejects(() => getText({ work: "nope" }), /Unknown text/)

  const oracles = await getText({ work: "shinto-oracles" })
  assert.match(oracles, /^# Shinto Oracles$/m)
  assert.match(oracles, /Oracle 1 The first oracle text\./)
  assert.match(oracles, /Oracle 2 The second oracle text\./)
  await assert.rejects(() => getText({ work: "shinto-oracles", division: 2 }), /1 collection/)
})

test("search_text searches both texts or one text", async () => {
  const both = await searchText({ query: "heaven" })
  assert.match(both, /^Matches for "heaven" in the Kojiki and Shinto Oracles — showing 2 of 2/m)
  assert.match(both, /- Kojiki: Records of Ancient Matters, Kojiki 1\.1:/)
  assert.match(both, /- Shinto Oracles, Oracle 1:/)
  assert.equal(fetchCalls, 2)
  resetCache()
  stubFetch()
  const one = await searchText({ query: "heaven", work: "kojiki", limit: 1 })
  assert.match(one, /^Matches for "heaven" in Kojiki: Records of Ancient Matters — showing 1 of 1/m)
  assert.equal(fetchCalls, 1)
  const none = await searchText({ query: "zzzznothing" })
  assert.match(none, /No matches for "zzzznothing"/)
  await assert.rejects(() => searchText({ query: "a" }), /2 to 100 characters/)
  await assert.rejects(() => searchText({ query: "heaven", limit: 99 }), /between 1 and 20/)
})

test("find_shrines sorts nearby shrines by distance and validates input", async () => {
  const out = await findShrines({ lat: 34.9671, lon: 135.7727, radius_m: 1500, limit: 5 })
  assert.match(out, /^Shinto shrines within 1500 m of 34\.9671, 135\.7727 — 2 mapped, showing 2 nearest/m)
  assert.match(out, /1\. Fushimi Inari Taisha — \d+ m/)
  assert.match(out, /Website: https:\/\/example\.org/)
  assert.match(out, /https:\/\/www\.openstreetmap\.org\/way\/1/)
  assert.match(out, /2\. Far Shrine — \d+ m/)
  assert.match(out, /Address: Kyoto/)
  assert.match(out, /OpenStreetMap contributors \(ODbL\)/)
  assert.ok(out.indexOf("Fushimi Inari Taisha") < out.indexOf("Far Shrine"))
  await assert.rejects(() => findShrines({ lat: 91, lon: 0 }), /lat must be between -90 and 90/)
  await assert.rejects(() => findShrines({ lat: 0, lon: 181 }), /lon must be between -180 and 180/)
  await assert.rejects(() => findShrines({ lat: 0, lon: 0, radius_m: 10 }), /radius_m must be between 50 and 10000/)
})

test("search_shrines geocodes a place and reports missing places", async () => {
  const out = await searchShrines({ place: "Fushimi Inari, Kyoto", radius_m: 1500, limit: 5 })
  assert.match(out, /^Around Fushimi Inari Taisha, Kyoto, Japan \(34\.96710, 135\.77270\)/m)
  assert.match(out, /Shinto shrines within 1500 m/)
  assert.match(out, /Fushimi Inari Taisha/)
  const none = await searchShrines({ place: "nowhere at all" })
  assert.match(none, /^No place found for "nowhere at all"\./)
  await assert.rejects(() => searchShrines({ place: "x" }), /2 to 120 characters/)
})

test("caching, mirror fallback and HTTP errors work", async () => {
  await getText({ work: "shinto-oracles" })
  const before = fetchCalls
  await getText({ work: "shinto-oracles" })
  assert.equal(fetchCalls, before)

  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 500 })
  await assert.rejects(() => getText({ work: "kojiki" }), /urantia\.dev responded HTTP 500/)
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
  for (const required of ["list_texts", "get_text", "search_text", "find_shrines", "search_shrines"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

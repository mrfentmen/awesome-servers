import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getHexagram, listHexagrams, resetCache, searchHexagrams } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

function filler(i) {
  return {
    number: i,
    name: `Hexagram ${i}`,
    chinese: "字",
    pinyin: `hex${i}`,
    symbol: "䷀",
    binary: "111111",
    upper: "Heaven",
    lower: "Earth",
    judgment: `Judgment text for hexagram ${i}.`,
    image: `Image text for hexagram ${i}.`,
    lines: [{ position: 1, text: `Line one text for hexagram ${i}.` }],
  }
}

const HEXAGRAMS = Array.from({ length: 64 }, (_, i) => filler(i + 1))
HEXAGRAMS[0] = {
  number: 1,
  name: "The Creative",
  chinese: "乾",
  pinyin: "qián",
  symbol: "䷀",
  binary: "111111",
  upper: "Heaven",
  lower: "Heaven",
  judgment: "This hexagram represents what is great and originating, penetrating, advantageous, correct and firm.",
  image: "Heaven, in its motion, gives the idea of strength. The superior man nerves himself to ceaseless activity.",
  lines: [
    { position: 1, text: "Nine at the beginning: The dragon lies hidden in the deep. It is not the time for active doing." },
    { position: 2, text: "Nine in the second place: The dragon appears in the field." },
  ],
  commentary: "When all six lines are nines: If the host of dragons were to appear, it would be a sign of good fortune.",
}
HEXAGRAMS[63] = {
  number: 64,
  name: "Before Completion",
  chinese: "未濟",
  pinyin: "wèi jì",
  symbol: "䷿",
  binary: "010101",
  upper: "Fire",
  lower: "Water",
  judgment: "The state before completion intimates progress and success. We see a young fox that has nearly crossed the stream.",
  image: "Fire over water forms the idea of things not yet completed.",
  lines: [{ position: 1, text: "The first SIX, divided, shows its subject whose tail gets immersed." }],
}

const DATASET = { source: "test", licence: "public domain", hexagrams: HEXAGRAMS }

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u.includes("hexagrams.json")) return json(DATASET)
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_hexagrams lists all 64 with names and trigrams", async () => {
  const out = await listHexagrams()
  assert.match(out, /^The I Ching \(Book of Changes\) — 64 hexagrams/m)
  assert.match(out, /^1\. ䷀ The Creative — qián 乾 — Heaven over Heaven$/m)
  assert.match(out, /^64\. ䷿ Before Completion — wèi jì 未濟 — Fire over Water$/m)
  assert.equal(out.split("\n").filter((l) => /^\d+\. /.test(l)).length, 64)
})

test("get_hexagram reads one hexagram by number or name", async () => {
  const byNum = await getHexagram({ number: 1 })
  assert.match(byNum, /^# Hexagram 1 — The Creative \(乾, qián\)$/m)
  assert.match(byNum, /Symbol: ䷀ · Lines: 111111 · Heaven over Heaven/)
  assert.match(byNum, /Judgment:\nThis hexagram represents what is great and originating/)
  assert.match(byNum, /^1\. Nine at the beginning: The dragon lies hidden/m)
  assert.match(byNum, /Commentary:\nWhen all six lines are nines/)
  assert.match(byNum, /Source: James Legge, The Yi King \(1882\), public domain/)

  const byName = await getHexagram({ name: "before completion" })
  assert.match(byName, /^# Hexagram 64 — Before Completion \(未濟, wèi jì\)$/m)

  const byPinyin = await getHexagram({ name: "wei ji" })
  assert.match(byPinyin, /^# Hexagram 64 — Before Completion/m)

  const byChinese = await getHexagram({ name: "乾" })
  assert.match(byChinese, /^# Hexagram 1 — The Creative/m)

  await assert.rejects(() => getHexagram({}), /give a hexagram number/)
  await assert.rejects(() => getHexagram({ number: 0 }), /between 1 and 64/)
  await assert.rejects(() => getHexagram({ number: 65 }), /between 1 and 64/)
  await assert.rejects(() => getHexagram({ name: "no such hexagram" }), /unknown hexagram/)
  await assert.rejects(() => getHexagram({ name: "hexagram" }), /matches 62 hexagrams/)
})

test("search_hexagrams finds matches in text and names", async () => {
  const out = await searchHexagrams({ query: "dragon" })
  assert.match(out, /^Search "dragon" — 1 hexagram matched$/m)
  assert.match(out, /^1\. ䷀ The Creative — Line 1: Nine at the beginning: The dragon lies hidden/m)

  const named = await searchHexagrams({ query: "Before Completion" })
  assert.match(named, /^64\. ䷿ Before Completion — Name:/m)

  const none = await searchHexagrams({ query: "zzzznotfound" })
  assert.match(none, /^No hexagrams match "zzzznotfound"/)

  const limited = await searchHexagrams({ query: "hexagram", limit: 2 })
  assert.match(limited, /63 hexagrams matched \(showing 2\)/)

  await assert.rejects(() => searchHexagrams({ query: "   " }), /must not be empty/)
  await assert.rejects(() => searchHexagrams({ query: "x".repeat(101) }), /100 characters or fewer/)
  await assert.rejects(() => searchHexagrams({ query: "dragon", limit: 0 }), /between 1 and 25/)
})

test("caching, dataset validation and HTTP errors are clear", async () => {
  await listHexagrams()
  const before = fetchCalls
  await listHexagrams()
  assert.equal(fetchCalls, before)

  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 500 })
  await assert.rejects(() => listHexagrams(), /I Ching data source responded HTTP 500/)

  resetCache()
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ hexagrams: [] }), { status: 200, headers: { "content-type": "application/json" } })
  await assert.rejects(() => listHexagrams(), /returned an invalid dataset/)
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

test("server boots and registers its 3 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 3)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["list_hexagrams", "get_hexagram", "search_hexagrams"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

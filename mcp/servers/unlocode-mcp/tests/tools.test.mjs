import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { lookupCode, parseUnlocodeCsv, resetCache, searchPlaces } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const CSV = `Change,Country,Location,Name,NameWoDiacritics,Subdivision,Status,Function,Date,IATA,Coordinates,Remarks
,AD,ALV,Andorra la Vella,Andorra la Vella,,AI,--34-6--,0601,,4230N 00131E,
,US,NYC,New York,New York,NY,AI,--3456--,0401,NYC,4042N 07400W,
,US,LAN,Lansing,Lansing,MI,RL,--3-----,0401,,4244N 08433W,
,DE,HAM,Hamburg,Hamburg,HH,AI,--3456--,0401,HAM,5333N 01000E,
`

let calls = 0
function stubFetch(body, status = 200) {
  calls = 0
  resetCache()
  globalThis.fetch = async () => {
    calls += 1
    return new Response(body, { status, headers: { "content-type": "text/csv" } })
  }
}

test("parseUnlocodeCsv reads rows and validates header", () => {
  const rows = parseUnlocodeCsv(CSV)
  assert.equal(rows.length, 4)
  assert.equal(rows[0].code, "ADALV")
  assert.equal(rows[0].country, "AD")
  assert.equal(rows[0].name, "Andorra la Vella")
  assert.equal(rows[0].functionCode, "--34-6--")
  assert.equal(rows[1].code, "USNYC")
  assert.equal(rows[1].subdivision, "NY")
  assert.equal(rows[1].iata, "NYC")
  assert.equal(rows[1].coordinates, "4042N 07400W")
  assert.throws(() => parseUnlocodeCsv("a,b,c\n1,2,3"), /unexpected header/)
  assert.throws(() => parseUnlocodeCsv(""), /empty/)
})

test("lookupCode normalizes codes, caches data and formats fields", async () => {
  stubFetch(CSV)
  const out = await lookupCode("us-nyc")
  assert.equal(calls, 1)
  assert.match(out, /^UN\/LOCODE — USNYC: New York$/m)
  assert.match(out, /^Country: US$/m)
  assert.match(out, /^Location: NYC$/m)
  assert.match(out, /^Subdivision: NY$/m)
  assert.match(out, /^Status: AI$/m)
  assert.match(out, /^Function code: --3456--$/m)
  assert.match(out, /^Date: 0401$/m)
  assert.match(out, /^IATA: NYC$/m)
  assert.match(out, /^Coordinates: 4042N 07400W$/m)
  const ad = await lookupCode("ADALV")
  assert.equal(calls, 1, "second lookup uses the cache")
  assert.doesNotMatch(ad, /IATA:/)
  assert.doesNotMatch(ad, /Subdivision:/)
  await assert.rejects(() => lookupCode("ZZZZZ"), /No UN\/LOCODE entry for "ZZZZZ"/)
  await assert.rejects(() => lookupCode("US"), /code must be a 5-character UN\/LOCODE/)
})

test("searchPlaces filters by query and country, and validates input", async () => {
  stubFetch(CSV)
  const all = await searchPlaces("new")
  assert.match(all, /^UN\/LOCODE — places matching "new" \(showing 1 of 1\)$/m)
  assert.match(all, /^- USNYC: New York — NY, US — 4042N 07400W$/m)
  const us = await searchPlaces(undefined, "us", 1)
  assert.match(us, /^UN\/LOCODE — places in US \(showing 1 of 2\)$/m)
  assert.equal(us.split("\n").length, 2)
  const ham = await searchPlaces("ham")
  assert.match(ham, /^- DEHAM: Hamburg — HH, DE — 5333N 01000E$/m)
  await assert.rejects(() => searchPlaces(undefined, undefined), /Provide a query \(at least 2 characters\) or a country code/)
  await assert.rejects(() => searchPlaces("x"), /query must be at least 2 characters/)
  await assert.rejects(() => searchPlaces("new", "USA"), /country must be a two-letter ISO country code/)
  await assert.rejects(() => searchPlaces("zzzz"), /No UN\/LOCODE place matches "zzzz"/)
  await assert.rejects(() => searchPlaces("new", undefined, 0), /limit must be an integer from 1 to 100/)
})

test("HTTP errors are clear and cache resets", async () => {
  stubFetch("nope", 503)
  await assert.rejects(() => lookupCode("USNYC"), /UN\/LOCODE source responded HTTP 503/)
  resetCache()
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

test("server boots and registers its 2 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 2)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["lookup_code", "search_places"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

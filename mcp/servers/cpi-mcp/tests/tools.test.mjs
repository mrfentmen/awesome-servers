import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { countryScores, countryTrend, parseCpiCsv, ranking, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const CSV = `Entity,Code,Year,Corruption Perceptions Index,World region according to OWID
New Zealand,NZL,2022,77,Oceania
New Zealand,NZL,2023,85,Oceania
New Zealand,NZL,2024,83,Oceania
Denmark,DNK,2023,90,Europe
Denmark,DNK,2024,90,Europe
Afghanistan,AFG,2024,12,Asia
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

test("parseCpiCsv reads rows and rejects bad headers", () => {
  const rows = parseCpiCsv(CSV)
  assert.equal(rows.length, 6)
  assert.equal(rows[0].entity, "New Zealand")
  assert.equal(rows[0].code, "NZL")
  assert.equal(rows[0].year, 2022)
  assert.equal(rows[0].score, 77)
  assert.equal(rows[0].region, "Oceania")
  assert.throws(() => parseCpiCsv("a,b,c\n1,2,3"), /unexpected header/)
  assert.throws(() => parseCpiCsv(""), /empty/)
})

test("countryScores returns latest or a specific year and handles quoted CSV", async () => {
  stubFetch(CSV)
  const latest = await countryScores("new zealand")
  assert.equal(calls, 1)
  assert.match(latest, /^CPI \(Transparency International\) — New Zealand \(NZL\)$/m)
  assert.match(latest, /^Region: Oceania$/m)
  assert.match(latest, /^Score: 83 \/ 100 \(2024\)$/m)

  const old = await countryScores("NZL", 2022)
  assert.equal(calls, 1)
  assert.match(old, /^Score: 77 \/ 100 \(2022\)$/m)

  await assert.rejects(() => countryScores("New Zealand", 2019), /No CPI score for New Zealand in 2019 \(available 2022–2024\)/)
  await assert.rejects(() => countryScores("Atlantis"), /No CPI country matches "Atlantis"/)
  await assert.rejects(() => countryScores("an"), /Multiple CPI countries match "an"/)

  resetCache()
  stubFetch('Entity,Code,Year,Corruption Perceptions Index,World region according to OWID\n"Korea, South",KOR,2024,64,"East Asia, Pacific"\n')
  const quoted = await countryScores("Korea, South")
  assert.match(quoted, /^Region: East Asia, Pacific$/m)
})

test("countryTrend lists all years ascending", async () => {
  stubFetch(CSV)
  const out = await countryTrend("Denmark")
  assert.match(out, /^CPI \(Transparency International\) — Denmark \(DNK\) trend \(2023–2024\)$/m)
  assert.deepEqual(out.split("\n").slice(1), ["- 2023: 90", "- 2024: 90"])
  await assert.rejects(() => countryTrend(""), /country must not be empty/)
})

test("ranking sorts by score and validates year and limit", async () => {
  stubFetch(CSV)
  const out = await ranking(2024, 2)
  assert.match(out, /^CPI \(Transparency International\) — top 2 countries in 2024 \(of 3\)$/m)
  assert.deepEqual(out.split("\n").slice(1), ["- 1. Denmark (DNK): 90", "- 2. New Zealand (NZL): 83"])
  await assert.rejects(() => ranking(2019, 5), /No CPI data for year 2019 \(available 2022–2024\)/)
  await assert.rejects(() => ranking(2024, 0), /limit must be an integer from 1 to 50/)
})

test("HTTP errors are clear and cache is reset", async () => {
  stubFetch("nope", 503)
  await assert.rejects(() => countryTrend("Denmark"), /Our World in Data responded HTTP 503/)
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

test("server boots and registers its 3 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 3)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["country_scores", "country_trend", "ranking"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

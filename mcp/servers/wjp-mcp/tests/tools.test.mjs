import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { countryScores, countryTrend, listIndicators, parseWjpCsv, ranking, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const CSV = `STRUCTURE,STRUCTURE_ID,ACTION,FREQ,REF_AREA,INDICATOR,REF_AREA_LABEL,INDICATOR_LABEL,UNIT_MEASURE,2013,2014,2024,2025
WJP,WJP_ROL,MEASURE,WJP_ROL,AFG,WJP_ROL_OVRL,Afghanistan,WJP Rule of Law Index: Overall Score,Index,0.34,,0.3,0.29
WJP,WJP_ROL,MEASURE,WJP_ROL,NZL,WJP_ROL_OVRL,New Zealand,WJP Rule of Law Index: Overall Score,Index,,0.8272,0.8338,0.8339
WJP,WJP_ROL,MEASURE,WJP_ROL,NZL,WJP_ROL_FAC_1,New Zealand,WJP Rule of Law Index: Factor 1 - Constraints on Government Powers,Index,,0.85,0.87,0.88
WJP,WJP_ROL,MEASURE,WJP_ROL,DNK,WJP_ROL_OVRL,Denmark,WJP Rule of Law Index: Overall Score,Index,,0.88,0.9,0.9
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

test("parsers read WJP rows, year columns and skip empty cells", () => {
  const rows = parseWjpCsv(CSV)
  assert.equal(rows.length, 4)
  assert.equal(rows[0].area, "AFG")
  assert.equal(rows[0].areaLabel, "Afghanistan")
  assert.equal(rows[0].indicator, "WJP_ROL_OVRL")
  assert.equal(rows[0].values["2014"], undefined)
  assert.equal(rows[0].values["2013"], 0.34)
  assert.equal(rows[1].values["2025"], 0.8339)
  assert.throws(() => parseWjpCsv("a,b\n1,2"), /unexpected header/)
  assert.throws(() => parseWjpCsv("REF_AREA,INDICATOR\nA,B"), /no year columns/)
})

test("listIndicators lists codes with short labels", async () => {
  stubFetch(CSV)
  const out = await listIndicators()
  assert.equal(calls, 1)
  assert.match(out, /^WJP Rule of Law Index — indicators \(2\)$/m)
  assert.deepEqual(out.split("\n").slice(1), [
    "- WJP_ROL_FAC_1: Factor 1 - Constraints on Government Powers",
    "- WJP_ROL_OVRL: Overall Score",
  ])
})

test("countryScores returns latest year, specific year, and validates", async () => {
  stubFetch(CSV)
  const latest = await countryScores("New Zealand")
  assert.equal(calls, 1)
  assert.match(latest, /^WJP Rule of Law Index — New Zealand \(NZL\), 2025$/m)
  assert.deepEqual(latest.split("\n").slice(1), [
    "- Overall Score: 0.834",
    "- Factor 1 - Constraints on Government Powers: 0.88",
  ])
  const old = await countryScores("NZL", 2014)
  assert.equal(calls, 1, "second call uses the cache")
  assert.match(old, /^WJP Rule of Law Index — New Zealand \(NZL\), 2014$/m)
  assert.deepEqual(old.split("\n").slice(1), ["- Overall Score: 0.827", "- Factor 1 - Constraints on Government Powers: 0.85"])
  await assert.rejects(() => countryScores("New Zealand", 2013), /No WJP scores for New Zealand in 2013/)
  await assert.rejects(() => countryScores("Atlantis"), /No WJP country matches "Atlantis"/)
  await assert.rejects(() => countryScores("an"), /Multiple WJP countries match "an"/)
})

test("countryTrend reads one indicator over all years", async () => {
  stubFetch(CSV)
  const out = await countryTrend("New Zealand")
  assert.match(out, /^WJP Rule of Law Index — New Zealand \(NZL\): Overall Score$/m)
  assert.deepEqual(out.split("\n").slice(1), ["- 2014: 0.827", "- 2024: 0.834", "- 2025: 0.834"])
  const factor = await countryTrend("NZL", "constraints")
  assert.match(factor, /: Factor 1 - Constraints on Government Powers$/m)
  assert.deepEqual(factor.split("\n").slice(1), ["- 2014: 0.85", "- 2024: 0.87", "- 2025: 0.88"])
  await assert.rejects(() => countryTrend("NZL", "nonsense"), /Unknown WJP indicator "nonsense"/)
})

test("ranking sorts by value and validates year and limit", async () => {
  stubFetch(CSV)
  const out = await ranking(2025, "WJP_ROL_OVRL", 2)
  assert.match(out, /^WJP Rule of Law Index — top 2 countries on Overall Score in 2025 \(of 3\)$/m)
  assert.deepEqual(out.split("\n").slice(1), ["- 1. Denmark (DNK): 0.9", "- 2. New Zealand (NZL): 0.834"])
  await assert.rejects(() => ranking(2020, "WJP_ROL_OVRL", 5), /No WJP data for WJP_ROL_OVRL in 2020 \(available years: 2013, 2014, 2024, 2025\)/)
  await assert.rejects(() => ranking(2025, "WJP_ROL_OVRL", 0), /limit must be an integer from 1 to 50/)
})

test("HTTP errors are clear and cache resets", async () => {
  stubFetch("nope", 502)
  await assert.rejects(() => listIndicators(), /World Bank Data360 responded HTTP 502/)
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

test("server boots and registers its 4 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 4)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["list_indicators", "country_scores", "country_trend", "ranking"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

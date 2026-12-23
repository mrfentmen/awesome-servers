import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { countryProfile, indicatorTrend, listIndicators, parseHdrCsv, ranking, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const CSV = `iso3,country,hdicode,region,hdi_rank_2022,hdi_2021,hdi_2022,le_2021,le_2022,eys_2022,mys_2022,gnipc_2022,gii_2022
AFG,Afghanistan,Low,SA,182,0.45,0.462,62.0,62.879,10.70538475,2.514790058,1335.205733,0.66
NOR,Norway,Very High,ECA,2,0.96,0.966,83.2,83.393,18.63846016,13.06234279,69189.76165,0.02
CIV,Côte d'Ivoire,Medium,SSA,160,0.53,0.55,59.0,59.5,10.1,5.2,5500.5,0.61
`

let calls = 0
function stubFetch() {
  calls = 0
  resetCache()
  globalThis.fetch = async () => {
    calls += 1
    return new Response(CSV, { status: 200, headers: { "content-type": "text/csv" } })
  }
}

test("parsers read HDR wide CSV, prefixes and year columns", () => {
  const data = parseHdrCsv(CSV)
  assert.deepEqual(data.prefixes, ["eys", "gii", "gnipc", "hdi", "hdi_rank", "le", "mys"])
  assert.deepEqual(data.yearsByPrefix.hdi, ["2021", "2022"])
  assert.equal(data.rows.length, 3)
  assert.equal(data.rows[0].iso3, "AFG")
  assert.equal(data.rows[0].values.hdi["2022"], 0.462)
  assert.equal(data.rows[0].values.hdi_rank["2022"], 182)
  assert.equal(data.rows[1].values.gnipc["2022"], 69189.76165)
  assert.throws(() => parseHdrCsv("a,b\n1,2"), /unexpected header/)
  assert.throws(() => parseHdrCsv("iso3,country\nA,B"), /no year columns/)
})

test("Windows-1252 bytes decode correctly when the CSV is not valid UTF-8", async () => {
  resetCache()
  const bytes = Buffer.concat([
    Buffer.from("iso3,country,hdicode,region,hdi_2022\nCIV,C", "latin1"),
    Buffer.from([0xf4]),
    Buffer.from("te d'Ivoire,Medium,SSA,0.55\n", "latin1"),
  ])
  globalThis.fetch = async () => new Response(bytes, { status: 200 })
  const out = await countryProfile("CIV", 2022)
  assert.match(out, /^UN Human Development Report — Côte d'Ivoire \(CIV\)$/m)
  assert.match(out, /^HDI: 0\.55$/m)
  resetCache()
})

test("listIndicators lists prefixes, labels and ranges", async () => {
  stubFetch()
  const out = await listIndicators()
  assert.equal(calls, 1)
  assert.match(out, /^UN Human Development Report — indicators \(7\)$/m)
  assert.match(out, /^- hdi: Human Development Index \(HDI\) \(2021–2022\)$/m)
  assert.match(out, /^- gii: Gender Inequality Index \(GII\) \(2022–2022\)$/m)
})

test("countryProfile formats fields, rounds values and validates", async () => {
  stubFetch()
  const out = await countryProfile("Norway")
  assert.match(out, /^UN Human Development Report — Norway \(NOR\)$/m)
  assert.match(out, /^HDI group: Very High$/m)
  assert.match(out, /^Region: Europe and Central Asia \(ECA\)$/m)
  assert.match(out, /^HDI rank \(2022\): 2$/m)
  assert.match(out, /^HDI: 0\.966$/m)
  assert.match(out, /^Life expectancy at birth: 83\.4 years$/m)
  assert.match(out, /^Expected years of schooling: 18\.64 years$/m)
  assert.match(out, /^Mean years of schooling: 13\.06 years$/m)
  assert.match(out, /^GNI per capita \(2017 PPP \$\): 69189\.8$/m)

  const afg = await countryProfile("afg", 2021)
  assert.equal(calls, 1, "cached")
  assert.doesNotMatch(afg, /^HDI rank/m, "rank is only present for 2022 in this CSV")
  assert.match(afg, /^HDI: 0\.45$/m)
  assert.doesNotMatch(afg, /Expected years of schooling/)

  await assert.rejects(() => countryProfile("Norway", 2019), /No HDR data for year 2019 \(available 2021–2022\)/)
  await assert.rejects(() => countryProfile("Atlantis"), /No HDR country matches "Atlantis"/)
})

test("indicatorTrend and ranking use prefixes and handle errors", async () => {
  stubFetch()
  const trend = await indicatorTrend("Norway", "hdi")
  assert.match(trend, /^UN Human Development Report — Norway \(NOR\): Human Development Index \(HDI\)$/m)
  assert.deepEqual(trend.split("\n").slice(1), ["- 2021: 0.96", "- 2022: 0.966"])
  await assert.rejects(() => indicatorTrend("Norway", "nonsense"), /Unknown HDR indicator "nonsense"/)

  const top = await ranking(2022, "hdi", 2)
  assert.match(top, /^UN Human Development Report — top 2 countries on Human Development Index \(HDI\) in 2022 \(of 3\)$/m)
  assert.deepEqual(top.split("\n").slice(1), ["- 1. Norway (NOR): 0.966", "- 2. Côte d'Ivoire (CIV): 0.55"])
  const ranks = await ranking(2022, "hdi_rank", 1)
  assert.match(ranks, /^UN Human Development Report — lowest 1 countries on HDI rank in 2022 \(of 3\)$/m)
  assert.match(ranks, /^- 1\. Norway \(NOR\): 2$/m)
  await assert.rejects(() => ranking(2022, "hdi", 0), /limit must be an integer from 1 to 50/)
  await assert.rejects(() => ranking(2019, "le", 5), /No HDR data for le in 2019 \(available 2021–2022\)/)
})

test("HTTP errors are clear and cache resets", async () => {
  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 500 })
  await assert.rejects(() => listIndicators(), /HDR responded HTTP 500/)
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
  for (const required of ["list_indicators", "country_profile", "indicator_trend", "ranking"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

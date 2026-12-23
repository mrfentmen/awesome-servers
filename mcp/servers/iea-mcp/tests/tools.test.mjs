import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { energyData, listSeries, parseRecords } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const ROWS = [
  { year: "2023", short: "USA", flow: "INDPROD", value: 22683231, flowLabel: "Indigenous production", flowOrder: 1, units: "TJ", product: "COAL", productLabel: "Coal and coal products", productOrder: 1, country: "USA" },
  { year: "2022", short: "USA", flow: "INDPROD", value: 20000000, flowLabel: "Indigenous production", flowOrder: 1, units: "TJ", product: "COAL", productLabel: "Coal and coal products", productOrder: 1, country: "USA" },
  { year: "2023", short: "USA", flow: "IMPORTS", value: 1200000, flowLabel: "Imports", flowOrder: 2, units: "TJ", product: "NATGAS", productLabel: "Natural gas", productOrder: 2, country: "USA" },
  { year: "2023", short: "USA", flow: "EXPORTS", value: null, flowLabel: "Exports", flowOrder: 3, units: "TJ", product: "NATGAS", productLabel: "Natural gas", productOrder: 2, country: "USA" },
]

let lastUrl = ""
function stubFetch(body, status = 200) {
  lastUrl = ""
  globalThis.fetch = async (url) => {
    lastUrl = String(url)
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
  }
}

test("parseRecords keeps numeric rows and rejects wrong payloads", () => {
  const rows = parseRecords(ROWS)
  assert.equal(rows.length, 3)
  assert.equal(rows[0].flowLabel, "Indigenous production")
  assert.equal(rows[0].value, 22683231)
  assert.equal(rows[0].units, "TJ")
  assert.equal(rows[0].productLabel, "Coal and coal products")
  assert.throws(() => parseRecords({ message: "Must specify a valid series." }), /IEA API error: Must specify a valid series\./)
  assert.throws(() => parseRecords([]), /no numeric data rows/)
})

test("listSeries lists the six verified series", () => {
  const out = listSeries()
  assert.match(out, /^IEA — available statistical series \(6\)$/m)
  for (const code of ["BALANCES", "OIL", "GAS", "RENEWABLES", "PRICES", "CO2"]) {
    assert.match(out, new RegExp(`^- ${code}: `, "m"))
  }
})

test("energyData builds the URL, filters and formats rows", async () => {
  stubFetch(ROWS)
  const out = await energyData("BALANCES", "USA", 2022, 2023, "indigenous", "coal", 10)
  assert.equal(lastUrl, "https://api.iea.org/stats?series=BALANCES&countries=USA&startYear=2022&endYear=2023")
  assert.match(out, /^IEA — BALANCES for USA \(2022–2023\), flow "indigenous", product "coal" \(showing 2 of 2 rows\)$/m)
  assert.deepEqual(out.split("\n").slice(1), [
    "- 2022 | Indigenous production [Coal and coal products]: 20000000 TJ",
    "- 2023 | Indigenous production [Coal and coal products]: 22683231 TJ",
  ])

  const all = await energyData("BALANCES", "USA", undefined, undefined, undefined, undefined, 2)
  assert.equal(lastUrl, "https://api.iea.org/stats?series=BALANCES&countries=USA")
  assert.match(all, /showing 2 of 3 rows/)
  assert.match(all, /^- 2022 \| Indigenous production \[Coal and coal products\]: 20000000 TJ$/m)
  assert.match(all, /^- 2023 \| Imports \[Natural gas\]: 1200000 TJ$/m)
})

test("energyData validates inputs and explains empty filters", async () => {
  stubFetch(ROWS)
  await assert.rejects(() => energyData("ELECTRICITY", "USA"), /Unknown IEA series "ELECTRICITY"\. Valid series: BALANCES, OIL, GAS, RENEWABLES, PRICES, CO2/)
  await assert.rejects(() => energyData("BALANCES", "U$A"), /country must be an IEA country or region code/)
  await assert.rejects(() => energyData("BALANCES", "USA", 2024, 2022), /start_year must not be after end_year/)
  await assert.rejects(() => energyData("BALANCES", "USA", 1800), /start_year must be an integer from 1960 to 2100/)
  await assert.rejects(() => energyData("BALANCES", "USA", undefined, undefined, undefined, undefined, 0), /limit must be an integer from 1 to 500/)
  await assert.rejects(() => energyData("BALANCES", "USA", undefined, undefined, "nuclear", undefined), /No IEA BALANCES rows for USA match flow "nuclear"/)
})

test("HTTP and API errors are clear", async () => {
  stubFetch({ message: "Must specify a valid series." }, 400)
  await assert.rejects(() => energyData("BALANCES", "USA"), /IEA responded HTTP 400: Must specify a valid series\./)
  globalThis.fetch = async () => {
    throw new Error("offline")
  }
  await assert.rejects(() => energyData("BALANCES", "USA"), /IEA request failed: offline/)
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
  for (const required of ["list_series", "energy_data"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

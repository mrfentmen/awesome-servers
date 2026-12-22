import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getStation, getTideGaugeData, listStations, nearbyStations, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const STATIONS_HTML = `<html><body><table>
<thead><tr><th>Station Name</th><th>ID</th><th>Lat.</th><th>Lon.</th><th>GLOSS ID</th><th>Country</th><th>Date</th><th>Coastline</th><th>Station</th></tr></thead>
<tbody>
<tr><td>BREST</td><td><p><a href="./stations/1.php"> 1</a></p></td><td><p> 48.383</p></td><td><p> -4.495</p></td><td><p> 242</p></td><td><abbr title="FRANCE">FRA</abbr></td><td>20/02/2026</td><td> 190</td><td> 091</td></tr>
<tr><td>SWINOUJSCIE</td><td><p><a href="./stations/2.php"> 2</a></p></td><td><p> 53.917</p></td><td><p> 14.233</p></td><td> </td><td><abbr title="POLAND">POL</abbr></td><td>19/10/2001</td><td> 110</td><td> 092</td></tr>
<tr><td>NEW YORK (THE BATTERY)</td><td><p><a href="./stations/12.php"> 12</a></p></td><td><p> 40.700</p></td><td><p> -74.013</p></td><td> </td><td><abbr title="UNITED STATES">USA</abbr></td><td>27/01/2026</td><td> 960</td><td> 021</td></tr>
<tr><td>SHEERNESS</td><td><p><a href="./stations/3.php"> 3</a></p></td><td><p> 51.446</p></td><td><p> 0.743</p></td><td> </td><td><abbr title="UNITED KINGDOM">GBR</abbr></td><td>19/02/2026</td><td> 170</td><td> 101</td></tr>
</tbody></table></body></html>`

const MONTHLY_12 = `1856.0417;  6721; 0;000
1856.1250;  6722; 0;000
2025.9167;  7049; 0;000
`
const ANNUAL_12 = `1856;  6698;N;000
1857;  6734;N;000
2024;  7250;N;000
2025;  7260;N;000
`

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    if (u === "https://psmsl.org/data/obtaining/") return new Response(STATIONS_HTML, { status: 200, headers: { "content-type": "text/html" } })
    if (u === "https://psmsl.org/data/obtaining/rlr.monthly.data/12.rlrdata") return new Response(MONTHLY_12, { status: 200 })
    if (u === "https://psmsl.org/data/obtaining/rlr.annual.data/12.rlrdata") return new Response(ANNUAL_12, { status: 200 })
    return new Response("not found", { status: 404 })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_stations parses the PSMSL station table and filters", async () => {
  const all = await listStations({})
  assert.match(all, /^PSMSL tide gauges — 4 stations$/m)
  assert.match(all, /^1 — BREST — FRANCE \(FRA\) — 48\.383, -4\.495 — updated 20\/02\/2026$/m)
  assert.match(all, /^12 — NEW YORK \(THE BATTERY\) — UNITED STATES \(USA\) — 40\.7, -74\.013 — updated 27\/01\/2026$/m)

  const usa = await listStations({ country: "united states" })
  assert.match(usa, /1 station matching country "united states"/)
  assert.match(usa, /NEW YORK \(THE BATTERY\)/)
  assert.doesNotMatch(usa, /BREST/)

  const code = await listStations({ country: "GBR" })
  assert.match(code, /SHEERNESS/)

  const name = await listStations({ query: "brest" })
  assert.match(name, /^1 — BREST/m)
  const limited = await listStations({ limit: 2 })
  assert.match(limited, /4 stations \(showing 2\)/)

  const none = await listStations({ query: "atlantis" })
  assert.match(none, /^No PSMSL stations match name "atlantis"/)
  await assert.rejects(() => listStations({ limit: 0 }), /between 1 and 100/)
})

test("get_station summarises records and stats", async () => {
  const out = await getStation({ id: 12 })
  assert.match(out, /^# NEW YORK \(THE BATTERY\) \(station 12\)$/m)
  assert.match(out, /^Country: UNITED STATES \(USA\)$/m)
  assert.match(out, /^Location: 40\.7, -74\.013$/m)
  assert.match(out, /^Last updated: 27\/01\/2026$/m)
  assert.match(out, /^Monthly records: 1856-01 to 2025-12 \(3 values\)$/m)
  assert.match(out, /^Annual records: 1856 to 2025 \(4 years\)$/m)
  assert.match(out, /^Latest annual RLR: 7260 mm \(7\.260 m\) in 2025$/m)
  assert.match(out, /^Mean of last 4 annual values: 6\.99 m$/m)
  assert.match(out, /^Change from first annual value \(1856, 6\.698 m\): \+562 mm$/m)
  assert.match(out, /Station page: https:\/\/psmsl\.org\/data\/obtaining\/stations\/12\.php/)

  await assert.rejects(() => getStation({ id: 999 }), /station 999 not found/)
  await assert.rejects(() => getStation({ id: 0 }), /positive integer/)
})

test("get_tide_gauge_data filters, pages and labels records", async () => {
  const annual = await getTideGaugeData({ id: 12, kind: "annual", limit: 2 })
  assert.match(annual, /^NEW YORK \(THE BATTERY\) \(station 12\) — annual RLR data — showing 2 of 4 records, newest first \(mm on RLR datum\)$/m)
  assert.match(annual, /^2025: 7260 mm$/m)
  assert.match(annual, /^2024: 7250 mm$/m)
  assert.doesNotMatch(annual, /^1856:/m)

  const ranged = await getTideGaugeData({ id: 12, start_year: 2024, end_year: 2024 })
  assert.match(ranged, /annual RLR data 2024–2024 — showing 1 of 1 records/)
  assert.match(ranged, /^2024: 7250 mm$/m)

  const monthly = await getTideGaugeData({ id: 12, kind: "monthly", limit: 2 })
  assert.match(monthly, /^2025-12: 7049 mm$/m)
  assert.match(monthly, /^1856-02: 6722 mm$/m)
  assert.doesNotMatch(monthly, /^1856-01:/m)

  const none = await getTideGaugeData({ id: 12, start_year: 1900, end_year: 1950 })
  assert.match(none, /^No annual RLR records for station 12/)

  await assert.rejects(() => getTideGaugeData({ id: 12, start_year: 2030, end_year: 2020 }), /start_year must not be after end_year/)
  await assert.rejects(() => getTideGaugeData({ id: 12, start_year: 1600 }), /between 1700 and 2200/)
  await assert.rejects(() => getTideGaugeData({ id: 12, limit: 501 }), /between 1 and 500/)
  await assert.rejects(() => getTideGaugeData({ id: 12, kind: "weekly" }), /monthly" or "annual/)
  await assert.rejects(() => getTideGaugeData({ id: 999 }), /station 999 not found/)
})

test("nearby_stations sorts by distance and validates coordinates", async () => {
  const out = await nearbyStations({ lat: 40.7, lon: -74.013, limit: 2 })
  assert.match(out, /^PSMSL stations nearest to 40\.7, -74\.013$/m)
  const lines = out.split("\n").filter((l) => /^\d+ — /.test(l))
  assert.equal(lines.length, 2)
  assert.match(lines[0], /^12 — NEW YORK \(THE BATTERY\) — UNITED STATES — 0\.0 km away — 40\.7, -74\.013$/)
  assert.match(lines[1], /^1 — BREST — FRANCE — \d+ km away/)

  await assert.rejects(() => nearbyStations({ lat: 91, lon: 0 }), /lat must be between -90 and 90/)
  await assert.rejects(() => nearbyStations({ lat: 0, lon: -181 }), /lon must be between -180 and 180/)
  await assert.rejects(() => nearbyStations({ lat: 0, lon: 0, limit: 0 }), /between 1 and 50/)
})

test("caching and HTTP errors are clear", async () => {
  await listStations({})
  await nearbyStations({ lat: 0, lon: 0 })
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("down", { status: 503 })
  await assert.rejects(() => listStations({}), /PSMSL responded HTTP 503/)
  resetCache()
  globalThis.fetch = async () => new Response("<html><table></table></html>", { status: 200 })
  await assert.rejects(() => listStations({}), /PSMSL returned no stations/)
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
  for (const required of ["list_stations", "get_station", "get_tide_gauge_data", "nearby_stations"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

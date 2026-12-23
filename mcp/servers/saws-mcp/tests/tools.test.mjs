import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { latestObservations, listStations, parseObservations, parseStations } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const STATIONS = {
  type: "FeatureCollection",
  numberMatched: 127,
  features: [
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [27.607, -30.9315, 1814] },
      properties: {
        name: "BARKLY EAST (CAERLEON)",
        wigos_station_identifier: "0-20000-0-68558",
        traditional_station_identifier: "68558",
        facility_type: "landFixed",
        territory_name: "ZAF",
        status: "operational",
        id: "0-20000-0-68558",
      },
    },
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [18.6, -33.97, 42] },
      properties: {
        name: "CAPE TOWN INTERNATIONAL AIRPORT",
        wigos_station_identifier: "0-20000-0-68816",
        traditional_station_identifier: "68816",
        facility_type: "landFixed",
        territory_name: "ZAF",
        status: "operational",
      },
    },
  ],
}

const OBS = {
  type: "FeatureCollection",
  numberMatched: 2286720,
  features: [
    {
      type: "Feature",
      id: "0-20000-0-68263-202612230300-0",
      geometry: { type: "Point", coordinates: [20, -30, 1000] },
      properties: {
        description: null,
        name: "non_coordinate_pressure",
        units: "hPa",
        value: 847.5,
        reportTime: "2026-12-23T03:00:00Z",
        wigos_station_identifier: "0-20000-0-68263",
      },
    },
    {
      type: "Feature",
      id: "0-20000-0-68263-202612230300-1",
      geometry: { type: "Point", coordinates: [20, -30, 1000] },
      properties: {
        name: "3hour_pressure_change",
        units: "hPa",
        value: 0.6,
        reportTime: "2026-12-23T03:00:00Z",
        wigos_station_identifier: "0-20000-0-68263",
      },
    },
  ],
}

let lastUrl = ""
function stubFetch(body, status = 200) {
  lastUrl = ""
  globalThis.fetch = async (url) => {
    lastUrl = String(url)
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
  }
}

test("parsers read SAWS stations and observations", () => {
  const st = parseStations(STATIONS)
  assert.equal(st.matched, 127)
  assert.equal(st.stations.length, 2)
  assert.equal(st.stations[0].id, "0-20000-0-68558")
  assert.equal(st.stations[0].traditionalId, "68558")
  assert.equal(st.stations[0].lon, 27.607)
  assert.equal(st.stations[0].lat, -30.9315)
  assert.equal(st.stations[0].ele, 1814)
  assert.throws(() => parseStations({}), /unexpected response/)

  const ob = parseObservations(OBS)
  assert.equal(ob.observations.length, 2)
  assert.equal(ob.observations[0].phenomenon, "non_coordinate_pressure")
  assert.equal(ob.observations[0].value, "847.5")
  assert.equal(ob.observations[0].units, "hPa")
  assert.equal(ob.observations[0].wagos ?? ob.observations[0].wigos, "0-20000-0-68263")
  assert.throws(() => parseObservations({}), /unexpected response/)
})

test("listStations formats and filters station catalogue", async () => {
  stubFetch(STATIONS)
  const out = await listStations()
  assert.equal(lastUrl, "https://wis.weathersa.co.za/oapi/collections/stations/items?limit=1000")
  assert.match(out, /^SAWS South Africa — stations \(showing 2 of 2, 127 total\)$/m)
  assert.match(out, /^- BARKLY EAST \(CAERLEON\) — WIGOS 0-20000-0-68558 \/ WMO 68558 \(-30\.9315, 27\.607, 1814 m\) — landFixed, ZAF, operational$/m)
  const one = await listStations("cape")
  assert.match(one, /^SAWS South Africa — stations matching "cape" \(showing 1 of 1, 127 total\)$/m)
  assert.match(one, /CAPE TOWN INTERNATIONAL AIRPORT/)
  await assert.rejects(() => listStations("nowhere"), /No SAWS station matches "nowhere"/)
  await assert.rejects(() => listStations(undefined, 0), /limit must be an integer from 1 to 200/)
})

test("latestObservations formats, sorts URL, filters and validates", async () => {
  stubFetch(OBS)
  const out = await latestObservations(undefined, 2)
  assert.equal(lastUrl, "https://wis.weathersa.co.za/oapi/collections/urn:wmo:md:za-weathersa:xoeh2t/items?sortby=-reportTime&limit=2")
  assert.match(out, /^SAWS South Africa — latest WIS 2\.0 SYNOP observations \(showing 2 of 2 newest records\)$/m)
  assert.match(out, /^- 2026-12-23T03:00:00Z 0-20000-0-68263 non_coordinate_pressure: 847\.5 hPa$/m)
  assert.match(out, /^- 2026-12-23T03:00:00Z 0-20000-0-68263 3hour_pressure_change: 0\.6 hPa$/m)

  const filtered = await latestObservations("68263", 5)
  assert.match(lastUrl, /limit=1000/)
  assert.match(filtered, /station filter "68263"/)
  assert.equal(filtered.split("\n").length, 3)
  await assert.rejects(() => latestObservations("nope", 5), /No SAWS observation matches station "nope" in the latest 2 records/)
})

test("HTTP errors are clear", async () => {
  stubFetch({ error: "bad" }, 400)
  await assert.rejects(() => listStations(), /SAWS responded HTTP 400/)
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
  for (const required of ["list_stations", "latest_observations"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

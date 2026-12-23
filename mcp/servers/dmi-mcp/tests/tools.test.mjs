import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { latestObservations, listParameters, listStations, observationHistory, parseObservations, parseStations } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const STATIONS = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [12.656, 55.706] },
      properties: {
        stationId: "06181",
        name: "København",
        owner: "DMI",
        type: "synop",
        country: "Denmark",
        parameterId: ["temp_dry", "humidity", "wind_speed", "wind_dir"],
      },
    },
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [10.9939, 54.8205] },
      properties: { stationId: "06193", name: "Tåsinge", owner: "DMI", type: "synop", parameterId: ["temp_dry", "humidity"] },
    },
  ],
}

const OBS = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      id: "a",
      geometry: { type: "Point", coordinates: [12.656, 55.706] },
      properties: { parameterId: "temp_dry", created: "2026-12-23T03:31:00Z", value: 4.2, observed: "2026-12-23T03:30:00Z", stationId: "06181" },
    },
    {
      type: "Feature",
      id: "b",
      geometry: { type: "Point", coordinates: [12.656, 55.706] },
      properties: { parameterId: "temp_dry", created: "2026-12-23T03:21:00Z", value: 4.0, observed: "2026-12-23T03:20:00Z", stationId: "06181" },
    },
    {
      type: "Feature",
      id: "c",
      geometry: { type: "Point", coordinates: [10.9939, 54.8205] },
      properties: { parameterId: "temp_dry", created: "2026-12-23T03:26:00Z", value: 3.1, observed: "2026-12-23T03:25:00Z", stationId: "06193" },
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

test("parsers read stations and observations", () => {
  const stations = parseStations(STATIONS)
  assert.equal(stations.length, 2)
  assert.equal(stations[0].stationId, "06181")
  assert.deepEqual(stations[0].parameters, ["temp_dry", "humidity", "wind_speed", "wind_dir"])
  assert.equal(stations[0].lon, 12.656)
  assert.equal(stations[0].lat, 55.706)
  assert.throws(() => parseStations({ error: "Bad Request", message: "nope" }), /unexpected response/)

  const obs = parseObservations(OBS)
  assert.equal(obs.length, 3)
  assert.equal(obs[0].value, 4.2)
  assert.equal(obs[0].observed, "2026-12-23T03:30:00Z")
  assert.throws(() => parseObservations({}), /unexpected response/)
})

test("list_parameters counts parameters per station", async () => {
  stubFetch(STATIONS)
  const out = await listParameters()
  assert.match(out, /^DMI — observation parameters \(4\)$/m)
  assert.match(out, /^- humidity: 2 stations$/m)
  assert.match(out, /^- temp_dry: 2 stations$/m)
  assert.match(out, /^- wind_dir: 1 station$/m)
})

test("list_stations filters, limits and validates", async () => {
  stubFetch(STATIONS)
  const all = await listStations(undefined, 1)
  assert.match(all, /^DMI — stations \(showing 1 of 2\)$/m)
  assert.match(all, /^- 06181: København \[synop\] \(55\.706, 12\.656\) — params: temp_dry, humidity, wind_speed, wind_dir$/m)
  const one = await listStations("tås", 10)
  assert.match(one, /^DMI — stations matching "tås" \(showing 1 of 1\)$/m)
  assert.match(one, /^- 06193: Tåsinge/m)
  await assert.rejects(() => listStations("nowhere"), /No DMI station matches "nowhere"/)
  await assert.rejects(() => listStations(undefined, 0), /limit must be an integer from 1 to 200/)
})

test("latest_observations keeps newest value per station and builds datetime window", async () => {
  stubFetch(OBS)
  const out = await latestObservations("temp_dry", undefined, 6, 10)
  assert.match(lastUrl, /\/collections\/observation\/items\?/)
  assert.match(lastUrl, /parameterId=temp_dry/)
  const dt = new URL(lastUrl).searchParams.get("datetime") ?? ""
  assert.match(dt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z\/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/)
  assert.match(lastUrl, /limit=1000/)
  assert.match(out, /^DMI — latest temp_dry observations \(last 6h, 2 stations, newest of 3 records\)$/m)
  const lines = out.split("\n").slice(1)
  assert.equal(lines.length, 2)
  assert.equal(lines[0], "- 06181: 4.2 (observed 2026-12-23T03:30:00Z)")
  assert.equal(lines[1], "- 06193: 3.1 (observed 2026-12-23T03:25:00Z)")
  await latestObservations("temp_dry", "06181", 6, 10)
  assert.match(lastUrl, /stationId=06181/)
  await assert.rejects(() => latestObservations("bad param"), /parameter must be a DMI parameter ID/)
  await assert.rejects(() => latestObservations("temp_dry", "x"), /station_id must look like a DMI station ID/)
})

test("latest_observations explains empty results", async () => {
  stubFetch({ type: "FeatureCollection", features: [] })
  await assert.rejects(() => latestObservations("temp_dry", undefined, 1, 5), /No DMI observations for parameter "temp_dry" in the last 1h/)
})

test("observation_history validates dates and sorts ascending", async () => {
  stubFetch(OBS)
  const out = await observationHistory("temp_dry", "06181", "2026-12-23T03:00:00Z", "2026-12-23T04:00:00Z")
  assert.match(lastUrl, /datetime=2026-12-23T03%3A00%3A00Z%2F2026-12-23T04%3A00%3A00Z/)
  assert.match(out, /^DMI — temp_dry at station 06181 \(2026-12-23T03:00:00Z to 2026-12-23T04:00:00Z, 3 records\)$/m)
  const lines = out.split("\n").slice(1)
  assert.equal(lines[0], "- 2026-12-23T03:20:00Z: 4")
  assert.equal(lines[1], "- 2026-12-23T03:25:00Z: 3.1")
  assert.equal(lines[2], "- 2026-12-23T03:30:00Z: 4.2")
  const ms = await observationHistory("temp_dry", "06181", "2026-12-23T03:00:00.000Z", "2026-12-23T04:00:00.000Z")
  assert.match(ms, /^DMI — temp_dry at station 06181/m)
  await assert.rejects(() => observationHistory("temp_dry", "06181", "yesterday"), /start must be an ISO date or datetime/)
})

test("HTTP and network errors are clear", async () => {
  stubFetch({ error: "Bad Request", message: "parameter should be one of: x", status: 400 }, 400)
  await assert.rejects(() => listParameters(), /DMI responded HTTP 400: parameter should be one of: x/)
  globalThis.fetch = async () => {
    throw new Error("offline")
  }
  await assert.rejects(() => listParameters(), /DMI request failed: offline/)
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
  for (const required of ["list_parameters", "list_stations", "latest_observations", "observation_history"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

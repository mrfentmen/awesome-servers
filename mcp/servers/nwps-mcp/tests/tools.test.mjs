import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getGauge, getRiverLinks, getStageFlow, listGauges, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const LIST_URL =
  "https://api.water.noaa.gov/nwps/v1/gauges?bbox.xmin=-90.5&bbox.ymin=38.4&bbox.xmax=-90&bbox.ymax=38.8&srid=EPSG_4326"

const LIST = {
  gauges: [
    {
      lid: "ARNM7",
      usgsId: "07019300",
      name: "Meramec River at Arnold",
      state: { abbreviation: "MO", name: "Missouri" },
      latitude: 38.456666666667,
      longitude: -90.360555555556,
      status: { observed: { primary: 6.04, primaryUnit: "ft", floodCategory: "no_flooding" } },
    },
    {
      lid: "CSNM7",
      name: "Meramec River near Cook Station",
      state: { abbreviation: "MO", name: "Missouri" },
      latitude: 37.8,
      longitude: -91.4,
      status: { observed: { primary: 2.1, primaryUnit: "ft", floodCategory: "no_flooding" } },
    },
  ],
}

const GAUGE = {
  lid: "ARNM7",
  usgsId: "07019300",
  reachId: "5052497",
  name: "Meramec River at Arnold",
  rfc: { abbreviation: "NCRFC", name: "North Central River Forecast Center" },
  wfo: { abbreviation: "LSX", name: "St. Charles" },
  state: { abbreviation: "MO", name: "Missouri" },
  county: "Jefferson",
  timeZone: "CST6CDT",
  latitude: 38.456666666667,
  longitude: -90.360555555556,
  status: {
    observed: { primary: 6.04, primaryUnit: "ft", secondary: 7.76, secondaryUnit: "kcfs", floodCategory: "no_flooding", validTime: "2026-12-22T04:30:00Z" },
    forecast: { primary: -999, primaryUnit: "", secondary: -999, secondaryUnit: "", floodCategory: "fcst_not_current", validTime: "0001-01-01T00:00:00Z" },
  },
  flood: {
    stageUnits: "ft",
    flowUnits: "cfs",
    categories: {
      action: { stage: 22 },
      minor: { stage: 24 },
      moderate: { stage: 35 },
      major: { stage: 38 },
    },
    crests: {
      historic: [
        { occurredTime: "2015-12-31T18:00:00Z", stage: 47.26 },
        { occurredTime: "2017-05-03T22:15:00Z", stage: 45.62 },
        { occurredTime: "1993-08-01T00:00:00Z", stage: 45.3 },
        { occurredTime: "1982-12-06T00:00:00Z", stage: 43.9 },
      ],
    },
  },
  upstreamLid: "VLLM7",
  downstreamLid: "GRVM7",
}

const STAGEFLOW = {
  observed: {
    pedts: "HGIRG",
    issuedTime: "2026-12-22T05:00:00Z",
    primaryName: "Stage",
    primaryUnits: "ft",
    secondaryName: "Flow",
    secondaryUnits: "kcfs",
    data: [
      { validTime: "2026-12-21T04:00:00Z", primary: 5.8, secondary: -999 },
      { validTime: "2026-12-22T05:00:00Z", primary: 6.12, secondary: 7.9 },
    ],
  },
  forecast: {
    pedts: "HGIFF",
    issuedTime: "2026-12-22T05:00:00Z",
    primaryName: "Stage",
    primaryUnits: "ft",
    secondaryName: "Flow",
    secondaryUnits: "kcfs",
    data: [{ validTime: "2026-12-23T05:00:00Z", primary: 6.3, secondary: -999 }],
  },
}

const RIVERFLOW = {
  startingPoint: { LID: "ARNM7", Name: "Meramec River at Arnold" },
  upstream: [
    { LID: "VLLM7", Name: "Meramec River at Valley Park" },
    { LID: "ERKM7", Name: "Meramec River near Eureka" },
  ],
  downstream: [{ LID: "GRVM7", Name: "Meramec River near Byrnesville" }],
}

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u === LIST_URL) return json(LIST)
    if (u === "https://api.water.noaa.gov/nwps/v1/gauges/ARNM7") return json(GAUGE)
    if (u === "https://api.water.noaa.gov/nwps/v1/gauges/ARNM7/stageflow") return json(STAGEFLOW)
    if (u === "https://api.water.noaa.gov/nwps/v1/gauges/ARNM7/riverflow") return json(RIVERFLOW)
    if (u === "https://api.water.noaa.gov/nwps/v1/gauges/NOPE1") return json({ message: "[NOPE1] could not find gauge ID" }, 404)
    return json({ message: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_gauges formats gauges, filters, limits and validates the box", async () => {
  const all = await listGauges({ min_longitude: -90.5, min_latitude: 38.4, max_longitude: -90.0, max_latitude: 38.8 })
  assert.match(all, /^NWPS gauges — 2 matches of 2 in bbox \[-90\.5, 38\.4, -90, 38\.8\]$/m)
  assert.match(all, /^ARNM7 — Meramec River at Arnold — MO — USGS 07019300 — 38\.4567, -90\.3606 — observed: 6\.04 ft \(no_flooding\)$/m)
  const one = await listGauges({ min_longitude: -90.5, min_latitude: 38.4, max_longitude: -90.0, max_latitude: 38.8, query: "cook" })
  assert.match(one, /1 match of 2/)
  assert.doesNotMatch(one, /^ARNM7 — /m)
  const limited = await listGauges({ min_longitude: -90.5, min_latitude: 38.4, max_longitude: -90.0, max_latitude: 38.8, limit: 1 })
  assert.match(limited, /2 matches of 2 in bbox \[[^\]]+\] \(showing 1\)/)
  await assert.rejects(
    () => listGauges({ min_longitude: -90, min_latitude: 38, max_longitude: -91, max_latitude: 39 }),
    /min_longitude must be less than max_longitude/
  )
  await assert.rejects(
    () => listGauges({ min_longitude: -90, min_latitude: 38, max_longitude: -89, max_latitude: 39, limit: 0 }),
    /limit must be an integer between 1 and 200/
  )
  await assert.rejects(() => listGauges({ min_longitude: -190, min_latitude: 38, max_longitude: -89, max_latitude: 39 }), /between -180 and 180/)
})

test("get_gauge formats metadata, status, flood stages and crests", async () => {
  const out = await getGauge({ gauge_id: "arnm7" })
  assert.match(out, /^# Meramec River at Arnold \(ARNM7\)$/m)
  assert.match(out, /USGS ID: 07019300 · Reach ID: 5052497/)
  assert.match(out, /Place: Missouri, Jefferson County/)
  assert.match(out, /Location: 38\.4567, -90\.3606 · CST6CDT/)
  assert.match(out, /Observed: 6\.04 ft \/ 7\.76 kcfs — no_flooding \(2026-12-22T04:30:00Z\)/)
  assert.match(out, /Forecast: n\/a — fcst_not_current/)
  assert.match(out, /Flood stages \(ft\): action 22, minor 24, moderate 35, major 38/)
  assert.match(out, /Top historic crests \(ft\): 47\.26 \(2015-12-31\), 45\.62 \(2017-05-03\), 45\.3 \(1993-08-01\)/)
  assert.match(out, /Source: https:\/\/water\.noaa\.gov\/gauges\/arnm7/)
  await assert.rejects(() => getGauge({ gauge_id: "NOPE1" }), /NWPS responded HTTP 404: \[NOPE1\] could not find gauge ID/)
  await assert.rejects(() => getGauge({ gauge_id: "bad id!" }), /gauge_id must be 3-20 letters or digits/)
  await assert.rejects(() => getGauge({ gauge_id: "" }), /must not be empty/)
})

test("get_stage_flow shows latest points and get_river_links lists neighbours", async () => {
  const sf = await getStageFlow({ gauge_id: "ARNM7", points: 1 })
  assert.match(sf, /^Observed \(HGIRG\) — issued 2026-12-22T05:00:00Z$/m)
  assert.match(sf, /Showing the last 1 of 2 points\./)
  assert.match(sf, /^- 2026-12-22T05:00:00Z — 6\.12 ft \/ 7\.9 kcfs$/m)
  assert.doesNotMatch(sf, /2026-12-21T04:00:00Z/)
  assert.match(sf, /^Forecast \(HGIFF\) — issued 2026-12-22T05:00:00Z$/m)
  assert.match(sf, /^- 2026-12-23T05:00:00Z — 6\.3 ft$/m)
  await assert.rejects(() => getStageFlow({ gauge_id: "ARNM7", points: 0 }), /points must be an integer between 1 and 50/)

  const links = await getRiverLinks({ gauge_id: "ARNM7" })
  assert.match(links, /^# River links for ARNM7 — Meramec River at Arnold$/m)
  assert.match(links, /^Upstream \(2\):\n- VLLM7 — Meramec River at Valley Park\n- ERKM7 — Meramec River near Eureka$/m)
  assert.match(links, /^Downstream \(1\):\n- GRVM7 — Meramec River near Byrnesville$/m)
})

test("caching and HTTP errors are clear", async () => {
  await getGauge({ gauge_id: "ARNM7" })
  await getGauge({ gauge_id: "ARNM7" })
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("server down", { status: 503 })
  await assert.rejects(() => getGauge({ gauge_id: "ARNM7" }), /NWPS responded HTTP 503/)
  resetCache()
  globalThis.fetch = async () => {
    throw new Error("network down")
  }
  await assert.rejects(() => getGauge({ gauge_id: "ARNM7" }), /NWPS request failed: network down/)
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
  for (const required of ["list_gauges", "get_gauge", "get_stage_flow", "get_river_links"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

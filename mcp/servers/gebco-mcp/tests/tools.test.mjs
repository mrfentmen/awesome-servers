import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { listFormats, listGrids, listLayers, mapUrl, parseCapabilities, parseFormats, parseGrids } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const CAPS = `<?xml version="1.0" encoding="UTF-8"?>
<WMS_Capabilities version="1.3.0" xmlns="http://www.opengis.net/wms">
<Service><Name>WMS</Name><Title>GEBCO WMS</Title></Service>
<Capability><Layer><Title>Root</Title>
<Layer queryable="1">
  <Name>GEBCO_Grid</Name>
  <Title>This is a WMS for the GEBCO global bathymetric grid</Title>
  <Abstract>Global bathymetric grid.</Abstract>
</Layer>
<Layer queryable="0">
  <Name>GEBCO_LATEST</Name>
  <Title>GEBCO Grid shaded relief</Title>
</Layer>
<Layer queryable="1">
  <Name>GEBCO_LATEST_2</Name>
  <Title>GEBCO Grid colour-shaded for elevation</Title>
</Layer>
</Layer></Capability>
</WMS_Capabilities>`

const GRIDS = [
  {
    id: 1,
    order: 0,
    name: "gebco_2026_global",
    group_name: "GEBCO 2026",
    display_name: "Global",
    description: "Global grid of elevation values in meters on a 15 arc-second interval grid. Published April 2026.",
    wms_url: "https://wms.gebco.net/mapserv",
    wms_layer: "gebco_latest",
    x_min: -180,
    x_max: 360,
    y_min: -90,
    y_max: 90,
    data_sources: [{ id: 1, name: "gebco_2026", display_name: "Bathymetry", wms_layer: "gebco_latest" }],
  },
  {
    id: 2,
    name: "gebco_2026_north_polar",
    group_name: "GEBCO 2026",
    display_name: "North Polar",
    description: "Regional compilation.",
    wms_layer: "GEBCO_NORTH_POLAR_VIEW_ice_2024",
    x_min: -2910000,
    x_max: 2910000,
    y_min: -2910000,
    y_max: 2910000,
    data_sources: [],
  },
]

const FORMATS = [
  { id: 1, name: "netcdf", display_name: "NetCDF", category: "Data" },
  { id: 3, name: "ascii", display_name: "ASCII", category: "Data" },
]

function stubFetch() {
  globalThis.fetch = async (url) => {
    const u = String(url)
    if (u.includes("GetCapabilities")) return new Response(CAPS, { status: 200 })
    if (u.endsWith("/api/grids")) return new Response(JSON.stringify(GRIDS), { status: 200 })
    if (u.endsWith("/api/formats")) return new Response(JSON.stringify(FORMATS), { status: 200 })
    return new Response("not found", { status: 404 })
  }
}

test("parsers read WMS capabilities, grids and formats", () => {
  const layers = parseCapabilities(CAPS)
  assert.deepEqual(layers.map((l) => l.name), ["GEBCO_Grid", "GEBCO_LATEST", "GEBCO_LATEST_2"])
  assert.equal(layers[0].queryable, true)
  assert.equal(layers[1].queryable, false)
  assert.equal(layers[0].abstract, "Global bathymetric grid.")
  assert.throws(() => parseCapabilities("<html/>"), /did not return XML/)

  const grids = parseGrids(GRIDS)
  assert.equal(grids.length, 2)
  assert.equal(grids[0].id, 1)
  assert.equal(grids[0].displayName, "Global")
  assert.equal(grids[0].groupName, "GEBCO 2026")
  assert.equal(grids[0].wmsLayer, "gebco_latest")
  assert.equal(grids[0].xMin, -180)
  assert.equal(grids[0].sources[0].displayName, "Bathymetry")
  assert.throws(() => parseGrids({}), /unexpected response/)

  const formats = parseFormats(FORMATS)
  assert.equal(formats.length, 2)
  assert.equal(formats[0].displayName, "NetCDF")
  assert.equal(formats[1].category, "Data")
  assert.throws(() => parseFormats([]), /no formats/)
})

test("list tools format layers, grids and formats", async () => {
  stubFetch()
  const layers = await listLayers()
  assert.match(layers, /^GEBCO — WMS layers at wms\.gebco\.net \(3\)$/m)
  assert.match(layers, /^- GEBCO_LATEST: GEBCO Grid shaded relief$/m)
  assert.match(layers, /^- GEBCO_LATEST_2: GEBCO Grid colour-shaded for elevation \(queryable\)$/m)
  assert.match(layers, /does not return numeric point values/)

  const grids = await listGrids()
  assert.match(grids, /^GEBCO — downloadable grids on download\.gebco\.net \(2\)$/m)
  assert.match(grids, /^- 1: GEBCO 2026 Global \(gebco_2026_global\) — WMS layer gebco_latest; bounds -180\.\.360, -90\.\.90 — Global grid of elevation values/m)
  assert.match(grids, /^- 2: GEBCO 2026 North Polar \(gebco_2026_north_polar\) — WMS layer GEBCO_NORTH_POLAR_VIEW_ice_2024; bounds -2910000\.\.2910000, -2910000\.\.2910000 — Regional compilation\.$/m)

  const formats = await listFormats()
  assert.match(formats, /^GEBCO — download formats on download\.gebco\.net \(2\)$/m)
  assert.match(formats, /^- 1: NetCDF \(netcdf\) — Data$/m)
})

test("mapUrl validates layer and bounds and builds a WMS 1.3.0 GetMap URL", async () => {
  stubFetch()
  const out = await mapUrl("GEBCO_LATEST_2", 50, -10, 55, 0, 800, 600)
  const lines = out.split("\n")
  assert.equal(lines[0], "GEBCO — WMS map URL (GEBCO_LATEST_2, lat 50..55, lon -10..0, 800x600)")
  const url = new URL(lines[1])
  assert.equal(url.origin + url.pathname, "https://wms.gebco.net/mapserv")
  assert.equal(url.searchParams.get("service"), "WMS")
  assert.equal(url.searchParams.get("version"), "1.3.0")
  assert.equal(url.searchParams.get("request"), "GetMap")
  assert.equal(url.searchParams.get("layers"), "GEBCO_LATEST_2")
  assert.equal(url.searchParams.get("crs"), "EPSG:4326")
  assert.equal(url.searchParams.get("bbox"), "50,-10,55,0")
  assert.equal(url.searchParams.get("width"), "800")
  assert.equal(url.searchParams.get("height"), "600")
  assert.equal(url.searchParams.get("format"), "image/png")

  await assert.rejects(() => mapUrl("NOPE", 0, 0, 10, 10), /Unknown GEBCO WMS layer "NOPE"\. Available layers: GEBCO_Grid, GEBCO_LATEST, GEBCO_LATEST_2/)
  await assert.rejects(() => mapUrl("GEBCO_LATEST", 10, 0, 5, 10), /lat_min and lat_max must satisfy/)
  await assert.rejects(() => mapUrl("GEBCO_LATEST", 0, -181, 10, 10), /lon_min and lon_max must satisfy|Invalid/)
  await assert.rejects(() => mapUrl("GEBCO_LATEST", 0, 0, 10, 10, 10), /width must be an integer from 64 to 4096/)
})

test("HTTP errors are clear", async () => {
  globalThis.fetch = async () => new Response("down", { status: 503 })
  await assert.rejects(() => listLayers(), /GEBCO responded HTTP 503/)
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
  for (const required of ["list_layers", "list_grids", "list_formats", "map_url"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

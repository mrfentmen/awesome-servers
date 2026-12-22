import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { depthAt, depthAtMany, depthTransect, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

// Fixture depths keyed by the requested centre point of the GetFeatureInfo bbox.
const GRID = [
  { lat: 45, lon: -5, depth: -4718.8 },
  { lat: 60, lon: 0, depth: -146.7 },
  { lat: 52, lon: -5, depth: 56.0 },
]

let fetchCalls = 0
const seen = []
function stubFetch() {
  fetchCalls = 0
  seen.length = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const url = new URL(String(rawUrl))
    seen.push(url)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (url.origin + url.pathname !== "https://ows.emodnet-bathymetry.eu/wms") return json({}, 404)
    if (url.searchParams.get("request") !== "GetFeatureInfo") return json({ error: "bad request" }, 400)
    const bbox = (url.searchParams.get("bbox") ?? "").split(",").map(Number)
    const lat = (bbox[0] + bbox[2]) / 2
    const lon = (bbox[1] + bbox[3]) / 2
    const hit = GRID.find((g) => Math.abs(g.lat - lat) < 1e-6 && Math.abs(g.lon - lon) < 1e-6)
    const features = hit ? [{ type: "Feature", properties: { Depth: hit.depth } }] : []
    return json({ type: "FeatureCollection", features })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("depth_at sends a valid GetFeatureInfo request and formats depth and elevation", async () => {
  const sea = await depthAt({ lat: 45, lon: -5 })
  assert.match(sea, /^EMODnet mean bathymetry — 45, -5$/m)
  assert.match(sea, /^45\.000, -5\.000 — depth 4718\.8 m below sea level$/m)
  const url = seen[0]
  assert.equal(url.searchParams.get("service"), "WMS")
  assert.equal(url.searchParams.get("version"), "1.3.0")
  assert.equal(url.searchParams.get("request"), "GetFeatureInfo")
  assert.equal(url.searchParams.get("layers"), "emodnet:mean")
  assert.equal(url.searchParams.get("query_layers"), "emodnet:mean")
  assert.equal(url.searchParams.get("info_format"), "application/json")
  assert.equal(url.searchParams.get("crs"), "EPSG:4326")
  assert.equal(url.searchParams.get("bbox"), "44.8,-5.2,45.2,-4.8")
  assert.equal(url.searchParams.get("width"), "101")
  assert.equal(url.searchParams.get("height"), "101")
  assert.equal(url.searchParams.get("i"), "50")
  assert.equal(url.searchParams.get("j"), "50")

  const land = await depthAt({ lat: 52, lon: -5 })
  assert.match(land, /^52\.000, -5\.000 — elevation 56\.0 m above sea level$/m)

  const none = await depthAt({ lat: 0, lon: -30 })
  assert.match(none, /no data \(EMODnet mean bathymetry covers European seas/)

  await assert.rejects(() => depthAt({ lat: 91, lon: 0 }), /lat must be between -90 and 90/)
  await assert.rejects(() => depthAt({ lat: 0, lon: 181 }), /lon must be between -180 and 180/)
})

test("depth_at_many checks every point and reports mixed results", async () => {
  const out = await depthAtMany({ points: [{ lat: 45, lon: -5 }, { lat: 0, lon: -30 }, { lat: 52, lon: -5 }] })
  assert.match(out, /^EMODnet mean bathymetry — 3 points$/m)
  assert.match(out, /depth 4718\.8 m below sea level/)
  assert.match(out, /0\.000, -30\.000 — no data/)
  assert.match(out, /elevation 56\.0 m above sea level/)

  await assert.rejects(() => depthAtMany({ points: [] }), /1 to 12/)
  await assert.rejects(() => depthAtMany({ points: Array.from({ length: 13 }, () => ({ lat: 0, lon: 0 })) }), /1 to 12/)
  await assert.rejects(() => depthAtMany({ points: [{ lat: 0, lon: 200 }] }), /lon must be between -180 and 180/)
})

test("depth_transect samples evenly spaced points and reports distance", async () => {
  const out = await depthTransect({ start_lat: 45, start_lon: -5, end_lat: 60, end_lon: 0, samples: 3 })
  assert.match(out, /^EMODnet mean bathymetry transect — 3 samples over [\d.]+ km \(great-circle\)$/m)
  assert.equal(seen.length, 3)
  const lines = out.split("\n").filter((l) => /^\d+\. /.test(l))
  assert.equal(lines.length, 3)
  assert.match(lines[0], /^1\. 45\.000, -5\.000 — depth 4718\.8 m below sea level$/)
  assert.match(lines[1], /^2\. 52\.500, -2\.500 — no data/)
  assert.match(lines[2], /^3\. 60\.000, 0\.000 — depth 146\.7 m below sea level$/)
  assert.deepEqual(
    seen.map((u) => u.searchParams.get("bbox")),
    ["44.8,-5.2,45.2,-4.8", "52.3,-2.7,52.7,-2.3", "59.8,-0.2,60.2,0.2"]
  )

  await assert.rejects(() => depthTransect({ start_lat: 45, start_lon: -5, end_lat: 60, end_lon: 0, samples: 1 }), /between 2 and 20/)
  await assert.rejects(() => depthTransect({ start_lat: 45, start_lon: -5, end_lat: 60, end_lon: 0, samples: 21 }), /between 2 and 20/)
  await assert.rejects(() => depthTransect({ start_lat: -91, start_lon: 0, end_lat: 0, end_lon: 0 }), /lat must be between -90 and 90/)
})

test("caching and HTTP errors are clear", async () => {
  await depthAt({ lat: 45, lon: -5 })
  await depthAt({ lat: 45, lon: -5 })
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("down", { status: 503 })
  await assert.rejects(() => depthAt({ lat: 45, lon: -5 }), /EMODnet responded HTTP 503/)
  resetCache()
  globalThis.fetch = async () => new Response("<html>error</html>", { status: 200 })
  await assert.rejects(() => depthAt({ lat: 45, lon: -5 }), /non-JSON reply/)
  resetCache()
  globalThis.fetch = async () => new Response(JSON.stringify({ nope: true }), { status: 200 })
  await assert.rejects(() => depthAt({ lat: 45, lon: -5 }), /unexpected reply/)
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
  for (const required of ["depth_at", "depth_at_many", "depth_transect"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { listDevices, listMeasurements, recentMeasurements, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const NOW = Date.UTC(2026, 11, 22, 12, 0, 0)
const realNow = Date.now

const MEASUREMENTS = [
  { id: 1, value: 40, unit: "cpm", captured_at: "2026-12-22T10:00:00.000Z", latitude: 35.68, longitude: 139.76, device_id: 65002 },
  { id: 2, value: 0.12, unit: "usv", captured_at: "2026-12-22T11:00:00.000Z", latitude: 35.69, longitude: 139.77, device_id: 65002 },
  { id: 3, value: 5, unit: "cpm", captured_at: "2030-01-01T00:00:00.000Z", latitude: 51.3, longitude: 6.5, device_id: 277 },
  { id: 4, value: 30, unit: "cpm", captured_at: "2026-12-20T00:00:00.000Z", latitude: 43.8, longitude: -78.9, device_id: 65049 },
  { id: 5, value: 38, unit: "cpm", captured_at: "2026-12-22T11:30:00.000Z", latitude: 37.49, longitude: 139.92, device_id: 1 },
]

const DEVICES = [
  { id: 69, manufacturer: "Bosean", model: "FS5000", sensor: "J321" },
  { id: 65002, manufacturer: "RadPro", model: "Inspector", sensor: "SBM-20" },
]

let fetchCalls = 0
const seenUrls = []
function stubFetch() {
  fetchCalls = 0
  seenUrls.length = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    seenUrls.push(u)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u.startsWith("https://api.safecast.org/measurements.json")) {
      const p = new URL(u).searchParams
      let arr = MEASUREMENTS
      const dev = p.get("device_id")
      if (dev) arr = arr.filter((m) => String(m.device_id) === dev)
      return json(arr)
    }
    if (u === "https://api.safecast.org/devices.json") return json(DEVICES)
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  Date.now = () => NOW
  resetCache()
  stubFetch()
})

test.after(() => {
  Date.now = realNow
})

test("list_measurements builds query params and formats readings", async () => {
  const out = await listMeasurements({})
  assert.equal(seenUrls[0], "https://api.safecast.org/measurements.json?per_page=20&page=1")
  assert.match(out, /^Safecast measurements — 5 readings \(page 1\)$/m)
  assert.match(out, /^#1 — 2026-12-22T10:00:00\.000Z — 40 cpm — 35\.68000, 139\.76000 — device 65002$/m)
  assert.match(out, /^#2 — 2026-12-22T11:00:00\.000Z — 0\.12 usv — 35\.69000, 139\.77000 — device 65002$/m)

  const filtered = await listMeasurements({ since: "2026-12-01", until: "2026-12-21", device_id: 65002, per_page: 3, page: 2 })
  assert.equal(
    seenUrls[1],
    "https://api.safecast.org/measurements.json?per_page=3&page=2&since=2026-12-01&until=2026-12-21&device_id=65002"
  )
  assert.match(filtered, /^Safecast measurements — 2 readings \(page 2, device 65002, since 2026-12-01, until 2026-12-21\)$/m)

  await assert.rejects(() => listMeasurements({ since: "12/01/2026" }), /since must be an ISO date/)
  await assert.rejects(() => listMeasurements({ since: "2026-12-22", until: "2026-12-01" }), /since must not be after until/)
  await assert.rejects(() => listMeasurements({ device_id: 0 }), /device_id must be a positive integer/)
  await assert.rejects(() => listMeasurements({ per_page: 101 }), /per_page must be an integer between 1 and 100/)
})

test("recent_measurements filters by time window and unit and drops bogus future rows", async () => {
  const out = await recentMeasurements({ hours: 24, limit: 10 })
  assert.match(seenUrls[0], /^https:\/\/api\.safecast\.org\/measurements\.json\?per_page=100&page=1&since=2026-12-21T12%3A00%3A00\.000Z$/)
  assert.match(out, /^Safecast recent readings — last 24h, showing 3 valid readings$/m)
  assert.match(out, /^#1 — /m)
  assert.match(out, /^#2 — /m)
  assert.match(out, /^#5 — /m)
  assert.doesNotMatch(out, /^#3 — /m)
  assert.doesNotMatch(out, /^#4 — /m)

  const usv = await recentMeasurements({ hours: 24, unit: "USV" })
  assert.match(usv, /last 24h, unit USV, showing 1 valid readings/)
  assert.match(usv, /^#2 — .* — 0\.12 usv /m)
  assert.doesNotMatch(usv, /^#1 — /m)

  const none = await recentMeasurements({ hours: 1, unit: "celcius" })
  assert.match(none, /^No Safecast readings found in the last 1 hour with unit "celcius"\.$/)
  await assert.rejects(() => recentMeasurements({ hours: 0 }), /hours must be between 1 and 720/)
  await assert.rejects(() => recentMeasurements({ limit: 0 }), /limit must be an integer between 1 and 100/)
})

test("list_devices lists devices and caching/errors work", async () => {
  const out = await listDevices()
  assert.match(out, /^Safecast devices — 2$/m)
  assert.match(out, /^#69 — Bosean FS5000 — sensor J321$/m)
  assert.match(out, /^#65002 — RadPro Inspector — sensor SBM-20$/m)

  await listDevices()
  await listDevices()
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("server down", { status: 503 })
  await assert.rejects(() => listDevices(), /Safecast responded HTTP 503/)
  resetCache()
  globalThis.fetch = async () => new Response("not json", { status: 200 })
  await assert.rejects(() => listDevices(), /Safecast returned invalid JSON/)
  resetCache()
  globalThis.fetch = async () => {
    throw new Error("offline")
  }
  await assert.rejects(() => listDevices(), /Safecast request failed: offline/)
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
  for (const required of ["list_measurements", "recent_measurements", "list_devices"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

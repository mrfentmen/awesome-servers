import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getEvent, listCatalogs, listEvents, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const DETAIL_URL = "https://gwosc.org/eventapi/json/GWTC-3-confident/GW230601_095919/v1"

const ALL_EVENTS = {
  events: {
    "GW230601_095919-v1": {
      commonName: "GW230601_095919",
      version: 1,
      "catalog.shortName": "GWTC-3-confident",
      GPS: 1369994399.0,
      jsonurl: DETAIL_URL,
      mass_1_source: 35,
      mass_2_source: 25,
      total_mass_source: 60,
      chirp_mass_source: 27.1,
      network_matched_filter_snr: 12.5,
      luminosity_distance: 1200,
      redshift: 0.2,
      chi_eff: null,
      far: null,
    },
    "GW250114_082203-v1": {
      commonName: "GW250114_082203",
      version: 1,
      "catalog.shortName": "O4_Discovery_Papers",
      GPS: 1420878141.2,
      jsonurl: "https://gwosc.org/eventapi/json/O4_Discovery_Papers/GW250114_082203/v1",
      mass_1_source: 33.6,
      mass_2_source: 32,
      total_mass_source: 65.6,
      chirp_mass_source: 28.1,
      network_matched_filter_snr: 24.0,
      luminosity_distance: 410,
      redshift: 0.09,
      far: 1e-12,
    },
    "GW150914_095045-v1": {
      commonName: "GW150914_095045",
      version: 1,
      "catalog.shortName": "GWTC-1-confident",
      GPS: 1126259462.4,
      jsonurl: null,
      mass_1_source: 36,
      mass_2_source: 29,
      total_mass_source: 65,
      chirp_mass_source: 28.6,
      network_matched_filter_snr: 24,
      luminosity_distance: 410,
    },
  },
}

const DETAIL = {
  events: {
    "GW230601_095919-v1": {
      ...ALL_EVENTS.events["GW230601_095919-v1"],
      gracedb_id: "S230601a",
      mass_1_source_lower: -4.3,
      mass_1_source_upper: 8.2,
      luminosity_distance_lower: -400,
      luminosity_distance_upper: 500,
      far: 0.0001,
      far_lower: -0.0001,
      far_upper: 0.0002,
    },
  },
}

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u === "https://gwosc.org/eventapi/json/allevents/") return json(ALL_EVENTS)
    if (u === DETAIL_URL) return json(DETAIL)
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_catalogs groups events by catalog and counts them", async () => {
  const out = await listCatalogs()
  assert.match(out, /^GWOSC catalogs — 3 catalogs, 3 events$/m)
  assert.match(out, /^GWTC-1-confident — 1 event$/m)
  assert.match(out, /^GWTC-3-confident — 1 event$/m)
  assert.match(out, /^O4_Discovery_Papers — 1 event$/m)
  assert.match(out, /Use a catalog name with list_events/)
})

test("list_events filters by catalog and search, newest first, with limit", async () => {
  const all = await listEvents({ limit: 2 })
  assert.match(all, /^GWOSC events — 3 matches of 3, showing newest 2$/m)
  assert.match(all, /^GW250114_082203 — O4_Discovery_Papers — GPS 1420878141\.2 .* — masses 33\.6\+32 Msun \(total 65\.6, chirp 28\.1\) — SNR 24 — distance 410 Mpc$/m)
  assert.doesNotMatch(all, /GW150914_095045/)

  const cat = await listEvents({ catalog: "gwtc-3" })
  assert.match(cat, /1 match of 3 \(catalog~"gwtc-3"\)/)
  assert.match(cat, /^GW230601_095919 — GWTC-3-confident/m)

  const search = await listEvents({ search: "GW150914" })
  assert.match(search, /1 match of 3 \(search~"GW150914"\)/)
  assert.match(search, /^GW150914_095045 — GWTC-1-confident/m)

  const none = await listEvents({ search: "nope" })
  assert.match(none, /^No GWOSC events match search "nope"\./)

  await assert.rejects(() => listEvents({ limit: 0 }), /limit must be an integer between 1 and 100/)
  await assert.rejects(() => listEvents({ catalog: "x".repeat(61) }), /catalog must be 60 characters or fewer/)
})

test("get_event merges detail data and formats values with uncertainties", async () => {
  const out = await getEvent({ name: "gw230601_095919" })
  assert.match(out, /^# GW230601_095919$/m)
  assert.match(out, /^Catalog: GWTC-3-confident$/m)
  assert.match(out, /^Detected: GPS 1369994399 \(2023-06-05T09:59:59Z UTC approx\)$/m)
  assert.match(out, /^GraceDB ID: S230601a$/m)
  assert.match(out, /^Source masses: 35 \(-4\.3\/\+8\.2\) Msun \+ 25 Msun$/m)
  assert.match(out, /^Total source mass: 60 Msun$/m)
  assert.match(out, /^Luminosity distance: 1200 \(-400\/\+500\) Mpc$/m)
  assert.match(out, /^Redshift: 0\.2$/m)
  assert.match(out, /^False alarm rate: 0\.0001 \(-0\.0001\/\+0\.0002\)$/m)
  assert.ok(out.includes(`Source: ${DETAIL_URL}`))

  const simple = await getEvent({ name: "GW150914_095045" })
  assert.match(simple, /^# GW150914_095045$/m)
  assert.match(simple, /^Chirp mass: 28\.6 Msun$/m)
  await assert.rejects(() => getEvent({ name: "GW000000" }), /unknown GWOSC event "GW000000"/)
  await assert.rejects(() => getEvent({ name: "" }), /name must not be empty/)
  await assert.rejects(() => getEvent({ name: "bad name!" }), /name must be 1-60/)
})

test("caching and HTTP errors are clear", async () => {
  await listCatalogs()
  await listEvents({})
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 503 })
  await assert.rejects(() => listCatalogs(), /GWOSC responded HTTP 503/)
  resetCache()
  globalThis.fetch = async () => new Response("not json", { status: 200 })
  await assert.rejects(() => listCatalogs(), /GWOSC request failed/)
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
  for (const required of ["list_catalogs", "list_events", "get_event"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

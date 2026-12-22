import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  geocodePlace,
  getWorshipPlace,
  haversine,
  listReligionTags,
  nearbyWorshipPlaces,
  searchWorshipPlaces,
  worshipStats,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const NOMINATIM_HIT = {
  place_id: 1,
  name: "Times Square",
  display_name: "Times Square, Manhattan, New York County, New York, 10036, United States",
  lat: "40.7570095",
  lon: "-73.9859724",
  type: "pedestrian",
  category: "highway",
  osm_type: "relation",
  osm_id: 14942838,
}

// Roughly: A is ~110 m from the origin, B ~330 m, C ~5.5 km (outside a 1000 m radius only because Overpass was told the radius).
const ORIGIN = { lat: 40.758, lon: -73.9855 }
const WORSHIP = {
  elements: [
    {
      type: "node",
      id: 101,
      lat: 40.759,
      lon: -73.9855,
      tags: {
        amenity: "place_of_worship",
        name: "Near Church",
        religion: "christian",
        denomination: "roman_catholic",
        "addr:housenumber": "15",
        "addr:street": "West 29th Street",
        "addr:postcode": "10016",
        phone: "+1-212-555-0100",
        website: "https://example.org",
      },
    },
    {
      type: "way",
      id: 202,
      center: { lat: 40.761, lon: -73.9855 },
      tags: { amenity: "place_of_worship", name: "Far Mosque", religion: "muslim", denomination: "sunni" },
    },
    {
      type: "node",
      id: 303,
      lat: 40.7595,
      lon: -73.9865,
      tags: { amenity: "place_of_worship", religion: "jewish" },
    },
  ],
}

let calls = []
function stubFetch(opts = {}) {
  calls = []
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(String(input))
    calls.push({ url: url.toString(), body: init.body ?? "", headers: init.headers ?? {} })
    if (url.hostname === "nominatim.openstreetmap.org") {
      if (opts.nominatim) return opts.nominatim(url)
      return new Response(JSON.stringify([NOMINATIM_HIT]), { status: 200, headers: { "content-type": "application/json" } })
    }
    if (url.hostname === "overpass.openstreetmap.fr") {
      if (opts.primaryDown !== false) return new Response("busy", { status: 502 })
      return new Response(JSON.stringify(WORSHIP), { status: 200 })
    }
    if (url.hostname === "maps.mail.ru") {
      return new Response(JSON.stringify(WORSHIP), { status: 200 })
    }
    return new Response("nope", { status: 503 })
  }
}

test.beforeEach(() => stubFetch())

test("haversine computes metres between two points", () => {
  const d = haversine(40.758, -73.9855, 40.759, -73.9855)
  assert.ok(d > 100 && d < 120, `expected ~111 m, got ${d}`)
})

test("nearby_worship_places falls back across mirrors, sorts nearest first and renders tags", async () => {
  const out = await nearbyWorshipPlaces({ ...ORIGIN, radius_m: 1000, limit: 3 })
  assert.equal(calls[0].url, "https://overpass.openstreetmap.fr/api/interpreter")
  assert.equal(calls[1].url, "https://maps.mail.ru/osm/tools/overpass/api/interpreter")
  assert.match(decodeURIComponent(calls[0].body), /\["amenity"="place_of_worship"\]\(around:1000,40\.758,-73\.9855\)/)
  assert.match(out, /1\. Near Church — 111 m/)
  assert.match(out, /2\. \(unnamed — jewish\) — 187 m/)
  assert.match(out, /3\. Far Mosque — 334 m/)
  assert.match(out, /christian · roman_catholic · node\/101/)
  assert.match(out, /Address: 15 West 29th Street, 10016/)
  assert.match(out, /Phone: \+1-212-555-0100 · Website: https:\/\/example\.org/)
  assert.match(out, /https:\/\/www\.openstreetmap\.org\/way\/202/)
  assert.match(out, /showing 3 nearest/)
})

test("religion and denomination filters are added to the Overpass query", async () => {
  await nearbyWorshipPlaces({ ...ORIGIN, religion: "muslim", denomination: "sunni", limit: 1 })
  const q = decodeURIComponent(calls[0].body)
  assert.match(q, /\["religion"="muslim"\]/)
  assert.match(q, /\["denomination"="sunni"\]/)
})

test("unsafe filter values and bad coordinates are rejected before any request", async () => {
  await assert.rejects(() => nearbyWorshipPlaces({ ...ORIGIN, religion: 'muslim"]; out;' }), /religion must use letters/)
  await assert.rejects(() => nearbyWorshipPlaces({ lat: 91, lon: 0 }), /lat must be between -90 and 90/)
  await assert.rejects(() => nearbyWorshipPlaces({ ...ORIGIN, radius_m: 99999 }), /radius_m must be between 50 and 10000/)
  assert.equal(calls.length, 0)
})

test("all mirrors failing gives a clear error", async () => {
  globalThis.fetch = async () => new Response("busy", { status: 502 })
  await assert.rejects(() => nearbyWorshipPlaces(ORIGIN), /Overpass request failed on all mirrors/)
})

test("geocode_place and search_worship_places use Nominatim then Overpass", async () => {
  const geo = await geocodePlace("Times Square, New York")
  assert.match(geo.text, /1\. Times Square/)
  assert.match(geo.text, /40\.75701, -73\.98597/)
  assert.match(geo.text, /openstreetmap\.org\/relation\/14942838/)
  assert.equal(geo.top.lat, 40.7570095)

  calls = []
  const found = await searchWorshipPlaces({ place: "Times Square, New York", radius_m: 1500, religion: "christian", limit: 3 })
  assert.match(calls[0].url, /nominatim\.openstreetmap\.org\/search\?format=jsonv2&limit=1&q=Times/)
  assert.match(found, /^Around Times Square, Manhattan, New York County, New York, 10036, United States \(40\.75701, -73\.98597\)/)
  assert.match(found, /Near Church/)
  assert.ok(calls[1].body.length > 0)
})

test("search_worship_places says so when the place is unknown", async () => {
  stubFetch({ nominatim: () => new Response(JSON.stringify([]), { status: 200 }) })
  const out = await searchWorshipPlaces({ place: "Nonexistentville Qzx" })
  assert.match(out, /No place found for "Nonexistentville Qzx"/)
  assert.equal(calls.filter((c) => c.url.includes("overpass")).length, 0)

  const geo = await geocodePlace("Nonexistentville Qzx")
  assert.match(geo.text, /No place found/)
  assert.equal(geo.top, undefined)
})

test("worship_stats counts religions and denominations", async () => {
  const out = await worshipStats({ ...ORIGIN, radius_m: 2000 })
  assert.match(out, /Places of worship within 2000 m of 40\.758, -73\.9855 — 3 mapped features/)
  assert.match(out, /christian: 1/)
  assert.match(out, /muslim: 1/)
  assert.match(out, /\(not tagged\): 1/)
  assert.match(out, /roman_catholic: 1/)
  assert.match(out, /sunni: 1/)
})

test("get_worship_place finds the right element type and lists tags", async () => {
  const out = await getWorshipPlace("way", 202)
  assert.match(out, /^Far Mosque/)
  assert.match(out, /way\/202/)
  assert.match(out, /religion: muslim/)
  assert.match(out, /denomination: sunni/)
  assert.match(out, /https:\/\/www\.openstreetmap\.org\/way\/202/)

  await assert.rejects(() => getWorshipPlace("node", 202), /has no node with id 202/)
  await assert.rejects(() => getWorshipPlace("area", 1), /osm_type must be node, way or relation/)
  await assert.rejects(() => getWorshipPlace("node", 0), /osm_id must be a positive whole number/)
})

test("list_religion_tags returns the reference list", () => {
  const out = listReligionTags()
  assert.match(out, /religion= values/)
  assert.match(out, /christian — churches/)
  assert.match(out, /muslim: sunni, shia/)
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

test("server boots and registers its 6 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 6)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["nearby_worship_places", "search_worship_places", "geocode_place", "worship_stats", "get_worship_place", "list_religion_tags"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

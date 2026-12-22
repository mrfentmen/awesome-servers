import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getScene, listCollections, resetCache, searchScenes } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const COLLECTIONS = {
  collections: [
    {
      id: "sentinel-2-l2a",
      title: "Sentinel-2 Level-2A",
      description: "Sentinel-2 Level-2A surface reflectance.",
      extent: { spatial: { bbox: [[-180, -90, 180, 90]] }, temporal: { interval: [["2015-06-27T10:25:31.456000Z", null]] } },
    },
    {
      id: "landsat-c2-l2",
      title: "Landsat Collection 2 Level-2",
      description: "Landsat Collection 2 Level-2 surface reflectance and temperature.",
      extent: { spatial: { bbox: [[-180, -90, 180, 90]] }, temporal: { interval: [["1982-08-22T00:00:00Z", null]] } },
    },
  ],
}

const SCENE_ID = "S2B_18TWK_20261217_0_L2A"

const SCENE = {
  type: "Feature",
  id: SCENE_ID,
  collection: "sentinel-2-l2a",
  bbox: [-75.000223, 39.654566, -73.701671, 40.650743],
  properties: {
    datetime: "2026-12-17T15:52:06.631000Z",
    platform: "sentinel-2b",
    constellation: "sentinel-2",
    instruments: ["msi"],
    "eo:cloud_cover": 3.986394,
    gsd: 10,
    "proj:epsg": 32618,
  },
  assets: {
    visual: { title: "Visual", type: "image/tiff", href: "https://example.s3.amazonaws.com/visual.tif", roles: ["data"] },
    thumbnail: { title: "Thumbnail", type: "image/jpeg", href: "https://example.s3.amazonaws.com/thumb.jpg", roles: ["thumbnail"] },
  },
  links: [{ rel: "self", href: `https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/${SCENE_ID}` }],
}

const SEARCH = {
  type: "FeatureCollection",
  context: { limit: 2, matched: 330, returned: 1 },
  features: [SCENE],
}

let fetchCalls = 0
let lastSearchBody = null
function stubFetch() {
  fetchCalls = 0
  lastSearchBody = null
  globalThis.fetch = async (rawUrl, init = {}) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u === "https://earth-search.aws.element84.com/v1/collections") return json(COLLECTIONS)
    if (u === "https://earth-search.aws.element84.com/v1/search" && init.method === "POST") {
      lastSearchBody = JSON.parse(String(init.body))
      if (lastSearchBody.collections?.[0] === "naip") return json({ features: [], context: { matched: 0, returned: 0 } })
      return json(SEARCH)
    }
    if (u === `https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/${SCENE_ID}`) return json(SCENE)
    if (u.endsWith("/collections/sentinel-2-l2a/items/NOPE")) return json({ code: "NotFound", description: "Item not found" }, 404)
    return json({ description: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_collections lists collection ids, titles and start years", async () => {
  const out = await listCollections()
  assert.match(out, /^Earth Search STAC collections — 2$/m)
  assert.match(out, /^sentinel-2-l2a — Sentinel-2 Level-2A — data from 2015 — Sentinel-2 Level-2A surface reflectance\.$/m)
  assert.match(out, /^landsat-c2-l2 — Landsat Collection 2 Level-2 — data from 1982/m)
  assert.match(out, /Use a collection id with search_scenes\./)
})

test("search_scenes sends STAC search body and formats results", async () => {
  const out = await searchScenes({
    collection: "sentinel-2-l2a",
    west: -74.1,
    south: 40.6,
    east: -73.9,
    north: 40.8,
    start_date: "2026-12-01",
    end_date: "2026-12-20",
    max_cloud_cover: 10,
    limit: 1,
  })
  assert.deepEqual(lastSearchBody, {
    collections: ["sentinel-2-l2a"],
    bbox: [-74.1, 40.6, -73.9, 40.8],
    limit: 1,
    datetime: "2026-12-01T00:00:00Z/2026-12-20T23:59:59Z",
    query: { "eo:cloud_cover": { lte: 10 } },
  })
  assert.match(out, /^Earth Search scenes — matched 330, showing 1 \(sentinel-2-l2a\)$/m)
  assert.match(out, new RegExp(`^${SCENE_ID} — 2026-12-17T15:52:06\\.631000Z — cloud 4\\.0% — sentinel-2b — bbox \\[-75\\.00, 39\\.65, -73\\.70, 40\\.65\\]$`, "m"))
  assert.match(out, /Call get_scene with collection and item_id/)

  const empty = await searchScenes({ collection: "naip", west: -74.1, south: 40.6, east: -73.9, north: 40.8 })
  assert.match(empty, /^No scenes matched naip/)

  await assert.rejects(
    () => searchScenes({ collection: "sentinel-2-l2a", west: -73.9, south: 40.6, east: -74.1, north: 40.8 }),
    /west must be less than east/
  )
  await assert.rejects(
    () => searchScenes({ collection: "sentinel-2-l2a", west: -74.1, south: 40.6, east: -73.9, north: 40.8, start_date: "2026-13-01" }),
    /start_date must be a date in YYYY-MM-DD form/
  )
  await assert.rejects(
    () => searchScenes({ collection: "sentinel-2-l2a", west: -74.1, south: 40.6, east: -73.9, north: 40.8, start_date: "2026-12-21", end_date: "2026-12-01" }),
    /start_date must not be after end_date/
  )
  await assert.rejects(
    () => searchScenes({ collection: "sentinel-2-l2a", west: -74.1, south: 40.6, east: -73.9, north: 40.8, max_cloud_cover: 101 }),
    /max_cloud_cover must be between 0 and 100/
  )
  await assert.rejects(() => searchScenes({ collection: "Bad Id", west: -74.1, south: 40.6, east: -73.9, north: 40.8 }), /lowercase slug/)
})

test("get_scene formats properties, source and assets", async () => {
  const out = await getScene({ collection: "sentinel-2-l2a", item_id: SCENE_ID })
  assert.match(out, new RegExp(`^# ${SCENE_ID}$`, "m"))
  assert.match(out, /^Collection: sentinel-2-l2a$/m)
  assert.match(out, /^Datetime: 2026-12-17T15:52:06\.631000Z$/m)
  assert.match(out, /^Platform: sentinel-2b · Instruments: msi$/m)
  assert.match(out, /Cloud cover: 4\.0% · GSD: 10 m · EPSG: 32618/)
  assert.match(out, new RegExp(`Source: https://earth-search\\.aws\\.element84\\.com/v1/collections/sentinel-2-l2a/items/${SCENE_ID}`))
  assert.match(out, /^Assets \(2\):$/m)
  assert.match(out, /^- visual — Visual — image\/tiff \(data\) — https:\/\/example\.s3\.amazonaws\.com\/visual\.tif$/m)
  assert.match(out, /^- thumbnail — Thumbnail — image\/jpeg \(thumbnail\)/m)
  await assert.rejects(() => getScene({ collection: "sentinel-2-l2a", item_id: "NOPE" }), /Earth Search responded HTTP 404: Item not found/)
  await assert.rejects(() => getScene({ collection: "sentinel-2-l2a", item_id: "bad id" }), /item_id must be/)
  await assert.rejects(() => getScene({ collection: "sentinel-2-l2a", item_id: "" }), /item_id must not be empty/)
})

test("caching and HTTP errors are clear", async () => {
  await searchScenes({ collection: "sentinel-2-l2a", west: -74.1, south: 40.6, east: -73.9, north: 40.8 })
  await searchScenes({ collection: "sentinel-2-l2a", west: -74.1, south: 40.6, east: -73.9, north: 40.8 })
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 500 })
  await assert.rejects(() => listCollections(), /Earth Search responded HTTP 500/)
  resetCache()
  globalThis.fetch = async () => {
    throw new Error("offline")
  }
  await assert.rejects(() => listCollections(), /Earth Search request failed: offline/)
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
  for (const required of ["list_collections", "search_scenes", "get_scene"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

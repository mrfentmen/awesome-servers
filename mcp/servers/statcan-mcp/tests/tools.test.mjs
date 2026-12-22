import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getCubeMetadata, getSeriesData, resetCache, searchCubes } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const CUBES = [
  {
    productId: 18100004,
    cansimId: "18-10-0004-01",
    cubeTitleEn: "Consumer Price Index, monthly, not seasonally adjusted",
    cubeStartDate: "1914-01-01T05:00:00Z",
    cubeEndDate: "2026-11-01T05:00:00Z",
    releaseTime: "2026-12-14T08:30:00Z",
    archived: "0",
    frequencyCode: 6,
  },
  {
    productId: 14100287,
    cansimId: "14-10-0287-01",
    cubeTitleEn: "Labour force characteristics, monthly, seasonally adjusted",
    cubeStartDate: "1976-01-01T05:00:00Z",
    cubeEndDate: "2026-11-01T05:00:00Z",
    releaseTime: "2026-12-05T08:30:00Z",
    archived: "0",
    frequencyCode: 6,
  },
  {
    productId: 10100001,
    cansimId: "183-0021",
    cubeTitleEn: "Federal public sector employment reconciliation, as at December 31",
    cubeStartDate: "1999-01-01T05:00:00Z",
    cubeEndDate: "2011-01-01T05:00:00Z",
    releaseTime: "2012-08-01T12:30:00Z",
    archived: "1",
    frequencyCode: 12,
  },
]

const META = {
  productId: 18100004,
  cansimId: "18-10-0004-01",
  cubeTitleEn: "Consumer Price Index, monthly, not seasonally adjusted",
  cubeStartDate: "1914-01-01T05:00:00Z",
  cubeEndDate: "2026-11-01T05:00:00Z",
  frequencyCode: 6,
  nbSeriesCube: 1234,
  nbDatapointsCube: 567890,
  releaseTime: "2026-12-14T08:30:00Z",
  archiveStatusEn: "Current",
  dimension: [
    {
      dimensionNameEn: "Geography",
      member: [
        { memberId: 2, memberNameEn: "Canada" },
        { memberId: 3, memberNameEn: "Newfoundland and Labrador" },
      ],
    },
    {
      dimensionNameEn: "Products and product groups",
      member: [{ memberId: 1, memberNameEn: "All-items" }],
    },
  ],
}

const VECTORS = {
  41690973: {
    responseStatusCode: 0,
    productId: 18100004,
    vectorId: 41690973,
    vectorDataPoint: [
      { refPer: "2026-10-01", value: 170.4, releaseTime: "2026-11-16T08:30" },
      { refPer: "2026-11-01", value: 169.3, releaseTime: "2026-12-14T08:30" },
    ],
  },
  41690974: {
    responseStatusCode: 0,
    productId: 18100004,
    vectorId: 41690974,
    vectorDataPoint: [{ refPer: "2026-11-01", value: null, releaseTime: "2026-12-14T08:30" }],
  },
}

let fetchCalls = 0
let lastVectorBody = null
let lastMetaBody = null
function stubFetch() {
  fetchCalls = 0
  lastVectorBody = null
  lastMetaBody = null
  globalThis.fetch = async (rawUrl, init = {}) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u === "https://www150.statcan.gc.ca/t1/wds/rest/getAllCubesListLite") return json(CUBES)
    if (u === "https://www150.statcan.gc.ca/t1/wds/rest/getCubeMetadata" && init.method === "POST") {
      lastMetaBody = JSON.parse(String(init.body))
      const pid = lastMetaBody[0]?.productId
      if (pid === 18100004) return json([{ status: "SUCCESS", object: META }])
      return json([{ status: "FAILED", object: null }])
    }
    if (u === "https://www150.statcan.gc.ca/t1/wds/rest/getDataFromVectorsAndLatestNPeriods" && init.method === "POST") {
      lastVectorBody = JSON.parse(String(init.body))
      return json(
        lastVectorBody.map((req) => {
          const obj = VECTORS[req.vectorId]
          return obj ? { status: "SUCCESS", object: obj } : { status: "FAILED", object: null }
        })
      )
    }
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("search_cubes filters, sorts newest first and marks archived tables", async () => {
  const all = await searchCubes({ query: "price" })
  assert.match(all, /^StatCan cubes — 1 match of 3$/m)
  assert.match(all, /^18100004 — 18-10-0004-01 — Consumer Price Index, monthly, not seasonally adjusted — 1914–2026 — released 2026-12-14$/m)

  const labour = await searchCubes({ query: "labour", limit: 1 })
  assert.match(labour, /^14100287 — 14-10-0287-01 — Labour force characteristics/m)

  const employment = await searchCubes({ query: "employment" })
  assert.match(employment, /1 match of 3/)
  assert.match(employment, /^10100001 — 183-0021 — Federal public sector employment.* — 1999–2011 — released 2012-08-01 \[archived\]$/m)

  const allMatches = await searchCubes({ query: "18-10" })
  assert.match(allMatches, /1 match of 3/)

  const none = await searchCubes({ query: "zzz" })
  assert.match(none, /^No StatCan cubes match "zzz"\./)
  await assert.rejects(() => searchCubes({ query: "" }), /query must not be empty/)
  await assert.rejects(() => searchCubes({ query: "x", limit: 101 }), /limit must be an integer between 1 and 100/)
})

test("get_cube_metadata posts product id and formats dimensions", async () => {
  const out = await getCubeMetadata({ product_id: 18100004 })
  assert.deepEqual(lastMetaBody, [{ productId: 18100004 }])
  assert.match(out, /^# 18100004 — Consumer Price Index, monthly, not seasonally adjusted$/m)
  assert.match(out, /^CANSIM ID: 18-10-0004-01$/m)
  assert.match(out, /^Period: 1914-01-01 to 2026-11-01 · Frequency code: 6$/m)
  assert.match(out, /^Released: 2026-12-14T08:30:00Z · Archive status: Current$/m)
  assert.match(out, /^Series: 1234 · Data points: 567890$/m)
  assert.match(out, /^Dimensions \(2\):$/m)
  assert.match(out, /^1\. Geography \(2 members\)$/m)
  assert.match(out, /^   2=Canada; 3=Newfoundland and Labrador$/m)
  assert.match(out, /^2\. Products and product groups \(1 member\)$/m)
  assert.match(out, /^   1=All-items$/m)

  await assert.rejects(() => getCubeMetadata({ product_id: 99999999 }), /StatCan returned no metadata for product 99999999 \(status FAILED\)/)
  await assert.rejects(() => getCubeMetadata({ product_id: 0 }), /product_id must be a positive integer/)
})

test("get_series_data posts vector requests and formats data points", async () => {
  const out = await getSeriesData({ vector_ids: [41690973, 41690974], latest_n: 2 })
  assert.deepEqual(lastVectorBody, [
    { vectorId: 41690973, latestN: 2 },
    { vectorId: 41690974, latestN: 2 },
  ])
  assert.match(out, /^Vector 41690973 \(cube 18100004\) — 2 points$/m)
  assert.match(out, /^- 2026-10-01: 170\.4 \(released 2026-11-16T08:30\)$/m)
  assert.match(out, /^- 2026-11-01: 169\.3 \(released 2026-12-14T08:30\)$/m)
  assert.match(out, /^Vector 41690974 \(cube 18100004\) — 1 point$/m)
  assert.match(out, /^- 2026-11-01: n\/a \(released 2026-12-14T08:30\)$/m)

  await assert.rejects(() => getSeriesData({ vector_ids: [999] }), /StatCan returned FAILED for vector 999/)
  await assert.rejects(() => getSeriesData({ vector_ids: [] }), /vector_ids must contain 1 to 10 vector ids/)
  await assert.rejects(() => getSeriesData({ vector_ids: [41690973], latest_n: 0 }), /latest_n must be an integer between 1 and 120/)
  await assert.rejects(() => getSeriesData({ vector_ids: [0] }), /each vector id must be a positive integer/)
})

test("caching and HTTP errors are clear", async () => {
  await searchCubes({ query: "price" })
  await searchCubes({ query: "labour" })
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 500 })
  await assert.rejects(() => searchCubes({ query: "price" }), /StatCan responded HTTP 500/)
  resetCache()
  globalThis.fetch = async () => new Response("not json", { status: 200 })
  await assert.rejects(() => searchCubes({ query: "price" }), /StatCan returned invalid JSON/)
  resetCache()
  globalThis.fetch = async () => {
    throw new Error("offline")
  }
  await assert.rejects(() => searchCubes({ query: "price" }), /StatCan request failed: offline/)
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
  for (const required of ["search_cubes", "get_cube_metadata", "get_series_data"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  flattenDataSources,
  getClosestImage,
  getImageHeader,
  getStatus,
  listDataSources,
  normalizeDate,
  parseHeaderSection,
  resetCache,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const SOURCES = {
  SDO: {
    AIA: {
      "171": {
        sourceId: 10,
        nickname: "AIA 171",
        layeringOrder: 1,
        start: "2010-06-01 00:00:00",
        end: "2026-12-22 05:00:00",
        uiLabels: [{ label: "Observatory", name: "SDO" }],
      },
      "304": {
        sourceId: 13,
        nickname: "AIA 304",
        layeringOrder: 1,
        start: "2010-06-01 00:00:00",
        end: "2026-12-22 05:00:00",
        uiLabels: [{ label: "Observatory", name: "SDO" }],
      },
    },
    HMI: {
      continuum: {
        sourceId: 17,
        nickname: "HMI continuum",
        layeringOrder: 1,
        start: "2010-04-30 00:00:00",
        end: "2026-12-22 05:00:00",
        uiLabels: [{ label: "Observatory", name: "SDO" }],
      },
    },
  },
  SOHO: {
    LASCO: {
      C2: {
        sourceId: 4,
        nickname: "LASCO C2",
        layeringOrder: 1,
        start: "1995-12-08 00:00:00",
        end: "2026-12-22 06:00:00",
        uiLabels: [{ label: "Observatory", name: "SOHO" }],
      },
    },
  },
}

const STATUS = {
  LASCO: { time: "2026-12-22T06:40:00Z", level: 1, secondsBehind: 200, measurement: "LASCO C2" },
  AIA: { time: "2026-12-22T05:18:47Z", level: 1, secondsBehind: 6394, measurement: "AIA 94" },
}

const CLOSEST = {
  id: "194428084",
  date: "2026-11-30 23:59:45",
  name: "AIA 171",
  scale: 0.5916480664875506,
  scaleCorrection: 1.0141164215443694,
  width: 4096,
  height: 4096,
  refPixelX: 2048.5,
  refPixelY: 2048.5,
  offsetX: 0,
  offsetY: 0,
  rotation: 0,
  rsun: 1621.9861,
  dsun: 147515480000,
  layeringOrder: 1,
}

const HEADER = `<?xml version="1.0" encoding="utf-8"?>
<meta>
<fits>
<SIMPLE>1</SIMPLE>
<BITPIX>16</BITPIX>
<TELESCOP>SDO</TELESCOP>
<INSTRUME>AIA_4</INSTRUME>
<DATE-OBS>2026-06-25T03:47:41.131</DATE-OBS>
<WAVELNTH>304</WAVELNTH>
<NAXIS1>4096</NAXIS1>
<NAXIS2>4096</NAXIS2>
<EXPTIME>2.9020320</EXPTIME>
<DATAMAX>1145</DATAMAX>
<COMMENT>a &amp; b</COMMENT>
</fits>
<helioviewer>
<ID>189536650</ID>
</helioviewer>
</meta>`

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = new URL(String(rawUrl))
    if (u.pathname === "/v2/getDataSources/") return new Response(JSON.stringify(SOURCES), { status: 200 })
    if (u.pathname === "/v2/getStatus/") return new Response(JSON.stringify(STATUS), { status: 200 })
    if (u.pathname === "/v2/getClosestImage/") {
      const d = u.searchParams.get("date")
      const id = u.searchParams.get("sourceId")
      if (id === "10" && d === "2026-12-01T00:00:00Z") return new Response(JSON.stringify(CLOSEST), { status: 200 })
      if (id === "4" && d === "2026-12-01T12:30:00Z") return new Response(JSON.stringify({ ...CLOSEST, id: "194428999", name: "LASCO C2", width: 1024, height: 1024 }), { status: 200 })
      return new Response(JSON.stringify({ error: "No image found", errno: 24 }), { status: 500 })
    }
    if (u.pathname === "/v2/getJP2Header/") {
      const id = u.searchParams.get("id")
      if (id === "189536650") return new Response(HEADER, { status: 200 })
      if (id === "132") return new Response(JSON.stringify({ error: "No image found with id 132.", errno: 24 }), { status: 500 })
      if (id === "999") return new Response("<meta><other>nothing</other></meta>", { status: 200 })
      return new Response("down", { status: 503 })
    }
    return new Response("not found", { status: 404 })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("flattenDataSources and parseHeaderSection helpers", () => {
  const flat = flattenDataSources(SOURCES)
  assert.equal(flat.length, 4)
  assert.deepEqual(
    flat.map((s) => s.sourceId).sort((a, b) => a - b),
    [4, 10, 13, 17]
  )
  const aia = flat.find((s) => s.sourceId === 10)
  assert.equal(aia.path, "SDO/AIA/171")
  assert.equal(aia.nickname, "AIA 171")

  const pairs = parseHeaderSection(HEADER, "fits")
  assert.deepEqual(pairs[0], ["SIMPLE", "1"])
  assert.deepEqual(pairs.find(([k]) => k === "COMMENT"), ["COMMENT", "a & b"])
  assert.deepEqual(parseHeaderSection(HEADER, "helioviewer"), [["ID", "189536650"]])
  assert.deepEqual(parseHeaderSection(HEADER, "missing"), [])
})

test("list_data_sources lists, filters and limits sources", async () => {
  const all = await listDataSources()
  assert.match(all, /^Helioviewer data sources — 4 of 4 total$/m)
  const ids = all.split("\n").filter((l) => l.startsWith("- sourceId")).map((l) => Number(l.match(/sourceId (\d+)/)[1]))
  assert.deepEqual(ids, [4, 10, 13, 17])
  assert.match(all, /^- sourceId 10 — SDO\/AIA\/171 — AIA 171 — 2010-06-01 00:00:00 to 2026-12-22 05:00:00$/m)
  assert.match(all, /^- sourceId 4 — SOHO\/LASCO\/C2 — LASCO C2 — 1995-12-08 00:00:00 to 2026-12-22 06:00:00$/m)

  const sdo = await listDataSources({ observatory: "sdo" })
  assert.match(sdo, /^Helioviewer data sources — 3 of 4 total \(observatory=sdo\)$/m)
  assert.doesNotMatch(sdo, /LASCO/)

  const aia = await listDataSources({ observatory: "SDO", keyword: "aia" })
  assert.match(aia, /^Helioviewer data sources — 2 of 4 total \(observatory=SDO, keyword="aia"\)$/m)
  assert.doesNotMatch(aia, /HMI/)

  const one = await listDataSources({ keyword: "aia", limit: 1 })
  assert.match(one, /2 of 4 total \(keyword="aia"\), showing first 1/)
  assert.doesNotMatch(one, /AIA 304/)

  assert.match(await listDataSources({ observatory: "ESA" }), /^No data sources match \(observatory=ESA\)\.$/)
  await assert.rejects(() => listDataSources({ limit: 401 }), /limit must be an integer between 1 and 400/)
})

test("get_status lists instruments sorted by key", async () => {
  const out = await getStatus()
  assert.match(out, /^Helioviewer instrument status \(secondsBehind = age of the latest image\):$/m)
  const lines = out.split("\n").filter((l) => l.startsWith("- "))
  assert.deepEqual(lines, [
    "- AIA — AIA 94 — last image 2026-12-22T05:18:47Z (6394 s behind, level 1)",
    "- LASCO — LASCO C2 — last image 2026-12-22T06:40:00Z (200 s behind, level 1)",
  ])
})

test("normalizeDate accepts common formats and rejects bad dates", () => {
  assert.equal(normalizeDate("2026-12-01T00:00:00Z"), "2026-12-01T00:00:00Z")
  assert.equal(normalizeDate("2026-12-01 12:30"), "2026-12-01T12:30:00Z")
  assert.equal(normalizeDate("2026-12-01"), "2026-12-01T00:00:00Z")
  assert.throws(() => normalizeDate("notadate"), /date must look like/)
  assert.throws(() => normalizeDate("2026-13-40"), /not a valid calendar date\/time/)
  assert.throws(() => normalizeDate("2026-02-30"), /not a valid calendar date\/time/)
  assert.throws(() => normalizeDate(""), /date must not be empty/)
})

test("get_closest_image formats image metadata and validates inputs", async () => {
  const out = await getClosestImage({ date: "2026-12-01", source_id: 10 })
  assert.match(out, /^# AIA 171 — image id 194428084$/m)
  assert.match(out, /^Date: 2026-11-30 23:59:45 \(requested 2026-12-01T00:00:00Z\)$/m)
  assert.match(out, /^Source ID: 10$/m)
  assert.match(out, /^Dimensions: 4096 x 4096 px$/m)
  assert.match(out, /^Scale: 0\.5916 arcsec\/px$/m)
  assert.match(out, /^Sun radius: 1621\.99 px$/m)
  assert.match(out, /^Sun distance: 147515480000 m$/m)
  assert.match(out, /^Rotation: 0 deg$/m)

  const lasco = await getClosestImage({ date: "2026-12-01 12:30", source_id: 4 })
  assert.match(lasco, /^# LASCO C2 — image id 194428999$/m)
  assert.match(lasco, /\(requested 2026-12-01T12:30:00Z\)/)
  assert.match(lasco, /^Dimensions: 1024 x 1024 px$/m)

  await assert.rejects(() => getClosestImage({ date: "2026-12-01", source_id: 0 }), /source_id must be an integer between 1 and 999999/)
  await assert.rejects(() => getClosestImage({ date: "2026-12-01", source_id: 1.5 }), /source_id must be an integer/)
  await assert.rejects(() => getClosestImage({ date: "bad", source_id: 10 }), /date must look like/)
})

test("get_closest_image surfaces API errors", async () => {
  await assert.rejects(() => getClosestImage({ date: "2026-12-02", source_id: 10 }), /Helioviewer: No image found/)
})

test("get_image_header parses FITS metadata and error payloads", async () => {
  const out = await getImageHeader({ id: 189536650 })
  assert.match(out, /^# JP2 \/ FITS header — image id 189536650$/m)
  assert.match(out, /^FITS:$/m)
  assert.match(out, /^TELESCOP: SDO$/m)
  assert.match(out, /^INSTRUME: AIA_4$/m)
  assert.match(out, /^WAVELNTH: 304$/m)
  assert.match(out, /^DATE-OBS: 2026-06-25T03:47:41\.131$/m)
  assert.match(out, /^NAXIS1: 4096$/m)
  assert.match(out, /^COMMENT: a & b$/m)
  assert.match(out, /^Helioviewer:$/m)
  assert.match(out, /^ID: 189536650$/m)

  await assert.rejects(() => getImageHeader({ id: 132 }), /Helioviewer: No image found with id 132\./)
  await assert.rejects(() => getImageHeader({ id: 999 }), /returned no FITS header for image id 999/)
  await assert.rejects(() => getImageHeader({ id: 555 }), /Helioviewer responded HTTP 503/)
  await assert.rejects(() => getImageHeader({ id: 0 }), /id must be a positive integer/)
})

test("caching, network errors and bad JSON are handled", async () => {
  await getStatus()
  await getStatus()
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("not json", { status: 200 })
  await assert.rejects(() => getStatus(), /Helioviewer returned invalid JSON/)
  resetCache()
  globalThis.fetch = async () => {
    throw new Error("network down")
  }
  await assert.rejects(() => getStatus(), /Helioviewer request failed: network down/)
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
  for (const required of ["list_data_sources", "get_status", "get_closest_image", "get_image_header"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

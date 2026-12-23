import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { listDataTypes, residentialConstruction, validateTime } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const ROWS = [
  ["cell_value", "data_type_code", "time_slot_id", "time_slot_name", "program_code", "seasonally_adj", "error_data"],
  ["1456", "PERMIT", "M01", "Jan2024", "RES", "yes", "no"],
  ["1320", "PERMIT", "M02", "Feb2024", "RES", "yes", "no"],
  ["2100", "START", "M01", "Jan2024", "RES", "no", "no"],
]

function withEnv(name, value, fn) {
  const old = process.env[name]
  if (value === undefined) delete process.env[name]
  else process.env[name] = value
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      if (old === undefined) delete process.env[name]
      else process.env[name] = old
    })
}

function stubFetch(body = ROWS, status = 200) {
  let seen = null
  globalThis.fetch = async (url, init) => {
    seen = { url: String(url), headers: init?.headers }
    return new Response(JSON.stringify(body), { status })
  }
  return () => seen
}

test("validateTime accepts documented EITS forms", () => {
  assert.equal(validateTime("2024"), "2024")
  assert.equal(validateTime("2024-01"), "2024-01")
  assert.equal(validateTime("2024-Q1"), "2024-Q1")
  assert.equal(validateTime("from 2024-01"), "from 2024-01")
  assert.throws(() => validateTime("2024/01"), /time must be a year \(2024\), a month or quarter/)
  assert.throws(() => validateTime("2024-01;drop"), /time must be a year \(2024\), a month or quarter/)
  assert.throws(() => validateTime("24"), /time must be a year/)
})

test("missing CENSUS_API_KEY stops before any network call", async () => {
  let calls = 0
  globalThis.fetch = async () => {
    calls += 1
    return new Response("[]", { status: 200 })
  }
  await withEnv("CENSUS_API_KEY", undefined, async () => {
    await assert.rejects(
      () => residentialConstruction({ time: "2024" }),
      /CENSUS_API_KEY is not set\. Get a free key at https:\/\/api\.census\.gov\/data\/key_signup\.html/
    )
    await assert.rejects(() => listDataTypes("2024"), /CENSUS_API_KEY is not set/)
  })
  assert.equal(calls, 0)
})

test("residential_construction builds the EITS query and formats rows", async () => {
  const seen = stubFetch()
  await withEnv("CENSUS_API_KEY", "test-key", async () => {
    const out = await residentialConstruction({ time: "2024", dataTypeCode: "PERMIT", seasonallyAdj: "yes" })
    assert.match(out, /^US Census EITS New Residential Construction — 2 of 3 row\(s\), time=2024, data_type_code=PERMIT, seasonally_adj=yes$/m)
    assert.match(out, /^- Jan2024: RES \/ PERMIT \[yes\] = 1456$/m)
    assert.match(out, /^- Feb2024: RES \/ PERMIT \[yes\] = 1320$/m)

    const limited = await residentialConstruction({ time: "2024", limit: 1 })
    assert.match(limited, /^US Census EITS New Residential Construction — 1 of 3 row\(s\), time=2024$/m)
    assert.equal(limited.split("\n").filter((l) => l.startsWith("- ")).length, 1)

    const empty = await residentialConstruction({ time: "2024", programCode: "NOPE" })
    assert.match(empty, /^US Census EITS New Residential Construction — 0 row\(s\), time=2024, program_code=NOPE: no rows\. Use list_data_types/)
  })
  const u = new URL(seen().url)
  assert.equal(u.origin + u.pathname, "https://api.census.gov/data/timeseries/eits/resconst")
  assert.equal(u.searchParams.get("get"), "cell_value,data_type_code,time_slot_id,time_slot_name,program_code,seasonally_adj,error_data")
  assert.equal(u.searchParams.get("for"), "us:*")
  assert.equal(u.searchParams.get("time"), "2024")
  assert.equal(u.searchParams.get("key"), "test-key")
})

test("residential_construction validates filters", async () => {
  await withEnv("CENSUS_API_KEY", "k", async () => {
    await assert.rejects(() => residentialConstruction({ time: "2024", dataTypeCode: "PERMIT;drop" }), /data_type_code must be letters, digits and underscores/)
    await assert.rejects(() => residentialConstruction({ time: "2024", programCode: "RES;drop" }), /program_code must be letters, digits and underscores/)
    await assert.rejects(() => residentialConstruction({ time: "2024", seasonallyAdj: "maybe" }), /seasonally_adj must be "yes" or "no"/)
    await assert.rejects(() => residentialConstruction({ time: "2024", limit: 0 }), /limit must be an integer from 1 to 1000/)
  })
})

test("list_data_types returns distinct sorted code combinations", async () => {
  const seen = stubFetch()
  await withEnv("CENSUS_API_KEY", "k", async () => {
    const out = await listDataTypes("2024-01")
    assert.equal(out, "US Census EITS New Residential Construction — codes for time=2024-01 (showing 2 of 2)\n- RES | PERMIT | yes\n- RES | START | no")
    const one = await listDataTypes("2024-01", 1)
    assert.match(one, /^US Census EITS New Residential Construction — codes for time=2024-01 \(showing 1 of 2\)$/m)
    await assert.rejects(() => listDataTypes("2024-01", 0), /limit must be an integer from 1 to 300/)
  })
  const u = new URL(seen().url)
  assert.equal(u.searchParams.get("get"), "data_type_code,program_code,seasonally_adj")
  assert.equal(u.searchParams.get("time"), "2024-01")
})

test("Census key redirects and API errors become clear messages", async () => {
  await withEnv("CENSUS_API_KEY", "k", async () => {
    globalThis.fetch = async () =>
      new Response(null, { status: 302, headers: { location: "https://api.census.gov/data/missing_key.html" } })
    await assert.rejects(() => residentialConstruction({ time: "2024" }), /Census API requires an API key/)

    globalThis.fetch = async () =>
      new Response(null, { status: 302, headers: { location: "https://api.census.gov/data/invalid_key.html" } })
    await assert.rejects(() => residentialConstruction({ time: "2024" }), /Census API rejected CENSUS_API_KEY \(invalid key\)/)

    globalThis.fetch = async () => new Response(JSON.stringify({ error: "error: unsupported time" }), { status: 400 })
    await assert.rejects(() => residentialConstruction({ time: "2024" }), /Census API responded HTTP 400: error: unsupported time/)

    globalThis.fetch = async () => new Response("[['only one row']]", { status: 200 })
    await assert.rejects(() => residentialConstruction({ time: "2024" }), /Census API returned a non-JSON response/)
  })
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

test("server boots and registers its 2 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 2)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["residential_construction", "list_data_types"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { cleanLabel, getAcsData, listVariables, resetCache, stateProfile } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const VARIABLES = {
  variables: {
    NAME: { label: "Geographic Area Name", concept: "", predicateType: "string", group: "N/A" },
    B01001_001E: { label: "Estimate!!Total:", concept: "Sex by Age", predicateType: "int", group: "B01001" },
    B19013_001E: {
      label: "Estimate!!Median household income in the past 12 months (in 2023 inflation-adjusted dollars)",
      concept: "Median Household Income in the Past 12 Months (in 2023 Inflation-Adjusted Dollars)",
      predicateType: "int",
      group: "B19013",
    },
    B25001_001E: { label: "Estimate!!Total", concept: "Housing Units", predicateType: "int", group: "B25001" },
    B25077_001E: { label: "Estimate!!Median value (dollars)", concept: "Median Value (Dollars)", predicateType: "int", group: "B25077" },
    B01002_001E: { label: "Estimate!!Median age --!!Total:", concept: "Median Age by Sex", predicateType: "float", group: "B01002" },
    B01001_002E: { label: "Estimate!!Total:!!Male:", concept: "Sex by Age", predicateType: "int", group: "B01001" },
  },
}

const DATA = [
  ["NAME", "B01001_001E", "state"],
  ["California", "38965193", "06"],
]

const PROFILE = [
  ["NAME", "B01001_001E", "B19013_001E", "B25001_001E", "B25077_001E", "B01002_001E", "state"],
  ["California", "38965193", "91905000", "14800000", "-666666666", "38.1", "06"],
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

function stubFetch() {
  const urls = []
  globalThis.fetch = async (url, init) => {
    const u = String(url)
    urls.push({ url: u, headers: init?.headers })
    if (u.endsWith("/acs/acs5/variables.json")) return new Response(JSON.stringify(VARIABLES), { status: 200 })
    if (u.includes("/acs/acs5?") && u.includes("B01002_001E")) return new Response(JSON.stringify(PROFILE), { status: 200 })
    if (u.includes("/acs/acs5?")) return new Response(JSON.stringify(DATA), { status: 200 })
    return new Response("not found", { status: 404 })
  }
  return urls
}

test("cleanLabel turns ACS labels into readable text", () => {
  assert.equal(cleanLabel("Estimate!!Total:"), "Total")
  assert.equal(cleanLabel("Estimate!!Total:!!Male:"), "Total / Male")
  assert.equal(cleanLabel("Median age --!!Total:"), "Median age -- / Total")
})

test("list_variables searches, formats and caches variables.json", async () => {
  resetCache()
  const urls = stubFetch()
  const out = await listVariables("geographic", 10, 2023)
  assert.match(out, /^US Census ACS 5-year 2023 — variables \(showing 1 of 1 matching "geographic"\)$/m)
  assert.match(out, /^- NAME: Geographic Area Name \[string\]$/m)

  const pop = await listVariables("household income", 10, 2023)
  assert.match(pop, /^US Census ACS 5-year 2023 — variables \(showing 1 of 1 matching "household income"\)$/m)
  assert.match(pop, /^- B19013_001E: Median Household Income in the Past 12 Months \(in 2023 Inflation-Adjusted Dollars\) \[int\]$/m)

  const total = await listVariables("B01001_001E", 10, 2023)
  assert.match(total, /^- B01001_001E: Sex by Age — Total \[int\]$/m)

  const housing = await listVariables("Housing Units", 10, 2023)
  assert.match(housing, /^- B25001_001E: Housing Units — Total \[int\]$/m)

  assert.equal(urls.filter((u) => u.url.endsWith("/variables.json")).length, 1, "variables.json should be cached per year")
  await assert.rejects(() => listVariables("zzzz-nothing", 10, 2023), /No ACS 2023 variables match "zzzz-nothing"/)
  assert.equal(urls.filter((u) => u.url.endsWith("/variables.json")).length, 1)
  await assert.rejects(() => listVariables("x", 10, 1990), /year must be an integer from 2009 to 2025/)
})

test("get_acs_data needs CENSUS_API_KEY before any network call", async () => {
  resetCache()
  let calls = 0
  globalThis.fetch = async () => {
    calls += 1
    return new Response("{}", { status: 200 })
  }
  await withEnv("CENSUS_API_KEY", undefined, async () => {
    await assert.rejects(
      () => getAcsData({ variables: ["NAME", "B01001_001E"], forClause: "state:06" }),
      /CENSUS_API_KEY is not set\. Get a free key at https:\/\/api\.census\.gov\/data\/key_signup\.html/
    )
  })
  assert.equal(calls, 0)
})

test("get_acs_data builds the query and prints the rows", async () => {
  resetCache()
  const urls = stubFetch()
  await withEnv("CENSUS_API_KEY", "test-key", async () => {
    const out = await getAcsData({ variables: ["NAME", "B01001_001E"], forClause: "state:06", year: 2023 })
    assert.match(out, /^US Census ACS 5-year 2023 — 1 row\(s\) for NAME,B01001_001E \(for=state:06\)$/m)
    assert.match(out, /^NAME \| B01001_001E \| state$/m)
    assert.match(out, /^California \| 38965193 \| 06$/m)

    await getAcsData({ variables: ["NAME"], forClause: "county:*", inClause: "state:06", year: 2023 })
  })
  assert.equal(urls.length, 2)
  const u = new URL(urls[0].url)
  assert.equal(u.origin + u.pathname, "https://api.census.gov/data/2023/acs/acs5")
  assert.equal(u.searchParams.get("get"), "NAME,B01001_001E")
  assert.equal(u.searchParams.get("for"), "state:06")
  assert.equal(u.searchParams.get("key"), "test-key")
  assert.equal(u.searchParams.has("in"), false)
  const u2 = new URL(urls[1].url)
  assert.equal(u2.searchParams.get("for"), "county:*")
  assert.equal(u2.searchParams.get("in"), "state:06")
})

test("get_acs_data validates inputs", async () => {
  await withEnv("CENSUS_API_KEY", "k", async () => {
    await assert.rejects(() => getAcsData({ variables: [], forClause: "state:*" }), /variables must list at least one ACS variable code/)
    await assert.rejects(() => getAcsData({ variables: ["NAME;drop"], forClause: "state:*" }), /Invalid variable code/)
    await assert.rejects(
      () => getAcsData({ variables: Array.from({ length: 51 }, (_, i) => `B00001_0${i}E`), forClause: "state:*" }),
      /variables accepts at most 50 codes/
    )
    await assert.rejects(() => getAcsData({ variables: ["NAME"], forClause: "state:*;drop" }), /for must look like/)
    await assert.rejects(() => getAcsData({ variables: ["NAME"], forClause: "county:*", inClause: "state:06;drop" }), /in must look like/)
    await assert.rejects(() => getAcsData({ variables: ["NAME"], forClause: "state:*", limit: 0 }), /limit must be an integer from 1 to 500/)
  })
})

test("Census redirects for missing and invalid keys become clear errors", async () => {
  resetCache()
  await withEnv("CENSUS_API_KEY", "k", async () => {
    globalThis.fetch = async () =>
      new Response(null, { status: 302, headers: { location: "https://api.census.gov/data/missing_key.html" } })
    await assert.rejects(() => getAcsData({ variables: ["NAME"], forClause: "state:*" }), /Census API requires an API key/)

    globalThis.fetch = async () =>
      new Response(null, { status: 302, headers: { location: "https://api.census.gov/data/invalid_key.html" } })
    await assert.rejects(() => getAcsData({ variables: ["NAME"], forClause: "state:*" }), /Census API rejected CENSUS_API_KEY \(invalid key\)/)

    globalThis.fetch = async () => new Response(JSON.stringify({ error: "unknown variable 'NOPE'" }), { status: 400 })
    await assert.rejects(() => getAcsData({ variables: ["NAME"], forClause: "state:*" }), /Census API responded HTTP 400: unknown variable 'NOPE'/)

    globalThis.fetch = async () => new Response("<html>Missing Key</html>", { status: 200 })
    await assert.rejects(() => getAcsData({ variables: ["NAME"], forClause: "state:*" }), /Census API requires an API key/)
  })
})

test("state_profile uses labels from variables.json and marks missing estimates", async () => {
  resetCache()
  stubFetch()
  await withEnv("CENSUS_API_KEY", "test-key", async () => {
    const out = await stateProfile("06", 2023)
    assert.match(out, /^US Census ACS 5-year 2023 — California \(state 06\)$/m)
    assert.match(out, /^- B01001_001E: Sex by Age — Total = 38965193$/m)
    assert.match(out, /^- B19013_001E: Median Household Income in the Past 12 Months \(in 2023 Inflation-Adjusted Dollars\) = 91905000$/m)
    assert.match(out, /^- B25001_001E: Housing Units — Total = 14800000$/m)
    assert.match(out, /^- B25077_001E: Median Value \(Dollars\) = n\/a$/m)
    assert.match(out, /^- B01002_001E: Median Age by Sex — Median age -- \/ Total = 38\.1$/m)
    await assert.rejects(() => stateProfile("6"), /state_fips must be a two-digit FIPS code/)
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

test("server boots and registers its 3 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 3)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["list_variables", "get_acs_data", "state_profile"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

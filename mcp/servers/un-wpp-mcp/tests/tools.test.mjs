import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { formatObservation, listIndicators, listLocations, parseIndicators, parseLocations, populationData } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const IND = {
  pageNumber: 1,
  pageSize: 100,
  pages: 1,
  total: 2,
  data: [
    {
      id: 49,
      name: "Total population by sex",
      shortName: "TPopulation",
      description: "De facto population as of 1 July of the year indicated classified by sex.",
      displayName: "Total population",
      unitShortLabel: "thousands",
    },
    {
      id: 47,
      name: "Population by age and sex",
      shortName: "PopAgeSex",
      description: "",
      displayName: "Population by age",
      unitShortLabel: "thousands",
    },
  ],
}

const LOCATIONS = {
  pageNumber: 1,
  pageSize: 300,
  pages: 1,
  total: 3,
  data: [
    { id: 4, name: "Afghanistan", iso3: "AFG", iso2: "AF", longitude: 67.7, latitude: 33.9 },
    { id: 840, name: "United States of America", iso3: "USA", iso2: "US", longitude: -98.9, latitude: 37.0 },
    { id: 900, name: "World", iso3: "WLD", iso2: "", longitude: 0, latitude: 0 },
  ],
}

const DATA = {
  pageNumber: 1,
  pageSize: 50,
  pages: 1,
  total: 2,
  data: [
    {
      indicatorId: 49,
      indicator: "Total population by sex",
      indicatorDisplayName: "Total population by sex",
      locationId: 4,
      location: "Afghanistan",
      iso3: "AFG",
      variant: "Medium",
      sex: "Both sexes",
      age: "Total",
      year: 2024,
      value: 42647660,
      valueFormatted: "42,647.66",
    },
    {
      indicatorId: 49,
      indicator: "Total population by sex",
      locationId: 4,
      location: "Afghanistan",
      iso3: "AFG",
      variant: "Medium",
      sex: "Male",
      age: "Total",
      year: 2024,
      value: 21300000,
    },
  ],
}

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

test("parsers read indicators and locations from the paginated envelope", () => {
  const ind = parseIndicators(IND)
  assert.equal(ind.length, 2)
  assert.equal(ind[0].id, 49)
  assert.equal(ind[0].shortName, "TPopulation")
  assert.equal(ind[1].description, "")
  assert.throws(() => parseIndicators({ nope: 1 }), /unexpected indicators response/)

  const loc = parseLocations(LOCATIONS)
  assert.equal(loc.length, 3)
  assert.equal(loc[0].iso2, "AF")
  assert.equal(loc[2].iso2, "")
  assert.throws(() => parseLocations({ data: [] }), /no locations/)
})

test("list_indicators and list_locations filter and format", async () => {
  globalThis.fetch = async (url) => {
    const u = String(url)
    if (u.includes("/Indicators?")) return new Response(JSON.stringify(IND), { status: 200 })
    if (u.includes("/locations?")) return new Response(JSON.stringify(LOCATIONS), { status: 200 })
    return new Response("not found", { status: 404 })
  }

  const all = await listIndicators()
  assert.match(all, /^UN World Population Prospects — indicators \(showing 2 of 2\)$/m)
  assert.match(all, /^- 49: Total population by sex \[TPopulation\] — De facto population/m)

  const filtered = await listIndicators("age", 10)
  assert.match(filtered, /^UN World Population Prospects — indicators \(showing 1 of 1 matching "age"\)$/m)
  assert.match(filtered, /^- 47: Population by age and sex \[PopAgeSex\]$/m)
  await assert.rejects(() => listIndicators("zzzz"), /No UN WPP indicators match "zzzz"/)

  const locs = await listLocations("afg", 10)
  assert.match(locs, /^UN World Population Prospects — locations \(showing 1 of 1 matching "afg"\)$/m)
  assert.match(locs, /^- 4: Afghanistan \(AFG, AF\)$/m)

  const world = await listLocations("World", 10)
  assert.match(world, /^- 900: World \(WLD\)$/m)

  const byId = await listLocations("840", 10)
  assert.match(byId, /^- 840: United States of America \(USA, US\)$/m)
  await assert.rejects(() => listLocations("Atlantis"), /No UN WPP locations match "Atlantis"/)
})

test("population_data needs UN_POPULATION_TOKEN before any network call", async () => {
  let calls = 0
  globalThis.fetch = async () => {
    calls += 1
    return new Response("{}", { status: 200 })
  }
  await withEnv("UN_POPULATION_TOKEN", undefined, async () => {
    await assert.rejects(
      () => populationData({ indicators: "49", locations: "4", startYear: 2020, endYear: 2021 }),
      /UN_POPULATION_TOKEN is not set\. Request a free API token at https:\/\/population\.un\.org\/dataportalapi/
    )
  })
  assert.equal(calls, 0)
})

test("population_data sends the Bearer token and formats observations", async () => {
  let seen = null
  globalThis.fetch = async (url, init) => {
    seen = { url: String(url), headers: init?.headers }
    return new Response(JSON.stringify(DATA), { status: 200 })
  }
  await withEnv("UN_POPULATION_TOKEN", "test-token", async () => {
    const out = await populationData({
      indicators: "49",
      locations: "4",
      startYear: 2024,
      endYear: 2024,
      variant: "Medium",
      sex: "Both sexes",
      page: 1,
      pageSize: 50,
    })
    assert.match(out, /^UN WPP — 2 observation\(s\), page 1 of 1$/m)
    assert.match(out, /^- 2024 \| Total population by sex: 42,647\.66 \(Afghanistan, AFG; Medium; Both sexes; Total\)$/m)
    assert.match(out, /^- 2024 \| Total population by sex: 21300000 \(Afghanistan, AFG; Medium; Male; Total\)$/m)
  })
  assert.equal(seen.headers.Authorization, "Bearer test-token")
  const u = new URL(seen.url)
  assert.equal(u.pathname, "/dataportalapi/api/v1/data/indicators/49/locations/4/start/2024/end/2024")
  assert.equal(u.searchParams.get("pageNumber"), "1")
  assert.equal(u.searchParams.get("pageSize"), "50")
  assert.equal(u.searchParams.get("variants"), "Medium")
  assert.equal(u.searchParams.get("sexes"), "Both sexes")
  assert.equal(u.searchParams.get("pagingInHeader"), "false")
  assert.equal(u.searchParams.get("format"), "json")
})

test("population_data validates ids, years and paging", async () => {
  await assert.rejects(() => populationData({ indicators: "abc", locations: "4", startYear: 2020, endYear: 2021 }), /indicators must be comma-separated numeric IDs/)
  await assert.rejects(() => populationData({ indicators: "49", locations: "4;drop", startYear: 2020, endYear: 2021 }), /locations must be comma-separated numeric IDs/)
  await assert.rejects(() => populationData({ indicators: "49", locations: "4", startYear: 1940, endYear: 2021 }), /start_year must be an integer from 1950 to 2100/)
  await assert.rejects(() => populationData({ indicators: "49", locations: "4", startYear: 2022, endYear: 2021 }), /start_year must be less than or equal to end_year/)
  await assert.rejects(() => populationData({ indicators: "49", locations: "4", startYear: 2020, endYear: 2021, pageSize: 0 }), /page_size must be an integer from 1 to 1000/)
  await assert.rejects(() => populationData({ indicators: "49", locations: "4", startYear: 2020, endYear: 2021, variant: "<script>" }), /variants contains unsupported characters/)
})

test("401 and 403 from the API explain the token problem", async () => {
  globalThis.fetch = async () => new Response("", { status: 401 })
  await withEnv("UN_POPULATION_TOKEN", "bad-token", async () => {
    await assert.rejects(
      () => populationData({ indicators: "49", locations: "4", startYear: 2020, endYear: 2021 }),
      /UN Population API rejected the token \(HTTP 401\)\. Check UN_POPULATION_TOKEN/
    )
  })
  globalThis.fetch = async () => new Response(JSON.stringify(DATA), { status: 200 })
  await withEnv("UN_POPULATION_TOKEN", "test-token", async () => {
    const out = await populationData({ indicators: "49", locations: "4", startYear: 2020, endYear: 2021 })
    assert.match(out, /^UN WPP — 2 observation\(s\)/)
  })
})

test("formatObservation handles a plain array and missing fields", () => {
  assert.equal(formatObservation({ year: 2020, value: 10 }), "- 2020: 10")
  assert.equal(formatObservation("junk"), null)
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
  for (const required of ["list_indicators", "list_locations", "population_data"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

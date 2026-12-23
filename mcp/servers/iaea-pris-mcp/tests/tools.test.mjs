import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { listCountries, listReactors, parseCountries, parseReactors, reactorDetails } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const COUNTRIES = {
  items: [
    { countryCode: "US", name: "United States of America", longName: "United States of America", regionId: 1, region: "North America" },
    { countryCode: "EG", name: "Egypt", longName: "Egypt, Arab Republic of", regionId: 5, region: "Africa" },
    { countryCode: "FR", name: "France", longName: "France", regionId: 2, region: "Western Europe" },
  ],
}

const REACTORS = {
  items: [
    {
      id: 652,
      countryCode: "US",
      unitName: "ANO-1",
      typeName: "Pressurized Light-Water-Moderated and Cooled Reactor",
      statusName: "Operational",
      countryName: "United States of America",
      model: "B&W LLP (DRYAMB)",
      alternateName: "Arkansas Nuclear One, Unit 1",
      typeCode: "PWR",
      statusCode: "1O",
      siteId: 309,
      siteName: "ARKANSAS ONE",
      thermalPower: 2568,
      grossElectricalCapacity: 903,
      netElectricalCapacity: 836,
      designNetElectricalCapacity: 850,
      constructionDate: "1968-10-01T00:00:00",
      criticalityDate: "1974-08-06T00:00:00",
      gridDate: "1974-08-17T00:00:00",
      commercialDate: "1974-12-19T00:00:00",
      shutdownDate: null,
      regionName: "North America",
      operatorName: "Entergy Arkansas",
      ownerName: "Entergy Arkansas",
      informationStatusDescription: "Public",
    },
    {
      id: 700,
      countryCode: "US",
      unitName: "OLD-1",
      typeName: "Boiling Light-Water-Cooled and Moderated Reactor",
      statusName: "Permanent Shutdown",
      countryName: "United States of America",
      typeCode: "BWR",
      siteName: "OLD SITE",
      thermalPower: 1000,
      grossElectricalCapacity: 300,
      netElectricalCapacity: 290,
      constructionDate: "1960-01-01T00:00:00",
      commercialDate: "1965-01-01T00:00:00",
      shutdownDate: "1990-06-30T00:00:00",
    },
  ],
}

let lastUrl = ""
function stubFetch(body, status = 200) {
  lastUrl = ""
  globalThis.fetch = async (url) => {
    lastUrl = String(url)
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
  }
}

test("parsers read IAEA PRIS countries and reactors", () => {
  const cs = parseCountries(COUNTRIES)
  assert.equal(cs.length, 3)
  assert.equal(cs[0].code, "US")
  assert.equal(cs[1].longName, "Egypt, Arab Republic of")
  assert.throws(() => parseCountries({}), /unexpected response/)

  const rs = parseReactors(REACTORS)
  assert.equal(rs.length, 2)
  assert.equal(rs[0].unitName, "ANO-1")
  assert.equal(rs[0].typeCode, "PWR")
  assert.equal(rs[0].netElectricalCapacity, 836)
  assert.equal(rs[0].commercialDate, "1974-12-19")
  assert.equal(rs[0].shutdownDate, "")
  assert.equal(rs[1].statusName, "Permanent Shutdown")
  assert.equal(rs[1].shutdownDate, "1990-06-30")
  assert.throws(() => parseReactors({ items: [] }), /no reactors/)
})

test("listCountries sorts and formats countries", async () => {
  stubFetch(COUNTRIES)
  const out = await listCountries()
  assert.equal(lastUrl, "https://pris-stats.iaea.org/country/countries/")
  assert.match(out, /^IAEA PRIS — countries with power reactors \(3\)$/m)
  const lines = out.split("\n").slice(1)
  assert.deepEqual(lines, [
    "- EG: Egypt (Egypt, Arab Republic of) — Africa",
    "- FR: France — Western Europe",
    "- US: United States of America — North America",
  ])
})

test("listReactors filters by status, applies limit and validates country code", async () => {
  stubFetch(REACTORS)
  const all = await listReactors("us", undefined, 10)
  assert.equal(lastUrl, "https://pris-stats.iaea.org/reactor/reactors-by-code/US/")
  assert.match(all, /^IAEA PRIS — reactors in United States of America \(US\): showing 2 of 2$/m)
  assert.match(all, /^- ANO-1 \(id 652\) — Operational — PWR — net 836 MW — gross 903 MW — commercial 1974-12-19 — site ARKANSAS ONE$/m)
  const one = await listReactors("US", "operational", 10)
  assert.match(one, /with status matching "operational": showing 1 of 1/)
  assert.equal(one.split("\n").length, 2)
  await assert.rejects(() => listReactors("USA"), /country must be a two-letter PRIS country code/)
  await assert.rejects(() => listReactors("US", "cancelled", 10), /No IAEA PRIS reactor in US matches status "cancelled"/)
  await assert.rejects(() => listReactors("US", undefined, 0), /limit must be an integer from 1 to 200/)
})

test("reactorDetails finds one reactor and shows all key fields", async () => {
  stubFetch(REACTORS)
  const out = await reactorDetails("US", 652)
  assert.match(out, /^IAEA PRIS — ANO-1 \(Arkansas Nuclear One, Unit 1\)$/m)
  assert.match(out, /^Country: United States of America \(US\)$/m)
  assert.match(out, /^Status: Operational$/m)
  assert.match(out, /^Type: PWR — Pressurized Light-Water-Moderated and Cooled Reactor$/m)
  assert.match(out, /^Model: B&W LLP \(DRYAMB\)$/m)
  assert.match(out, /^Site: ARKANSAS ONE$/m)
  assert.match(out, /^Operator: Entergy Arkansas$/m)
  assert.match(out, /^Thermal power: 2568 MWt$/m)
  assert.match(out, /^Net electrical capacity: 836 MWe$/m)
  assert.match(out, /^Commercial operation: 1974-12-19$/m)
  assert.doesNotMatch(out, /Permanent shutdown:/)
  await assert.rejects(() => reactorDetails("US", 999), /No IAEA PRIS reactor with id 999 in country US/)
  await assert.rejects(() => reactorDetails("US", 0), /reactor_id must be a positive integer/)
})

test("HTTP errors are clear", async () => {
  stubFetch({ error: "nope" }, 500)
  await assert.rejects(() => listCountries(), /IAEA PRIS responded HTTP 500/)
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
  for (const required of ["list_countries", "list_reactors", "reactor_details"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

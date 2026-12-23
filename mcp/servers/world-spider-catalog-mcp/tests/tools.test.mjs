import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getSpecies, listFamilies, parseCsv, parseSpeciesCsv, resetCache, searchSpecies } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const CSV = [
  "speciesId,species_legacy_id,species_lsid,family,genus,species,subspecies,author,year,parentheses,distribution",
  '6625,1,urn:lsid:nmbe.ch:spidersp:000896,Actinopodidae,Actinopus,caraiba,,Simon,1889,1,Venezuela',
  '6626,2,urn:lsid:nmbe.ch:spidersp:000898,Actinopodidae,Actinopus,crassipes,,Keyserling,1891,1,"Brazil, Paraguay, Argentina"',
  '6837,213,urn:lsid:nmbe.ch:spidersp:020949,Agelenidae,Calilena,restricta,dixiana,Chamberlin & Ivie,1941,0,USA',
  '6672,48,urn:lsid:nmbe.ch:spidersp:020827,Agelenidae,Agelena,australis,,Simon,1897,0,"Kenya, Namibia, South Africa"',
  '7000,,urn:lsid:nmbe.ch:spidersp:000001,Araneidae,Argiope,"bruennichi",,Scopoli,1772,0,"Europe, Asia"',
  "",
].join("\n")

const RESOURCES = '<html><body><a href="/resources/species_export_20261222.csv">old</a> <a href="/resources/species_export_20261223.csv">CSV</a></body></html>'

let fetchCalls = 0

function stubFetch(overrides = {}) {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const url = String(rawUrl)
    if (overrides[url]) return overrides[url]()
    if (url === "https://wsc.nmbe.ch/dataresources") {
      return new Response(RESOURCES, { status: 200, headers: { "content-type": "text/html" } })
    }
    if (url === "https://wsc.nmbe.ch/resources/species_export_20261223.csv") {
      return new Response(CSV, { status: 200, headers: { "content-type": "text/csv" } })
    }
    return new Response("not found", { status: 404 })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("parseCsv and parseSpeciesCsv handle quoted commas and subspecies", () => {
  const rows = parseCsv('a,b\n"x, y","say ""hi"""\n')
  assert.deepEqual(rows, [["a", "b"], ["x, y", 'say "hi"']])

  const species = parseSpeciesCsv(CSV)
  assert.equal(species.length, 5)
  assert.deepEqual(species[1], {
    id: 6626,
    legacyId: "2",
    lsid: "urn:lsid:nmbe.ch:spidersp:000898",
    family: "Actinopodidae",
    genus: "Actinopus",
    species: "crassipes",
    subspecies: "",
    author: "Keyserling",
    year: "1891",
    parenthesized: true,
    distribution: "Brazil, Paraguay, Argentina",
  })
  assert.equal(species[2].subspecies, "dixiana")
  assert.equal(species[2].legacyId, "213")
  assert.equal(species[4].species, "bruennichi")
})

test("parseSpeciesCsv rejects missing columns and empty data", () => {
  assert.throws(() => parseSpeciesCsv("foo,bar\n1,2\n"), /missing column "speciesId"/)
  assert.throws(() => parseSpeciesCsv("speciesId,family,genus,species,distribution\n"), /no data rows/)
})

test("searchSpecies matches all tokens, filters by family and respects limit", async () => {
  const one = await searchSpecies({ query: "Actinopus caraiba" })
  assert.match(one, /^World Spider Catalog matches for "Actinopus caraiba" — 1 total:$/m)
  assert.match(one, /- Actinopus caraiba \(Simon, 1889\) — Actinopodidae — Venezuela \[id 6625\]/)

  const brazil = await searchSpecies({ query: "brazil" })
  assert.match(brazil, /— 1 total:/)
  assert.match(brazil, /Actinopus crassipes/)

  const agelenidae = await searchSpecies({ query: "simon", family: "Agelenidae" })
  assert.match(agelenidae, /in family Agelenidae — 1 total:/)
  assert.match(agelenidae, /Agelena australis Simon, 1897/)

  const limited = await searchSpecies({ query: "a", limit: 1 })
  assert.match(limited, /— 5 total, showing first 1:/)
  assert.equal(limited.split("\n").filter((l) => l.startsWith("- ")).length, 1)

  const none = await searchSpecies({ query: "zzzznope" })
  assert.match(none, /^No World Spider Catalog species match "zzzznope"/)
})

test("searchSpecies validates input", async () => {
  await assert.rejects(() => searchSpecies({ query: "   " }), /query must not be empty/)
  await assert.rejects(() => searchSpecies({ query: "a".repeat(101) }), /100 characters or fewer/)
  await assert.rejects(() => searchSpecies({ query: "a", limit: 0 }), /limit must be an integer between 1 and 50/)
  await assert.rejects(() => searchSpecies({ query: "a", limit: 51 }), /limit must be an integer between 1 and 50/)
  await assert.rejects(() => searchSpecies({ query: "a", family: "f".repeat(61) }), /family must be 60 characters or fewer/)
})

test("getSpecies returns a record and handles missing ids", async () => {
  const rec = await getSpecies({ id: 6625 })
  assert.match(rec, /^# Actinopus caraiba \(Simon, 1889\)$/m)
  assert.match(rec, /^Family: Actinopodidae$/m)
  assert.match(rec, /^Distribution: Venezuela$/m)
  assert.match(rec, /^LSID: urn:lsid:nmbe\.ch:spidersp:000896$/m)
  assert.match(rec, /^WSC id: 6625$/m)
  assert.match(rec, /^Legacy id: 1$/m)
  assert.match(rec, /^Page: https:\/\/wsc\.nmbe\.ch\/spec-data\/6625$/m)
  assert.doesNotMatch(rec, /^Subspecies:/m)

  const sub = await getSpecies({ id: 6837 })
  assert.match(sub, /^# Calilena restricta dixiana Chamberlin & Ivie, 1941$/m)
  assert.match(sub, /^Subspecies: dixiana$/m)

  const missing = await getSpecies({ id: 999999 })
  assert.match(missing, /^No World Spider Catalog species with id 999999/)

  await assert.rejects(() => getSpecies({ id: 0 }), /positive integer/)
  await assert.rejects(() => getSpecies({ id: 1.5 }), /positive integer/)
})

test("listFamilies counts entries per family and sorts by name", async () => {
  const out = await listFamilies()
  assert.match(out, /^World Spider Catalog families — 3 families, 5 entries:$/m)
  const lines = out.split("\n").filter((l) => l.startsWith("- "))
  assert.deepEqual(lines, [
    "- Actinopodidae (2 entries)",
    "- Agelenidae (2 entries)",
    "- Araneidae (1 entries)",
  ])
})

test("loads data once and resetCache refetches", async () => {
  stubFetch()
  await searchSpecies({ query: "caraiba" })
  assert.equal(fetchCalls, 2)
  await listFamilies()
  assert.equal(fetchCalls, 2)
  resetCache()
  await getSpecies({ id: 6625 })
  assert.equal(fetchCalls, 4)
})

test("surfaces fetch and page errors as WscError", async () => {
  resetCache()
  stubFetch({ "https://wsc.nmbe.ch/dataresources": () => new Response("server down", { status: 503 }) })
  await assert.rejects(() => searchSpecies({ query: "caraiba" }), /responded HTTP 503/)

  resetCache()
  stubFetch({ "https://wsc.nmbe.ch/dataresources": () => new Response("<html>no link here</html>", { status: 200 }) })
  await assert.rejects(() => listFamilies(), /no species export CSV link/)

  resetCache()
  stubFetch({ "https://wsc.nmbe.ch/resources/species_export_20261223.csv": () => new Response("bad", { status: 500 }) })
  await assert.rejects(() => listFamilies(), /responded HTTP 500/)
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
  for (const required of ["search_species", "get_species", "list_families"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

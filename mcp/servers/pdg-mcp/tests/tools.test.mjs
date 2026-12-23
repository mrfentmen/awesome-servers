import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getInfo, getListing, getSummary, normalizePdgId, resetCache, searchParticles } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const INFO = {
  status_code: 200,
  status_message: "OK",
  edition: "2026",
  data_release_timestamp: "2026-05-30 13:41:24 PDT",
  citation: "F. Takahashi <i>et al.</i> (Particle Data Group), Int. J. Mod. Phys. A 41, 2630011 (2026)",
  license: "CC BY 4.0",
  about: "For further information see https://pdg.lbl.gov/api",
}

const HIGGS_MASS = {
  status_code: 200,
  status_message: "OK",
  edition: "2026",
  pdgid: "S126M",
  description: "H MASS",
  pdg_values: [
    {
      value: 125.1309438281615,
      error_positive: 0.111721447765488,
      error_negative: 0.111721447765488,
      value_text: "125.13+-0.11",
      unit: "GeV",
      scale_factor: 1.518243,
      type: "OUR AVERAGE",
    },
  ],
}

const PION = {
  status_code: 200,
  status_message: "OK",
  edition: "2026",
  pdgid: "S008",
  description: "pi+-",
  summaries: {
    properties: [
      {
        pdgid: "S008M",
        description: "pi+- MASS",
        pdg_values: [{ value_text: "139.57039+-0.00018", unit: "MeV", scale_factor: 1.76094, type: "OUR FIT" }],
      },
      { pdgid: "S008W", description: "pi+- WIDTH", pdg_values: [] },
    ],
    branching_fractions: [
      {
        pdgid: "S008.1",
        description: "pi+ --> mu+ nu_mu",
        mode_number: 1,
        pdg_values: [{ value_text: "(99.98770+-0.00004)E-2", type: "OUR EVALUATION" }],
      },
    ],
  },
}

const EMPTY_SUMMARY = { status_code: 200, status_message: "OK", edition: "2026", pdgid: "S001", description: "nu_e", summaries: { properties: [] } }

const HIGGS_LISTING = {
  status_code: 200,
  status_message: "OK",
  edition: "2026",
  pdgid: "S126M",
  description: "H MASS",
  parent_pdgid: "S126",
  parent_description: "H",
  measurements: [
    {
      document_id: "HAYRAPETYAN 2025L",
      publication_name: "PR D111 092014",
      publication_year: 2025,
      doi: "10.1103/PhysRevD.111.092014",
      inspire_id: "2839209",
      title: "Measurement of the Higgs boson mass using the four-lepton final state",
      technique: "CMS",
      comment: "p p, 13 TeV, Z Z^* --> 4 lepton",
      measurement_values: [
        {
          column_name: "VALUE",
          value: 125.04,
          value_text: "125.04 +-0.12",
          display_value_text: "125.04 +-0.12",
          unit: "GeV",
          used_in_average: true,
          used_in_fit: true,
        },
      ],
    },
    {
      document_id: "AAD 2024X",
      publication_name: "PR D110 012001",
      publication_year: 2024,
      title: "Another Higgs mass measurement",
      technique: "ATLAS",
      measurement_values: [
        {
          column_name: "VALUE",
          value: 125.2,
          display_value_text: "125.2 +-0.3",
          unit: "GeV",
          used_in_average: false,
          used_in_fit: false,
        },
      ],
    },
  ],
}

const BRANCH_LISTING = {
  status_code: 200,
  status_message: "OK",
  edition: "2026",
  pdgid: "S008.1",
  description: "pi+ --> mu+ nu_mu",
  parent_pdgid: "S008",
  parent_description: "pi+-",
  related_data: [
    {
      pdgid: "S008R10",
      description: "G(pi+ --> e+ nu_e) / G(pi+ --> mu+ nu_mu)",
      note: "See note [a] in the list of pi+ decay modes above.",
      measurements: [
        {
          document_id: "AGUILAR-AREVALO 2015",
          publication_name: "PRL 115 071801",
          publication_year: 2015,
          doi: "10.1103/PhysRevLett.115.071801",
          title: "Improved Measurement of the pi --> e nu Branching Ratio",
          technique: "PIENU",
          measurement_values: [
            { column_name: "RATIO", value_text: "1.2327+-0.0023", used_in_average: true },
          ],
        },
      ],
    },
  ],
}

const NO_MEASUREMENTS = { status_code: 200, status_message: "OK", edition: "2026", pdgid: "S008", description: "pi+-", parent_pdgid: "S008", parent_description: "pi+-" }

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = new URL(String(rawUrl))
    const p = u.pathname
    const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json" } })
    if (p === "/info") return json(INFO)
    if (p === "/summaries/S126M") return json(HIGGS_MASS)
    if (p === "/summaries/S008") return json(PION)
    if (p === "/summaries/S126M/2024") return json({ ...HIGGS_MASS, edition: "2024" })
    if (p === "/summaries/S001") return json(EMPTY_SUMMARY)
    if (p === "/summaries/S999") return json({ status_code: 500, status_message: "Server error" }, 500)
    if (p === "/listings/S126M") return json(HIGGS_LISTING)
    if (p === "/listings/S008.1") return json(BRANCH_LISTING)
    if (p === "/listings/S008") return json(NO_MEASUREMENTS)
    return json({ status_code: 404, status_message: "No such PDG identifier" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("normalizePdgId and basic validations", () => {
  assert.equal(normalizePdgId(" s126m "), "S126M")
  assert.equal(normalizePdgId("S008.1"), "S008.1")
  assert.throws(() => normalizePdgId(""), /must not be empty/)
  assert.throws(() => normalizePdgId("XX"), /pdgid must look like S126M/)
  assert.throws(() => normalizePdgId("S12"), /pdgid must look like/)
})

test("get_info formats edition, citation, license", async () => {
  const out = await getInfo()
  assert.match(out, /^Particle Data Group API — edition 2026$/m)
  assert.match(out, /^Data release: 2026-05-30 13:41:24 PDT$/m)
  assert.match(out, /^Citation: F\. Takahashi et al\. \(Particle Data Group\), Int\. J\. Mod\. Phys\. A 41, 2630011 \(2026\)$/m)
  assert.match(out, /^License: CC BY 4\.0$/m)
})

test("search_particles finds common particles by symbol or name", async () => {
  const higgs = await searchParticles({ query: "higgs" })
  assert.match(higgs, /^Particles matching "higgs" — 1 of 36:$/m)
  assert.match(higgs, /^- S126 — H — Higgs boson$/m)

  const pi = await searchParticles({ query: "PI" })
  assert.match(pi, /2 of 36/)
  assert.match(pi, /^- S008 — pi\+- — charged pion$/m)
  assert.match(pi, /^- S009 — pi0 — neutral pion$/m)

  const none = await searchParticles({ query: "zzz" })
  assert.match(none, /No particles match "zzz" in the built-in index of 36 common particles/)
  await assert.rejects(() => searchParticles({ query: "  " }), /query must not be empty/)
})

test("get_summary handles single values, particle summaries and empty entries", async () => {
  const m = await getSummary({ pdgid: "s126m" })
  assert.match(m, /^# H MASS — S126M \(edition 2026\)$/m)
  assert.match(m, /^- OUR AVERAGE: 125\.13\+-0\.11 GeV \(scale factor 1\.52\)$/m)

  const ed = await getSummary({ pdgid: "S126M", edition: "2024" })
  assert.match(ed, /\(edition 2024\)/)

  const p = await getSummary({ pdgid: "S008" })
  assert.match(p, /^# pi\+- — S008 \(edition 2026\)$/m)
  assert.match(p, /^Properties:$/m)
  assert.match(p, /^- S008M — pi\+- MASS: OUR FIT: 139\.57039\+-0\.00018 MeV \(scale factor 1\.76\)$/m)
  assert.doesNotMatch(p, /S008W/)
  assert.match(p, /^Branching fractions:$/m)
  assert.match(p, /^- 1\. S008\.1 — pi\+ --> mu\+ nu_mu: OUR EVALUATION: \(99\.98770\+-0\.00004\)E-2$/m)

  const empty = await getSummary({ pdgid: "S001" })
  assert.match(empty, /No numeric summaries are listed for this PDG ID/)

  await assert.rejects(() => getSummary({ pdgid: "S126M", edition: "24" }), /edition must be a 4-digit year between 1900 and 2199/)
  await assert.rejects(() => getSummary({ pdgid: "S999" }), /PDG API: Server error — check that the PDG ID exists/)
})

test("get_listing formats measurements with flags and handles related data", async () => {
  const out = await getListing({ pdgid: "S126M", limit: 2 })
  assert.match(out, /^# Listings for S126M — H MASS \(edition 2026\) — 2 measurement\(s\)$/m)
  assert.match(out, /^Parent: S126 — H$/m)
  assert.match(out, /^1\. HAYRAPETYAN 2025L — PR D111 092014 \(2025\) — CMS$/m)
  assert.match(out, /^   Title: Measurement of the Higgs boson mass using the four-lepton final state$/m)
  assert.match(out, /^   Comment: p p, 13 TeV, Z Z\^\* --> 4 lepton$/m)
  assert.match(out, /^   VALUE: 125\.04 \+-0\.12 GeV \[used in average, used in fit\]$/m)
  assert.match(out, /^   DOI: 10\.1103\/PhysRevD\.111\.092014 \| INSPIRE: 2839209$/m)
  assert.match(out, /^2\. AAD 2024X — PR D110 012001 \(2024\) — ATLAS$/m)
  assert.match(out, /^   VALUE: 125\.2 \+-0\.3 GeV$/m)

  const limited = await getListing({ pdgid: "S126M", limit: 1 })
  assert.match(limited, /2 measurement\(s\), showing first 1/)
  assert.doesNotMatch(limited, /AAD 2024X/)

  const branch = await getListing({ pdgid: "S008.1" })
  assert.match(branch, /^# Listings for S008\.1 — pi\+ --> mu\+ nu_mu \(edition 2026\) — 1 measurement\(s\)$/m)
  assert.match(branch, /^Parent: S008 — pi\+-$/m)
  assert.match(branch, /^## S008R10 — G\(pi\+ --> e\+ nu_e\) \/ G\(pi\+ --> mu\+ nu_mu\)$/m)
  assert.match(branch, /^Note: See note \[a\] in the list of pi\+ decay modes above\.$/m)
  assert.match(branch, /^1\. AGUILAR-AREVALO 2015 — PRL 115 071801 \(2015\) — PIENU$/m)
  assert.match(branch, /^   RATIO: 1\.2327\+-0\.0023 \[used in average\]$/m)

  const none = await getListing({ pdgid: "S008" })
  assert.match(none, /No measurements listed for S008\./)

  await assert.rejects(() => getListing({ pdgid: "S008", limit: 51 }), /limit must be an integer between 1 and 50/)
  await assert.rejects(() => getListing({ pdgid: "XX" }), /pdgid must look like/)
})

test("caching and network errors are handled", async () => {
  await getInfo()
  await getInfo()
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("oops", { status: 503 })
  await assert.rejects(() => getInfo(), /PDG API: HTTP 503/)
  resetCache()
  globalThis.fetch = async () => {
    throw new Error("network down")
  }
  await assert.rejects(() => getInfo(), /PDG API request failed: network down/)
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
  for (const required of ["get_info", "search_particles", "get_summary", "get_listing"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

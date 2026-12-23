import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  getStudy,
  getStudyAnalysis,
  getStudyMetabolites,
  lookupCompound,
  lookupMetabolite,
  resetCache,
  searchStudies,
  toItems,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const FIXTURES = {
  "/rest/study/study_title/covid/summary": {
    "1": {
      study_id: "ST004667",
      study_title: "COVID-19 astrocytes and exosomes",
      species: "Homo sapiens",
      analysis_type: "LC-MS",
      number_of_samples: "42",
      release_date: "2026-03-29",
    },
    "2": {
      study_id: "ST003103",
      study_title: "Reinfection COVID study",
      species: "Homo sapiens",
      analysis_type: "LC-MS",
      number_of_samples: "120",
      release_date: "2022-09-09",
    },
  },
  "/rest/study/study_title/breast%20cancer/summary": {
    "1": {
      study_id: "ST005308",
      study_title: "RKIP in triple-negative breast cancer",
      species: "Homo sapiens",
      analysis_type: "LC-MS",
      number_of_samples: "11",
      release_date: "2026-10-13",
    },
  },
  "/rest/study/study_title/zzzz/summary": [],
  "/rest/study/study_id/ST000001/summary": {
    study_id: "ST000001",
    study_title: "Fatb Induction Experiment (FatBIE)",
    species: "Arabidopsis thaliana",
    institute: "University of California, Davis",
    analysis_type: "GC-MS",
    number_of_samples: "24",
    submission_date: "2013-01-15",
    release_date: "2013-02-14",
    license: "CC BY-NC-ND",
    study_url: "https://www.metabolomicsworkbench.org/data/DRCCMetadata.php?StudyID=ST000001",
  },
  "/rest/study/study_id/ST999999/summary": [],
  "/rest/study/study_id/ST000001/analysis": {
    study_id: "ST000001",
    analysis_id: "AN000001",
    analysis_summary: "GCMS positive ion mode",
    analysis_type: "MS",
    "chromatography system": "Agilent 6890N",
    column_name: "",
    chromatography_type: "GC",
    ms_instrument_name: "Leco Pegasus III GC TOF",
    ms_instrument_type: "GC-TOF",
    ms_type: "EI",
    ion_mode: "POSITIVE",
    units: "Peak height",
  },
  "/rest/study/study_id/ST999999/analysis": [],
  "/rest/study/study_id/ST000001/metabolites": {
    "1": { study_id: "ST000001", analysis_id: "AN000001", metabolite_name: "1,2,4-benzenetriol", refmet_name: "1,2,4-Trihydroxybenzene", refmet_id: "RM0022040" },
    "2": { study_id: "ST000001", analysis_id: "AN000001", metabolite_name: "1-monostearin", refmet_name: "MG 18:0/0:0/0:0", refmet_id: "RM0134397" },
    "3": { study_id: "ST000001", analysis_id: "AN000002", metabolite_name: "Citric acid", refmet_name: "Citric acid", refmet_id: "RM0135901" },
  },
  "/rest/study/study_id/ST999999/metabolites": [],
  "/rest/refmet/match/glucose": {
    refmet_name: "Glucose",
    formula: "C6H12O6",
    exactmass: "180.0634",
    super_class: "Carbohydrates",
    main_class: "Monosaccharides",
    sub_class: "Hexoses",
    refmet_id: "RM0135901",
  },
  "/rest/refmet/match/nope": { refmet_name: "-", refmet_id: "-" },
  "/rest/refmet/match/citric%20acid": { refmet_name: "Citric acid", formula: "C6H8O7", exactmass: "192.027", super_class: "Organic acids", refmet_id: "RM0135901" },
  "/rest/compound/regno/1001/all": {
    regno: "1001",
    formula: "C14H24O2",
    exactmass: "224.177630",
    inchi_key: "WNKCFMWRUNCITP-UHFFFAOYSA-N",
    name: "10-tetradecynoic acid",
    sys_name: "10-tetradecynoic acid",
    lm_id: "LMFA01030591",
    pubchem_cid: "5312712",
    smiles: "CCCC#CCCCCCCCCC(=O)O",
  },
  "/rest/compound/formula/C6H12O6/all": {
    Row1: { formula: "C6H12O6", regno: "38325", exactmass: "180.063388", inchi_key: "BJHIKXHVCXFQLS-PQLUHFTBSA-N", name: "D-Tagatose", sys_name: "(3S,4S,5R)-1,3,4,5,6-pentahydroxyhexan-2-one", pubchem_cid: "92092", hmdb_id: "HMDB0003418" },
    Row2: { formula: "C6H12O6", regno: "37288", exactmass: "180.063390", inchi_key: "WQZGKKKJIJFFOK-VFUOTHLCSA-N", name: "Beta-D-Glucose", pubchem_cid: "64689", hmdb_id: "HMDB0000122" },
  },
  "/rest/compound/regno/99999999/all": [],
  "/rest/compound/pubchem_cid/2244/all": {
    pubchem_cid: "2244",
    regno: "37905",
    formula: "C9H8O4",
    exactmass: "180.042259",
    inchi_key: "BSYNRYMUTXBXSQ-UHFFFAOYSA-N",
    name: "Aspirin",
    sys_name: "2-(acetyloxy)benzoic acid",
    hmdb_id: "HMDB0001879",
    kegg_id: "C01405",
    chebi_id: "15365",
    metacyc_id: "CPD-524",
    smiles: "CC(=O)Oc1ccccc1C(=O)O",
  },
}

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = new URL(String(rawUrl))
    const key = decodeURIComponent(u.pathname + u.search).replace(/ /g, "%20")
    if (u.pathname === "/rest/study/study_title/htmlraw/summary") return new Response("<html>not allowed</html>", { status: 200 })
    if (FIXTURES[key] !== undefined) return new Response(JSON.stringify(FIXTURES[key]), { status: 200, headers: { "content-type": "application/json" } })
    return new Response("not found", { status: 404 })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("toItems normalizes single objects, numeric maps and arrays", () => {
  assert.deepEqual(toItems([]), [])
  assert.deepEqual(toItems({ a: 1 }), [{ a: 1 }])
  assert.equal(toItems({ "1": { a: 1 }, "2": { a: 2 } }).length, 2)
  assert.equal(toItems({ Row1: { a: 1 } })[0].a, 1)
})

test("search_studies lists matches and handles no results", async () => {
  const out = await searchStudies({ keyword: "covid" })
  assert.match(out, /^Studies matching "covid" — 2 total$/m)
  assert.match(out, /^- ST004667 — COVID-19 astrocytes and exosomes — Homo sapiens — LC-MS — 42 samples — released 2026-03-29$/m)
  assert.match(out, /^- ST003103 — Reinfection COVID study — Homo sapiens — LC-MS — 120 samples — released 2022-09-09$/m)

  const one = await searchStudies({ keyword: "covid", limit: 1 })
  assert.match(one, /2 total, showing first 1/)
  assert.doesNotMatch(one, /ST003103/)

  const spaced = await searchStudies({ keyword: "breast cancer" })
  assert.match(spaced, /ST005308 — RKIP in triple-negative breast cancer/)

  const none = await searchStudies({ keyword: "zzzz" })
  assert.match(none, /No studies found with a title matching "zzzz"/)

  await assert.rejects(() => searchStudies({ keyword: "  " }), /keyword must not be empty/)
  await assert.rejects(() => searchStudies({ keyword: "covid", limit: 51 }), /limit must be an integer between 1 and 50/)
})

test("get_study and get_study_analysis format study metadata", async () => {
  const st = await getStudy({ study_id: "st000001" })
  assert.match(st, /^# ST000001 — Fatb Induction Experiment \(FatBIE\)$/m)
  assert.match(st, /^Species: Arabidopsis thaliana$/m)
  assert.match(st, /^Institute: University of California, Davis$/m)
  assert.match(st, /^Analysis type: GC-MS$/m)
  assert.match(st, /^Samples: 24$/m)
  assert.match(st, /^Released: 2013-02-14$/m)
  assert.match(st, /^URL: https:\/\/www\.metabolomicsworkbench\.org\/data\/DRCCMetadata\.php\?StudyID=ST000001$/m)
  assert.match(await getStudy({ study_id: "ST999999" }), /No study found with id ST999999/)
  await assert.rejects(() => getStudy({ study_id: "ST1" }), /study_id must look like ST000001/)

  const an = await getStudyAnalysis({ study_id: "ST000001" })
  assert.match(an, /^Analysis for ST000001 — 1 analysis record\(s\)$/m)
  assert.match(an, /^# AN000001 — GCMS positive ion mode$/m)
  assert.match(an, /^- chromatography_type: GC$/m)
  assert.match(an, /^- ms_instrument_name: Leco Pegasus III GC TOF$/m)
  assert.match(an, /^- ion_mode: POSITIVE$/m)
  assert.doesNotMatch(an, /column_name/)
  assert.match(await getStudyAnalysis({ study_id: "ST999999" }), /No analysis records found for ST999999/)
})

test("get_study_metabolites shows names, RefMet mapping and analysis tags", async () => {
  const out = await getStudyMetabolites({ study_id: "ST000001" })
  assert.match(out, /^Metabolites for ST000001 — 3 total across 2 analyses$/m)
  assert.match(out, /^- 1,2,4-benzenetriol -> 1,2,4-Trihydroxybenzene \(RM0022040\) \[AN000001\]$/m)
  assert.match(out, /^- 1-monostearin -> MG 18:0\/0:0\/0:0 \(RM0134397\) \[AN000001\]$/m)
  assert.match(out, /^- Citric acid \(RM0135901\) \[AN000002\]$/m)

  const limited = await getStudyMetabolites({ study_id: "ST000001", limit: 2 })
  assert.match(limited, /3 total across 2 analyses, showing first 2/)
  assert.doesNotMatch(limited, /Citric acid/)
  assert.match(await getStudyMetabolites({ study_id: "ST999999" }), /No metabolites listed for ST999999/)
  await assert.rejects(() => getStudyMetabolites({ study_id: "ST000001", limit: 201 }), /limit must be an integer between 1 and 200/)
})

test("lookup_metabolite matches RefMet names", async () => {
  const out = await lookupMetabolite({ name: "glucose" })
  assert.match(out, /^RefMet match for "glucose":$/m)
  assert.match(out, /^- RefMet name: Glucose$/m)
  assert.match(out, /^- Formula: C6H12O6$/m)
  assert.match(out, /^- Exact mass: 180\.0634$/m)
  assert.match(out, /^- Main class: Monosaccharides$/m)
  assert.match(out, /^- RefMet ID: RM0135901$/m)

  const spaced = await lookupMetabolite({ name: "citric acid" })
  assert.match(spaced, /^- RefMet name: Citric acid$/m)
  assert.match(spaced, /^- Super class: Organic acids$/m)
  assert.doesNotMatch(spaced, /Sub class/)

  const none = await lookupMetabolite({ name: "nope" })
  assert.match(none, /No RefMet match for "nope"/)
  await assert.rejects(() => lookupMetabolite({ name: " " }), /name must not be empty/)
})

test("lookup_compound handles single matches and formula lists", async () => {
  const one = await lookupCompound({ identifier_type: "regno", value: "1001" })
  assert.match(one, /^Compounds matching regno "1001" — 1 total$/m)
  assert.match(one, /^- 10-tetradecynoic acid — regno 1001 — C14H24O2 \(exact mass 224\.177630\)$/m)
  assert.match(one, /^  - InChIKey: WNKCFMWRUNCITP-UHFFFAOYSA-N$/m)
  assert.match(one, /^  - SMILES: CCCC#CCCCCCCCCC\(=O\)O$/m)
  assert.match(one, /^  - IDs: PubChem CID: 5312712; LipidMaps: LMFA01030591$/m)
  assert.doesNotMatch(one, /Systematic name/)

  const asp = await lookupCompound({ identifier_type: "pubchem_cid", value: "2244" })
  assert.match(asp, /^- Aspirin — regno 37905 — C9H8O4 \(exact mass 180\.042259\)$/m)
  assert.match(asp, /^  - Systematic name: 2-\(acetyloxy\)benzoic acid$/m)
  assert.match(asp, /^  - IDs: PubChem CID: 2244; HMDB: HMDB0001879; KEGG: C01405; ChEBI: 15365; MetaCyc: CPD-524$/m)

  const formula = await lookupCompound({ identifier_type: "formula", value: "C6H12O6" })
  assert.match(formula, /^Compounds matching formula "C6H12O6" — 2 total$/m)
  assert.match(formula, /^- D-Tagatose — regno 38325 — C6H12O6 \(exact mass 180\.063388\)$/m)
  assert.match(formula, /^- Beta-D-Glucose — regno 37288/m)
  assert.match(formula, /^  - IDs: PubChem CID: 64689; HMDB: HMDB0000122$/m)

  const limited = await lookupCompound({ identifier_type: "formula", value: "C6H12O6", limit: 1 })
  assert.match(limited, /2 total, showing first 1/)
  assert.doesNotMatch(limited, /Beta-D-Glucose/)

  assert.match(await lookupCompound({ identifier_type: "regno", value: "99999999" }), /No compound found in Metabolomics Workbench with regno "99999999"/)
  await assert.rejects(() => lookupCompound({ identifier_type: "name", value: "glucose" }), /identifier_type must be one of: formula, regno/)
  await assert.rejects(() => lookupCompound({ identifier_type: "regno", value: " " }), /value must not be empty/)
})

test("caching and bad responses are handled", async () => {
  await getStudy({ study_id: "ST000001" })
  await getStudy({ study_id: "ST000001" })
  assert.equal(fetchCalls, 1)
  await assert.rejects(() => searchStudies({ keyword: "htmlraw" }), /unexpected response \(not JSON\)/)
  resetCache()
  globalThis.fetch = async () => new Response("down", { status: 502 })
  await assert.rejects(() => getStudy({ study_id: "ST000001" }), /responded HTTP 502/)
  resetCache()
  globalThis.fetch = async () => {
    throw new Error("network down")
  }
  await assert.rejects(() => getStudy({ study_id: "ST000001" }), /request failed: network down/)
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
  for (const required of ["search_studies", "get_study", "get_study_analysis", "get_study_metabolites", "lookup_metabolite", "lookup_compound"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

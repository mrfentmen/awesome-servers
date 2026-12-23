/**
 * Live smoke test against the Metabolomics Workbench REST API.
 */
import { getStudy, getStudyAnalysis, getStudyMetabolites, lookupCompound, lookupMetabolite, resetCache, searchStudies } from "../dist/api.js"

resetCache()
const checks = []

const search = await searchStudies({ keyword: "covid", limit: 3 })
checks.push(["search_studies", /^Studies matching "covid" — \d+ total, showing first 3$/m.test(search) && /- ST\d{6} —/.test(search), search.split("\n")[0]])

const study = await getStudy({ study_id: "ST000001" })
checks.push(["get_study", /^# ST000001 — .+$/m.test(study) && /^Species: /m.test(study), study.split("\n")[0]])

const analysis = await getStudyAnalysis({ study_id: "ST000001" })
checks.push(["get_study_analysis", /^Analysis for ST000001 — \d+ analysis record\(s\)$/m.test(analysis) && /^# AN\d+ — /m.test(analysis), analysis.split("\n")[0]])

const mets = await getStudyMetabolites({ study_id: "ST000001", limit: 3 })
checks.push(["get_study_metabolites", /^Metabolites for ST000001 — \d+ total/m.test(mets) && /^- /m.test(mets), mets.split("\n")[0]])

const refmet = await lookupMetabolite({ name: "glucose" })
checks.push(["lookup_metabolite", /^- RefMet name: Glucose$/m.test(refmet) && /^- Formula: C6H12O6$/m.test(refmet), refmet.split("\n")[1] ?? refmet])

const compound = await lookupCompound({ identifier_type: "pubchem_cid", value: "2244" })
checks.push(["lookup_compound", /Aspirin/.test(compound) && /InChIKey: BSYNRYMUTXBXSQ-UHFFFAOYSA-N/.test(compound), compound.split("\n")[2] ?? compound])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)

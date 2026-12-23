/**
 * Live smoke test against the Zooniverse Panoptes API.
 */
import { getProject, listSubjectSets, listWorkflows, resetCache, searchProjects } from "../dist/api.js"

resetCache()
const checks = []

const search = await searchProjects({ query: "galaxy", page_size: 3 })
checks.push(["search_projects", /^Zooniverse projects matching "galaxy" \(\d+ total, page 1 of \d+\):$/m.test(search) && /^- \d+ — /m.test(search), search.split("\n")[0]])

const proj = await getProject({ project_id: "1879" })
checks.push(["get_project", /^# .+ — project 1879$/m.test(proj) && /^URL: https:\/\/www\.zooniverse\.org\/projects\//m.test(proj), proj.split("\n")[0]])

const wf = await listWorkflows({ project_id: "1879", page_size: 3 })
checks.push(["list_workflows", /^Workflows for project 1879 \(\d+ total/m.test(wf) && /^- \d+ — /m.test(wf), wf.split("\n")[2] ?? wf.split("\n")[0]])

const sets = await listSubjectSets({ project_id: "1879", page_size: 3 })
checks.push(["list_subject_sets", /^Subject sets for project 1879 \(\d+ total/m.test(sets) && /^- \d+ — /m.test(sets), sets.split("\n")[2] ?? sets.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)

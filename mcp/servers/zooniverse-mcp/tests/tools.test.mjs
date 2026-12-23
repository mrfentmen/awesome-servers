import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getProject, listSubjectSets, listWorkflows, resetCache, searchProjects } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const PROJECT_1879 = {
  id: "1879",
  display_name: "Galaxy Zoo: star or wrong sized image of galaxy?",
  title: "Galaxy Zoo: star or wrong sized image of galaxy?",
  slug: "klmasters/galaxy-zoo-star-or-wrong-sized-image-of-galaxy",
  classifications_count: 4302,
  classifiers_count: 314,
  subjects_count: 2076,
  retired_subjects_count: 527,
  created_at: "2016-01-04T14:21:09.609Z",
  updated_at: "2026-12-22T06:24:35.319Z",
  available_languages: ["en"],
  primary_language: "en",
  live: true,
  private: false,
  tags: ["astronomy"],
  launch_date: null,
  description: "Help us quickly sort a small sample of images that are supposed to be of galaxies.",
  introduction: "This is a quick Galaxy Zoo side project with a small sample of images.\n\nMore text here.",
}

const PROJECT_21 = { id: "21", display_name: "Galaxy Zoo", slug: "zooniverse/galaxy-zoo", live: true, classifications_count: 100, subjects_count: 50 }

const WORKFLOW = {
  id: "1200",
  display_name: "Classify",
  active: true,
  first_task: "init",
  tasks: { init: { type: "single" }, T1: { type: "drawing" } },
  steps: [],
  classifications_count: 4302,
  subjects_count: 2076,
  retired_set_member_subjects_count: 527,
  created_at: "2016-01-04T14:23:36.600Z",
  updated_at: "2019-07-08T15:10:03.380Z",
  finished_at: null,
}

const SUBJECT_SET = {
  id: "2908",
  display_name: "MaNGA not in GZ2 or GZ4",
  set_member_subjects_count: 2076,
  metadata: {},
  created_at: "2016-01-04T14:36:39.039Z",
  updated_at: "2016-01-04T15:04:45.236Z",
}

const SUBJECT_SET_META = {
  id: "3001",
  display_name: "Survey batch 2",
  set_member_subjects_count: 12,
  metadata: { survey: "SDSS", batch: 2 },
  created_at: "2024-05-01T10:00:00.000Z",
  updated_at: "2024-05-02T10:00:00.000Z",
}

const meta = (key, count, page, pageSize, pageCount) => ({
  projects: key === "projects" ? { count, page, page_size: pageSize, page_count: pageCount } : undefined,
  workflows: key === "workflows" ? { count, page, page_size: pageSize, page_count: pageCount } : undefined,
  subject_sets: key === "subject_sets" ? { count, page, page_size: pageSize, page_count: pageCount } : undefined,
})

let fetchCalls = 0
let lastHeaders = null
function stubFetch() {
  fetchCalls = 0
  lastHeaders = null
  globalThis.fetch = async (rawUrl, init) => {
    fetchCalls += 1
    lastHeaders = init?.headers ?? null
    const u = new URL(String(rawUrl))
    const p = u.pathname
    const json = (obj) => new Response(JSON.stringify(obj), { status: 200, headers: { "content-type": "application/json" } })
    if (p === "/api/projects" && u.searchParams.get("search") === "galaxy") {
      return json({ projects: [PROJECT_1879, PROJECT_21], meta: meta("projects", 114, Number(u.searchParams.get("page")), Number(u.searchParams.get("page_size")), 12) })
    }
    if (p === "/api/projects" && u.searchParams.get("search") === "zzzz") return json({ projects: [], meta: meta("projects", 0, 1, 10, 0) })
    if (p === "/api/projects/1879") return json({ projects: [PROJECT_1879], meta: meta("projects", 1, 1, 20, 1) })
    if (p === "/api/projects/999999") return json({ projects: [], meta: meta("projects", 0, 1, 20, 0) })
    if (p === "/api/projects" && u.searchParams.get("slug") === "zooniverse/galaxy-zoo") return json({ projects: [PROJECT_21], meta: meta("projects", 1, 1, 20, 1) })
    if (p === "/api/workflows" && u.searchParams.get("project_ids") === "1879") {
      return json({ workflows: [WORKFLOW], meta: meta("workflows", 1, Number(u.searchParams.get("page")), Number(u.searchParams.get("page_size")), 1) })
    }
    if (p === "/api/workflows" && u.searchParams.get("project_ids") === "999999") return json({ workflows: [], meta: meta("workflows", 0, 1, 10, 0) })
    if (p === "/api/subject_sets" && u.searchParams.get("project_ids") === "1879") {
      return json({ subject_sets: [SUBJECT_SET, SUBJECT_SET_META], meta: meta("subject_sets", 2, 1, 10, 1) })
    }
    if (p === "/api/subject_sets" && u.searchParams.get("project_ids") === "999999") return json({ subject_sets: [], meta: meta("subject_sets", 0, 1, 10, 0) })
    return new Response("not found", { status: 404 })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("search_projects lists projects with pagination and sends JSON:API headers", async () => {
  const out = await searchProjects({ query: "galaxy" })
  assert.match(out, /^Zooniverse projects matching "galaxy" \(114 total, page 1 of 12\):$/m)
  assert.match(out, /^- 1879 — Galaxy Zoo: star or wrong sized image of galaxy\? — slug: klmasters\/galaxy-zoo-star-or-wrong-sized-image-of-galaxy$/m)
  assert.match(out, /^  4302 classifications \| 2076 subjects \| languages: en \| live$/m)
  assert.match(out, /^  Help us quickly sort a small sample of images that are supposed to be of galaxies\.$/m)
  assert.match(out, /^- 21 — Galaxy Zoo — slug: zooniverse\/galaxy-zoo$/m)
  assert.equal(lastHeaders.accept, "application/vnd.api+json; version=1")

  const page2 = await searchProjects({ query: "galaxy", page: 2, page_size: 2 })
  assert.match(page2, /\(114 total, page 2 of 12\)/)

  assert.match(await searchProjects({ query: "zzzz" }), /No Zooniverse projects found matching "zzzz"/)
  await assert.rejects(() => searchProjects({ query: " " }), /query must not be empty/)
  await assert.rejects(() => searchProjects({ query: "galaxy", page_size: 21 }), /page_size must be an integer between 1 and 20/)
  await assert.rejects(() => searchProjects({ query: "galaxy", page: 0 }), /page must be an integer between 1 and 100/)
})

test("get_project accepts numeric ids and slugs and formats details", async () => {
  const out = await getProject({ project_id: "1879" })
  assert.match(out, /^# Galaxy Zoo: star or wrong sized image of galaxy\? — project 1879$/m)
  assert.match(out, /^Slug: klmasters\/galaxy-zoo-star-or-wrong-sized-image-of-galaxy$/m)
  assert.match(out, /^Live: yes$/m)
  assert.match(out, /^Classifications: 4302$/m)
  assert.match(out, /^Classifiers: 314$/m)
  assert.match(out, /^Subjects: 2076 \(retired: 527\)$/m)
  assert.match(out, /^Languages: en$/m)
  assert.match(out, /^Tags: astronomy$/m)
  assert.match(out, /^Created: 2016-01-04$/m)
  assert.match(out, /^Updated: 2026-12-22$/m)
  assert.match(out, /^URL: https:\/\/www\.zooniverse\.org\/projects\/klmasters\/galaxy-zoo-star-or-wrong-sized-image-of-galaxy$/m)
  assert.match(out, /^Description: Help us quickly sort a small sample of images that are supposed to be of galaxies\.$/m)
  assert.match(out, /^Introduction: This is a quick Galaxy Zoo side project with a small sample of images\. More text here\.$/m)
  assert.doesNotMatch(out, /Launch date/)

  const slug = await getProject({ project_id: "zooniverse/galaxy-zoo" })
  assert.match(slug, /^# Galaxy Zoo — project 21$/m)

  assert.match(await getProject({ project_id: "999999" }), /No Zooniverse project found for "999999"/)
  await assert.rejects(() => getProject({ project_id: "bad id!" }), /project_id must be a numeric project id \(e\.g\. 1879\) or a slug/)
  await assert.rejects(() => getProject({ project_id: " " }), /project_id must not be empty/)
})

test("list_workflows formats workflow stats and task keys", async () => {
  const out = await listWorkflows({ project_id: "1879" })
  assert.match(out, /^Workflows for project 1879 \(1 total, page 1 of 1\):$/m)
  assert.match(out, /^- 1200 — Classify — active — first task: init — tasks: 2$/m)
  assert.match(out, /^  Task keys: init, T1$/m)
  assert.match(out, /^  Classifications: 4302 \| Subjects: 2076 \| Retired subjects: 527 \| Created: 2016-01-04 \| Finished: not finished$/m)

  assert.match(await listWorkflows({ project_id: "999999" }), /No workflows found for project 999999/)
  await assert.rejects(() => listWorkflows({ project_id: "abc" }), /project_id must be a numeric id \(e\.g\. 1879\)/)
})

test("list_subject_sets formats counts and metadata", async () => {
  const out = await listSubjectSets({ project_id: "1879" })
  assert.match(out, /^Subject sets for project 1879 \(2 total, page 1 of 1\):$/m)
  assert.match(out, /^- 2908 — MaNGA not in GZ2 or GZ4 — 2076 subjects — created 2016-01-04$/m)
  assert.match(out, /^- 3001 — Survey batch 2 — 12 subjects — created 2024-05-01$/m)
  assert.match(out, /^  Metadata: \{"survey":"SDSS","batch":2\}$/m)
  assert.doesNotMatch(out, /Metadata: \{\}/)

  assert.match(await listSubjectSets({ project_id: "999999" }), /No subject sets found for project 999999/)
  await assert.rejects(() => listSubjectSets({ project_id: "1879", page_size: 0 }), /page_size must be an integer between 1 and 20/)
})

test("caching and errors are handled", async () => {
  await getProject({ project_id: "1879" })
  await getProject({ project_id: "1879" })
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("down", { status: 502 })
  await assert.rejects(() => getProject({ project_id: "1879" }), /Zooniverse responded HTTP 502/)
  resetCache()
  globalThis.fetch = async () => new Response("<html>bad</html>", { status: 200 })
  await assert.rejects(() => getProject({ project_id: "1879" }), /Zooniverse returned invalid JSON/)
  resetCache()
  globalThis.fetch = async () => {
    throw new Error("network down")
  }
  await assert.rejects(() => getProject({ project_id: "1879" }), /Zooniverse request failed: network down/)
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
  for (const required of ["search_projects", "get_project", "list_workflows", "list_subject_sets"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

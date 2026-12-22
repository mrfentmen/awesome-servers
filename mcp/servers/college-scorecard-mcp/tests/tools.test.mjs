import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { compareSchools, getSchool, resetCache, searchSchools } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const HARVARD = {
  id: 166027,
  "school.name": "Harvard University",
  "school.city": "Cambridge",
  "school.state": "MA",
  "school.zip": "02138",
  "school.school_url": "www.harvard.edu",
  "school.ownership": 2,
  "school.main_campus": 1,
  "latest.student.size": 7038,
  "latest.admissions.admission_rate.overall": 0.0365,
  "latest.cost.tuition.in_state": 59076,
  "latest.cost.tuition.out_of_state": 59076,
  "latest.earnings.10_yrs_after_entry.median": 98500,
  "latest.completion.rate_suppressed.overall": 0.974,
}
const BROWN = {
  id: 217156,
  "school.name": "Brown University",
  "school.city": "Providence",
  "school.state": "RI",
  "school.zip": "02912",
  "school.school_url": "https://www.brown.edu",
  "school.ownership": 2,
  "school.main_campus": 1,
  "latest.student.size": 7421,
  "latest.admissions.admission_rate.overall": 0.053,
  "latest.cost.tuition.in_state": 65776,
  "latest.cost.tuition.out_of_state": 65776,
  "latest.earnings.10_yrs_after_entry.median": 87300,
  "latest.completion.rate_suppressed.overall": 0.958,
}
const URI = {
  id: 217484,
  "school.name": "University of Rhode Island",
  "school.city": "Kingston",
  "school.state": "RI",
  "school.zip": "02881",
  "school.school_url": "www.uri.edu",
  "school.ownership": 1,
  "latest.student.size": 14872,
  "latest.admissions.admission_rate.overall": 0.774,
  "latest.cost.tuition.in_state": 16808,
  "latest.cost.tuition.out_of_state": 34962,
  "latest.earnings.10_yrs_after_entry.median": 59200,
  "latest.completion.rate_suppressed.overall": 0.705,
}
const ALL = [HARVARD, BROWN, URI]

let fetchCalls = 0
const seen = []
function stubFetch() {
  fetchCalls = 0
  seen.length = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const url = new URL(String(rawUrl))
    seen.push(url)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (url.origin + url.pathname !== "https://api.data.gov/ed/collegescorecard/v1/schools.json") return json({}, 404)
    if (!url.searchParams.get("api_key")) return json({ error: "missing key" }, 401)
    let rows = ALL
    const id = url.searchParams.get("id")
    const name = url.searchParams.get("school.name")
    const state = url.searchParams.get("school.state")
    const ownership = url.searchParams.get("school.ownership")
    if (id) rows = rows.filter((r) => String(r.id) === id)
    if (name) rows = rows.filter((r) => r["school.name"].toLowerCase().includes(name.toLowerCase()))
    if (state) rows = rows.filter((r) => r["school.state"] === state)
    if (ownership) rows = rows.filter((r) => String(r["school.ownership"]) === ownership)
    const perPage = Number(url.searchParams.get("per_page") ?? "10")
    const page = Number(url.searchParams.get("page") ?? "0")
    return json({ metadata: { page, per_page: perPage, total: rows.length }, results: rows.slice(page * perPage, page * perPage + perPage) })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("search_schools filters by name, state and ownership and pages results", async () => {
  const all = await searchSchools({ state: "RI" })
  assert.match(all, /^College Scorecard — 2 schools match state RI$/m)
  assert.match(all, /^217156 — Brown University — Providence, RI — Private nonprofit — 7,421 students — admit 5\.3%$/m)
  assert.match(all, /^217484 — University of Rhode Island — Kingston, RI — Public — 14,872 students — admit 77\.4%$/m)

  const one = await searchSchools({ name: "harvard" })
  assert.match(one, /^College Scorecard — 1 school match name "harvard"$/m)
  assert.match(one, /166027 — Harvard University — Cambridge, MA — Private nonprofit — 7,038 students — admit 3\.7%/)
  assert.doesNotMatch(one, /Brown/)

  const pub = await searchSchools({ state: "ri", ownership: 1 })
  assert.match(pub, /state RI, Public/)
  assert.match(pub, /University of Rhode Island/)
  assert.doesNotMatch(pub, /Brown University/)

  const paged = await searchSchools({ state: "RI", limit: 1, page: 1 })
  assert.match(paged, /showing 2–2/)
  assert.match(paged, /University of Rhode Island/)

  const none = await searchSchools({ name: "zzz" })
  assert.match(none, /^No schools match name "zzz"\./)

  const key = seen[0].searchParams.get("api_key")
  assert.equal(key, process.env.SCORECARD_API_KEY?.trim() || "DEMO_KEY")
  await assert.rejects(() => searchSchools({}), /at least one filter/)
  await assert.rejects(() => searchSchools({ state: "Rhode Island" }), /two-letter US state code/)
  await assert.rejects(() => searchSchools({ state: "RI", ownership: 4 }), /ownership must be 1/)
  await assert.rejects(() => searchSchools({ state: "RI", limit: 51 }), /between 1 and 50/)
  await assert.rejects(() => searchSchools({ state: "RI", page: -1 }), /non-negative integer/)
})

test("get_school formats details and handles unknown ids", async () => {
  const out = await getSchool({ id: 166027 })
  assert.match(out, /^# Harvard University \(id 166027\)$/m)
  assert.match(out, /^Location: Cambridge, MA, 02138$/m)
  assert.match(out, /^Ownership: Private nonprofit · main campus$/m)
  assert.match(out, /^Website: https:\/\/www\.harvard\.edu$/m)
  assert.match(out, /^Undergraduate size: 7,038$/m)
  assert.match(out, /^Admission rate: 3\.7%$/m)
  assert.match(out, /^Tuition: \$59,076 \/ \$59,076$/m)
  assert.match(out, /^Median earnings 10 years after entry: \$98,500$/m)
  assert.match(out, /^Completion rate: 97\.4%$/m)

  const brown = await getSchool({ id: 217156 })
  assert.match(brown, /Website: https:\/\/www\.brown\.edu/)

  await assert.rejects(() => getSchool({ id: 999 }), /school id 999 not found/)
  await assert.rejects(() => getSchool({ id: 0 }), /positive integer/)
})

test("compare_schools compares 2 to 5 schools", async () => {
  const out = await compareSchools({ ids: [166027, 217156, 217484] })
  assert.match(out, /^College Scorecard comparison — 3 schools$/m)
  assert.match(out, /^## Harvard University \(id 166027\)$/m)
  assert.match(out, /^## Brown University \(id 217156\)$/m)
  assert.match(out, /^## University of Rhode Island \(id 217484\)$/m)
  assert.match(out, /^Tuition in-state: \$65,776 · out-of-state: \$65,776$/m)
  assert.match(out, /^Median earnings 10 years after entry: \$59,200$/m)

  await assert.rejects(() => compareSchools({ ids: [166027] }), /2 to 5/)
  await assert.rejects(() => compareSchools({ ids: [166027, 166027] }), /at least 2 different/)
  await assert.rejects(() => compareSchools({ ids: [166027, 999] }), /school id 999 not found/)
})

test("caching and HTTP errors are clear", async () => {
  await searchSchools({ state: "RI" })
  const before = fetchCalls
  await searchSchools({ state: "RI" })
  assert.equal(fetchCalls, before)
  resetCache()
  globalThis.fetch = async () => new Response("down", { status: 503 })
  await assert.rejects(() => searchSchools({ state: "RI" }), /College Scorecard responded HTTP 503/)
  resetCache()
  globalThis.fetch = async () => new Response("oops", { status: 200 })
  await assert.rejects(() => searchSchools({ state: "RI" }), /returned invalid JSON/)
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
  for (const required of ["search_schools", "get_school", "compare_schools"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

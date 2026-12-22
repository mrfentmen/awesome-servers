import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getCase, listCases, listReporters, listVolumes, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const REPORTERS = [
  {
    id: 983,
    slug: "us",
    short_name: "U.S.",
    full_name: "United States Reports",
    start_year: 1754,
    end_year: 2014,
    jurisdictions: [{ id: 39, name: "U.S.", name_long: "United States" }],
  },
  {
    id: 210,
    slug: "f2d",
    short_name: "F.2d",
    full_name: "Federal Reporter, Second Series",
    start_year: 1924,
    end_year: 1993,
    jurisdictions: [{ id: 56, name: "Fed.", name_long: "United States" }],
  },
]

const US_VOLUMES_HTML = `<ul><li><a href='https://static.case.law/'>Home</a></li></ul><table>
<tr><td><a href='https://static.case.law/us/1/'>1</a></td><td><a href='https://static.case.law/us/1.zip'>zip</a></td></tr>
<tr><td><a href='https://static.case.law/us/2/'>2</a></td><td><a href='https://static.case.law/us/2.zip'>zip</a></td></tr>
<tr><td><a href='https://static.case.law/us/10/'>10</a></td><td><a href='https://static.case.law/us/10.zip'>zip</a></td></tr>
</table>`

const CASES_META = [
  {
    id: 1408376,
    name: "Anonymous",
    name_abbreviation: "Anonymous",
    decision_date: "1754-09",
    first_page: "1",
    last_page: "2",
    citations: [{ type: "nominative", cite: "1 Dall. 1" }, { type: "official", cite: "1 U.S. 1" }],
    court: { name: "Supreme Court of Pennsylvania", name_abbreviation: "Pa.", id: 8832 },
    jurisdiction: { name_long: "Pennsylvania", name: "Pa." },
    file_name: "0001-01",
  },
  {
    id: 1408380,
    name: "State v. Smith",
    name_abbreviation: "State v. Smith",
    decision_date: "1754-10",
    first_page: "5",
    last_page: "9",
    citations: [{ type: "official", cite: "1 U.S. 5" }],
    court: { name: "Supreme Court of Pennsylvania", name_abbreviation: "Pa." },
    jurisdiction: { name_long: "Pennsylvania", name: "Pa." },
    file_name: "0005-01",
  },
]

const CASE_JSON = {
  id: 1408376,
  name: "Anonymous",
  name_abbreviation: "Anonymous",
  decision_date: "1754-09",
  first_page: "1",
  last_page: "2",
  citations: [{ type: "official", cite: "1 U.S. 1" }],
  court: { name: "Supreme Court of Pennsylvania", name_abbreviation: "Pa." },
  jurisdiction: { name_long: "Pennsylvania", name: "Pa." },
  docket_number: "",
  casebody: {
    opinions: [
      {
        type: "opinion",
        author: "McKean, C.J.",
        text: "Adjudged by the court, that the statute of frauds and perjuries does not extend to this province.\n\nThe rule laid down is plain.",
      },
    ],
  },
}

const TWO_OPINION_JSON = {
  ...CASE_JSON,
  name: "State v. Smith",
  name_abbreviation: "State v. Smith",
  first_page: "5",
  casebody: {
    opinions: [
      { type: "opinion", author: "Judge A", text: "First opinion text." },
      { type: "dissent", author: "Judge B", text: "Second opinion text." },
    ],
  },
}

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u === "https://static.case.law/ReportersMetadata.json") return json(REPORTERS)
    if (u === "https://static.case.law/us/") return new Response(US_VOLUMES_HTML, { status: 200, headers: { "content-type": "text/html" } })
    if (u === "https://static.case.law/us/1/CasesMetadata.json") return json(CASES_META)
    if (u === "https://static.case.law/us/1/cases/0001-01.json") return json(CASE_JSON)
    if (u === "https://static.case.law/us/1/cases/0005-01.json") return json(TWO_OPINION_JSON)
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_reporters lists, filters and limits reporters", async () => {
  const all = await listReporters({})
  assert.match(all, /^Case\.law reporters — 2 matches of 2$/m)
  assert.match(all, /^us — U\.S\. — United States Reports \(1754–2014\) · United States$/m)
  assert.match(all, /^f2d — F\.2d — Federal Reporter, Second Series \(1924–1993\) · United States$/m)

  const one = await listReporters({ query: "federal" })
  assert.match(one, /1 match of 2/)
  assert.match(one, /f2d — F\.2d/)
  assert.doesNotMatch(one, /^us — /m)

  const jur = await listReporters({ jurisdiction: "Pennsylvania" })
  assert.match(jur, /^No reporters match jurisdiction "Pennsylvania"\./)

  const limited = await listReporters({ limit: 1 })
  assert.match(limited, /2 matches of 2 \(showing 1\)/)
  await assert.rejects(() => listReporters({ limit: 0 }), /between 1 and 100/)
  await assert.rejects(() => listReporters({ query: "x".repeat(101) }), /100 characters or fewer/)
})

test("list_volumes parses and sorts volumes for a reporter slug or short name", async () => {
  const out = await listVolumes({ reporter: "us" })
  assert.match(out, /^U\.S\. \(United States Reports\) — 3 volumes$/m)
  assert.match(out, /^1, 2, 10$/m)
  const byShort = await listVolumes({ reporter: "U.S." })
  assert.match(byShort, /— 3 volumes/)
  await assert.rejects(() => listVolumes({ reporter: "nope" }), /unknown reporter "nope"/)
  await assert.rejects(() => listVolumes({ reporter: "" }), /must not be empty/)
})

test("list_cases shows metadata and supports paging", async () => {
  const out = await listCases({ reporter: "us", volume: 1 })
  assert.match(out, /^U\.S\. volume 1 — 2 cases$/m)
  assert.match(out, /^0001-01 — Anonymous \(1754-09\) — p\. 1 — 1 Dall\. 1 — Pa\.$/m)
  assert.match(out, /^0005-01 — State v\. Smith \(1754-10\) — p\. 5 — 1 U\.S\. 5 — Pa\.$/m)
  assert.match(out, /Call get_case with reporter="us", volume=1/)

  const page = await listCases({ reporter: "us", volume: 1, limit: 1, offset: 1 })
  assert.match(page, /\(showing 2–2\)/)
  assert.match(page, /State v\. Smith/)
  assert.doesNotMatch(page, /Anonymous/)

  const empty = await listCases({ reporter: "us", volume: 1, offset: 5 })
  assert.match(empty, /^No cases at offset 5/)
  await assert.rejects(() => listCases({ reporter: "us", volume: 0 }), /volume must be an integer between 1 and 9999/)
  await assert.rejects(() => listCases({ reporter: "us", volume: 3 }), /responded HTTP 404/)
})

test("get_case resolves by file name, first page or name and formats opinions", async () => {
  const byFile = await getCase({ reporter: "us", volume: 1, case: "0001-01" })
  assert.match(byFile, /^# Anonymous$/m)
  assert.match(byFile, /Decision date: 1754-09/)
  assert.match(byFile, /Reporter: U\.S\. 1, p\. 1–2/)
  assert.match(byFile, /Citations: 1 U\.S\. 1/)
  assert.match(byFile, /Court: Supreme Court of Pennsylvania \(Pa\.\)/)
  assert.match(byFile, /Jurisdiction: Pennsylvania/)
  assert.match(byFile, /Source: https:\/\/static\.case\.law\/us\/1\/cases\/0001-01\.json/)
  assert.match(byFile, /## Opinion 1 \(McKean, C\.J\., opinion\)\n\nAdjudged by the court, that the statute of frauds/)

  const byPage = await getCase({ reporter: "us", volume: 1, case: "5" })
  assert.match(byPage, /^# State v\. Smith$/m)
  assert.match(byPage, /## Opinion 1 \(Judge A, opinion\)\n\nFirst opinion text\./)
  assert.match(byPage, /## Opinion 2 \(Judge B, dissent\)\n\nSecond opinion text\./)

  const byName = await getCase({ reporter: "us", volume: 1, case: "anonymous" })
  assert.match(byName, /^# Anonymous$/m)

  await assert.rejects(() => getCase({ reporter: "us", volume: 1, case: "zzz" }), /not found in U\.S\. volume 1/)
  await assert.rejects(() => getCase({ reporter: "us", volume: 1, case: "  " }), /must not be empty/)
  await assert.rejects(() => getCase({ reporter: "nope", volume: 1, case: "1" }), /unknown reporter/)
})

test("caching and HTTP errors are clear", async () => {
  await listReporters({})
  await listReporters({})
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 503 })
  await assert.rejects(() => listReporters({}), /Case\.law responded HTTP 503/)
  resetCache()
  globalThis.fetch = async () => new Response("not json", { status: 200 })
  await assert.rejects(() => listReporters({}), /Case\.law returned invalid JSON/)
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
  for (const required of ["list_reporters", "list_volumes", "list_cases", "get_case"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

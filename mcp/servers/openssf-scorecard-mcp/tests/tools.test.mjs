import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { compareRepos, getCheck, getScorecard, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const EXPRESS = {
  date: "2026-12-21T21:19:15Z",
  repo: { name: "github.com/expressjs/express", commit: "43fca52d28a422c8be48fd489cbd4f2d6152bab6" },
  scorecard: { version: "v5.6.0", commit: "61e84743356275f6ffca23b1b2f2cb945e19eb96" },
  score: 8.9,
  checks: [
    {
      name: "Binary-Artifacts",
      score: 10,
      reason: "no binaries found in the repo",
      details: null,
      documentation: { url: "https://github.com/ossf/scorecard/blob/main/docs/checks.md#binary-artifacts", short: "Determines if the project has generated executable artifacts." },
    },
    {
      name: "Branch-Protection",
      score: 4,
      reason: "branch protection is not enabled",
      details: ["settings on branch main", "required review: false"],
      documentation: { url: "https://github.com/ossf/scorecard/blob/main/docs/checks.md#branch-protection", short: "Checks branch protection settings." },
    },
    {
      name: "Code-Review",
      score: 9,
      reason: "12 of 14 approved changesets reviewed",
      details: null,
      documentation: { url: "https://github.com/ossf/scorecard/blob/main/docs/checks.md#code-review", short: "Checks if reviews are required." },
    },
    {
      name: "Maintained",
      score: 10,
      reason: "30 commit(s) in the last 90 days",
      details: null,
    },
  ],
}

const REACT = {
  date: "2026-12-20T10:00:00Z",
  repo: { name: "github.com/facebook/react", commit: "abcdef1234567890" },
  scorecard: { version: "v5.6.0" },
  score: 7.2,
  checks: [
    { name: "Binary-Artifacts", score: 10, reason: "no binaries" },
    { name: "Branch-Protection", score: 6, reason: "some protection" },
    { name: "Maintained", score: 8, reason: "active" },
  ],
}

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u === "https://api.securityscorecards.dev/projects/github.com/expressjs/express") return json(EXPRESS)
    if (u === "https://api.securityscorecards.dev/projects/github.com/facebook/react") return json(REACT)
    if (u.endsWith("/github.com/nope/nope")) return new Response("", { status: 404 })
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("get_scorecard accepts owner/name or URLs and lists all checks", async () => {
  const out = await getScorecard({ repo: "expressjs/express" })
  assert.match(out, /^# OpenSSF Scorecard — github\.com\/expressjs\/express$/m)
  assert.match(out, /^Score: 8\.9 \/ 10$/m)
  assert.match(out, /^Date: 2026-12-21T21:19:15Z$/m)
  assert.match(out, /^Commit: 43fca52d28a4$/m)
  assert.match(out, /^Checks \(4\):$/m)
  assert.match(out, /^- Binary-Artifacts: 10\/10 — no binaries found in the repo$/m)
  assert.match(out, /^- Branch-Protection: 4\/10 — branch protection is not enabled$/m)
  const viaUrl = await getScorecard({ repo: "https://www.github.com/ExpressJS/Express.git" })
  assert.match(viaUrl, /^# OpenSSF Scorecard — github\.com\/expressjs\/express$/m)
  assert.equal(fetchCalls, 1)
  await assert.rejects(() => getScorecard({ repo: "nope/nope" }), /Scorecard responded HTTP 404: no scorecard result for github\.com\/nope\/nope/)
  await assert.rejects(() => getScorecard({ repo: "gitlab.com/a/b" }), /repo must look like/)
  await assert.rejects(() => getScorecard({ repo: "" }), /repo must not be empty/)
})

test("get_check matches names loosely and shows details and docs", async () => {
  const out = await getCheck({ repo: "expressjs/express", check: "branch protection" })
  assert.match(out, /^# Branch-Protection — github\.com\/expressjs\/express$/m)
  assert.match(out, /^Score: 4\/10$/m)
  assert.match(out, /^Reason: branch protection is not enabled$/m)
  assert.match(out, /^Details: settings on branch main; required review: false$/m)
  assert.match(out, /^What it checks: Checks branch protection settings\.$/m)
  assert.match(out, /^Documentation: https:\/\/github\.com\/ossf\/scorecard/m)
  assert.match(out, /^Overall score: 8\.9\/10 \(2026-12-21T21:19:15Z\)$/m)

  const review = await getCheck({ repo: "expressjs/express", check: "code-review" })
  assert.match(review, /^Score: 9\/10$/m)
  assert.match(review, /^Details: none$/m)

  await assert.rejects(() => getCheck({ repo: "expressjs/express", check: "Pinned-Dependencies" }), /unknown check "Pinned-Dependencies".*available checks: Binary-Artifacts/)
  await assert.rejects(() => getCheck({ repo: "expressjs/express", check: "" }), /check must not be empty/)
})

test("compare_repos sorts by score and lists weak checks", async () => {
  const out = await compareRepos({ repos: ["facebook/react", "expressjs/express"] })
  assert.match(out, /^OpenSSF Scorecard comparison — 2 repos$/m)
  const lines = out.split("\n").filter((l) => l.includes("/10 — graded"))
  assert.equal(lines.length, 2)
  assert.match(lines[0], /^github\.com\/expressjs\/express — 8\.9\/10 — graded 2026-12-21T21:19:15Z — checks below 5\/10: Branch-Protection 4\/10$/)
  assert.match(lines[1], /^github\.com\/facebook\/react — 7\.2\/10 — graded 2026-12-20T10:00:00Z$/)
  await assert.rejects(() => compareRepos({ repos: ["expressjs/express"] }), /repos must contain 2 to 5/)
  await assert.rejects(() => compareRepos({ repos: ["a/b", "c/d", "e/f", "g/h", "i/j", "k/l"] }), /repos must contain 2 to 5/)
})

test("caching and HTTP errors are clear", async () => {
  await getScorecard({ repo: "expressjs/express" })
  await getScorecard({ repo: "expressjs/express" })
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("oops", { status: 500 })
  await assert.rejects(() => getScorecard({ repo: "expressjs/express" }), /Scorecard responded HTTP 500/)
  resetCache()
  globalThis.fetch = async () => new Response(JSON.stringify({ nope: true }), { status: 200 })
  await assert.rejects(() => getScorecard({ repo: "expressjs/express" }), /Scorecard returned invalid scorecard data/)
  resetCache()
  globalThis.fetch = async () => {
    throw new Error("offline")
  }
  await assert.rejects(() => getScorecard({ repo: "expressjs/express" }), /Scorecard request failed: offline/)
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
  for (const required of ["get_scorecard", "get_check", "compare_repos"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

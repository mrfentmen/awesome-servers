import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { annual, latest, listGases, monthly, parseAnnual, parseMonthly, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const BASE = "https://gml.noaa.gov/webdata/ccgg/trends/"

const FILES = {
  "co2/co2_mm_mlo.txt": `# comment line
#            decimal       monthly    de-season  #days  st.dev  unc. of
#             date         average     alized          of days  mon mean
 2024   11   2024.8750      422.10      424.20     28    0.50    0.18
 2024   12   2024.9583      424.61      424.50     30    0.60    0.19
 2025   11   2025.8750      425.50      427.40     25    0.55    0.20
 2026   10   2026.7917      426.69      429.93     26    0.33    0.12
 2026   11   2026.8750      429.18      431.13     25    0.55    0.21
`,
  "co2/co2_annmean_mlo.txt": `# year     mean      unc
 2024   424.61     0.12
 2025   427.35     0.12
`,
  "ch4/ch4_mm_gl.txt": `# year   month       decimal       average   average_unc         trend     trend_unc
 2026       7      2026.542       1930.19         -9.99       1940.89         -9.99
 2026       8      2026.625       1933.73         -9.99       1941.66         -9.99
`,
  "ch4/ch4_annmean_gl.txt": `# year     mean      unc
 2024  1929.47     0.59
 2025  1935.92     0.48
`,
  "n2o/n2o_mm_gl.txt": `# year   month       decimal       average   average_unc         trend     trend_unc
 2026       7      2026.542        339.92         -9.99        340.09         -9.99
`,
  "n2o/n2o_annmean_gl.txt": `# year     mean      unc
 2025   337.10     0.10
`,
  "sf6/sf6_mm_gl.txt": `# year   month       decimal       average   average_unc         trend     trend_unc
 2026       7      2026.542         12.75         -9.99         12.76         -9.99
`,
  "sf6/sf6_annmean_gl.txt": `# year     mean      unc
 2025    12.24     0.01
`,
}

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const rel = u.replace(BASE, "")
    if (FILES[rel]) return new Response(FILES[rel], { status: 200, headers: { "content-type": "text/plain" } })
    return new Response("not found", { status: 404 })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("parsers read monthly and annual files and skip missing values", () => {
  const co2 = parseMonthly(FILES["co2/co2_mm_mlo.txt"], "co2")
  assert.equal(co2.length, 5)
  assert.deepEqual(co2[co2.length - 1], {
    year: 2026,
    month: 11,
    decimal: 2026.875,
    value: 429.18,
    uncertainty: 0.21,
    trend: null,
    seasonal: 431.13,
  })
  const ch4 = parseMonthly(FILES["ch4/ch4_mm_gl.txt"], "global")
  assert.equal(ch4[1].uncertainty, null)
  assert.equal(ch4[1].trend, 1941.66)
  const ann = parseAnnual(FILES["co2/co2_annmean_mlo.txt"])
  assert.equal(ann.length, 2)
  assert.equal(ann[1].value, 427.35)
  assert.equal(ann[1].uncertainty, 0.12)
  assert.throws(() => parseMonthly("# only comments\n", "co2"), /no data rows/)
  assert.throws(() => parseAnnual("# none\n", "co2"), /no data rows/)
})

test("list_gases and latest format values with changes", async () => {
  const list = await listGases()
  assert.match(list, /^co2 — Carbon dioxide \(CO2\) — Mauna Loa, Hawaii \(ppm\) — latest monthly 2026-11 429\.18 ppm — latest annual 2025 427\.35 ppm$/m)
  assert.match(list, /^ch4 — Methane \(CH4\) — Global marine surface \(ppb\) — latest monthly 2026-08 1933\.73 ppb — latest annual 2025 1935\.92 ppb$/m)

  const out = await latest({ gas: "CO2" })
  assert.match(out, /^CO2 — Carbon dioxide \(CO2\) — Mauna Loa, Hawaii \(ppm\)$/m)
  assert.match(out, /^Latest monthly: 2026-11 — 429\.18 ppm ± 0\.21 \(seasonally adjusted 431\.13 ppm\)$/m)
  assert.match(out, /^Change vs previous month \(2026-10\): \+2\.49 ppm$/m)
  assert.match(out, /^Change vs same month last year \(2025-11\): \+3\.68 ppm$/m)
  assert.match(out, /^Latest annual mean: 2025 — 427\.35 ppm ± 0\.12$/m)

  const methane = await latest({ gas: "ch4" })
  assert.match(methane, /^Latest monthly: 2026-08 — 1933\.73 ppb \(trend 1941\.66 ppb\)$/m)
  assert.match(methane, /^Change vs previous month \(2026-07\): \+3\.54 ppb$/m)
  assert.match(methane, /^Change vs same month last year: n\/a \(no 2025-08 value\)$/m)
  await assert.rejects(() => latest({ gas: "o2" }), /gas must be one of: co2, ch4, n2o, sf6/)
  await assert.rejects(() => latest({ gas: "" }), /must not be empty/)
})

test("monthly and annual slice recent data and validate limits", async () => {
  const m = await monthly({ gas: "co2", months: 2 })
  assert.match(m, /Showing last 2 of 5 months\./)
  assert.match(m, /^- 2026-10 — 426\.69 ppm ± 0\.12 — seasonally adjusted 429\.93$/m)
  assert.match(m, /^- 2026-11 — 429\.18 ppm ± 0\.21 — seasonally adjusted 431\.13$/m)
  assert.doesNotMatch(m, /2024-12/)
  await assert.rejects(() => monthly({ gas: "co2", months: 0 }), /months must be an integer between 1 and 240/)

  const a = await annual({ gas: "ch4", years: 1 })
  assert.match(a, /Showing last 1 of 2 years\./)
  assert.match(a, /^- 2025 — 1935\.92 ppb ± 0\.48$/m)
  assert.doesNotMatch(a, /2024/)
  await assert.rejects(() => annual({ gas: "ch4", years: 101 }), /years must be an integer between 1 and 100/)
})

test("caching and HTTP errors are clear", async () => {
  await latest({ gas: "co2" })
  const calls = fetchCalls
  await latest({ gas: "co2" })
  assert.equal(fetchCalls, calls)
  resetCache()
  const orig = globalThis.fetch
  globalThis.fetch = async () => new Response("nope", { status: 500 })
  await assert.rejects(() => latest({ gas: "co2" }), /NOAA GML responded HTTP 500/)
  resetCache()
  globalThis.fetch = async () => {
    throw new Error("network down")
  }
  await assert.rejects(() => latest({ gas: "co2" }), /NOAA GML request failed: network down/)
  globalThis.fetch = orig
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
  for (const required of ["list_gases", "latest", "monthly", "annual"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

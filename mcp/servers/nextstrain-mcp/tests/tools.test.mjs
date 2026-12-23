import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { attrVal, collectTips, decimalYearToDate, getDataset, listDatasets, listTips, normalizePrefix, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const AVAILABLE = {
  datasets: [
    { request: "seasonal-flu/h3n2/ha/2y", snapshots: true, secondTreeOptions: [], buildUrl: null },
    { request: "ncov/open/global/2y", snapshots: false, secondTreeOptions: [], buildUrl: "https://github.com/nextstrain/nextclade" },
    { request: "avian-flu/h5n1-cattle-outbreak/genome", snapshots: true, secondTreeOptions: [], buildUrl: null },
  ],
  narratives: [{ request: "narratives/flu" }],
}

const DATASET = {
  version: "v2",
  meta: {
    title: "Real-time tracking of influenza A/H3N2 evolution",
    updated: "2026-12-20",
    build_url: "https://github.com/nextstrain/seasonal-flu",
    description: "We thank GISAID.\n\n   Data from the GISRS Network. ",
    maintainers: [{ name: "Jover Lee", url: "https://bedford.io/team/jover-lee/" }, { name: "John Huddleston" }],
    data_provenance: [{ name: "GISAID" }],
    colorings: [
      { key: "country", title: "Country" },
      { key: "num_date", title: "Date" },
      { key: "clade", title: "Clade" },
    ],
  },
  tree: {
    name: "root",
    node_attrs: {},
    children: [
      {
        name: "internal",
        node_attrs: {},
        children: [
          { name: "A/1/2024", node_attrs: { country: { value: "USA" }, num_date: { value: 2024.5 }, clade: { value: "3C.2a" } } },
          { name: "A/2/2025", node_attrs: { country: { value: "Kenya" }, num_date: { value: 2025.25 }, clade: { value: "3C.2a1b" } } },
        ],
      },
      { name: "A/3/2026", node_attrs: { country: "Japan", num_date: { value: 2026.0 }, clade: "3C.2a1b" } },
      { name: "A/4/2026", node_attrs: { country: { value: "USA" }, num_date: { value: 2026.645 } } },
    ],
  },
}

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = new URL(String(rawUrl))
    if (u.pathname === "/charon/getAvailable") {
      return new Response(JSON.stringify(AVAILABLE), { status: 200, headers: { "content-type": "application/json" } })
    }
    if (u.pathname === "/charon/getDataset" && u.searchParams.get("prefix") === "seasonal-flu/h3n2/ha/2y") {
      return new Response(JSON.stringify(DATASET), { status: 200, headers: { "content-type": "application/json" } })
    }
    if (u.pathname === "/charon/getDataset" && u.searchParams.get("prefix") === "ncov/open/global/2y") {
      return new Response(JSON.stringify({ meta: { title: "Genomic epidemiology of SARS-CoV-2" }, tree: { name: "root" } }), { status: 200 })
    }
    return new Response('{"error":"Not Found"}', { status: 404 })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("helpers: prefix normalization, attr values, tips and dates", () => {
  assert.equal(normalizePrefix(" nextstrain/seasonal-flu/h3n2/ha/2y/ "), "seasonal-flu/h3n2/ha/2y")
  assert.equal(normalizePrefix("/ncov/open/global/2y"), "ncov/open/global/2y")
  assert.throws(() => normalizePrefix("  "), /prefix must not be empty/)
  assert.throws(() => normalizePrefix("bad prefix!"), /may only contain/)
  assert.equal(attrVal({ value: "USA" }), "USA")
  assert.equal(attrVal("Japan"), "Japan")
  assert.equal(attrVal({ confidence: [1, 2] }), null)
  assert.equal(attrVal(undefined), null)
  const tips = collectTips(DATASET.tree)
  assert.equal(tips.length, 4)
  assert.equal(decimalYearToDate(2024.5), "2024-07-02")
  assert.equal(decimalYearToDate(2025.25), "2025-04-02")
  assert.equal(decimalYearToDate(2026.645), "2026-08-24")
})

test("list_datasets lists, filters and limits", async () => {
  const all = await listDatasets()
  assert.match(all, /^Nextstrain datasets — 3 total$/m)
  assert.match(all, /^- seasonal-flu\/h3n2\/ha\/2y$/m)
  assert.match(all, /^- ncov\/open\/global\/2y$/m)

  const flu = await listDatasets({ query: "FLU" })
  assert.match(flu, /^Nextstrain datasets matching "flu" — 2 of 3 total$/m)
  assert.match(flu, /^- avian-flu\/h5n1-cattle-outbreak\/genome$/m)
  assert.doesNotMatch(flu, /ncov/)

  const one = await listDatasets({ query: "flu", limit: 1 })
  assert.match(one, /2 of 3 total, showing first 1/)
  assert.doesNotMatch(one, /avian-flu/)

  assert.match(await listDatasets({ query: "zzz" }), /No datasets match "zzz"/)
  await assert.rejects(() => listDatasets({ limit: 0 }), /limit must be an integer between 1 and 200/)
})

test("get_dataset formats metadata, tip stats and colorings", async () => {
  const out = await getDataset({ prefix: "nextstrain/seasonal-flu/h3n2/ha/2y" })
  assert.match(out, /^# Real-time tracking of influenza A\/H3N2 evolution — seasonal-flu\/h3n2\/ha\/2y$/m)
  assert.match(out, /^Updated: 2026-12-20$/m)
  assert.match(out, /^Build URL: https:\/\/github\.com\/nextstrain\/seasonal-flu$/m)
  assert.match(out, /^Maintainers: Jover Lee, John Huddleston$/m)
  assert.match(out, /^Data provenance: GISAID$/m)
  assert.match(out, /^Description: We thank GISAID\. Data from the GISRS Network\.$/m)
  assert.match(out, /^Tips: 4$/m)
  assert.match(out, /^Date range: 2024-07-02 to 2026-08-24$/m)
  assert.match(out, /^Colorings \(3\): country \(Country\), num_date \(Date\), clade \(Clade\)$/m)

  const ncov = await getDataset({ prefix: "ncov/open/global/2y" })
  assert.match(ncov, /^# Genomic epidemiology of SARS-CoV-2 — ncov\/open\/global\/2y$/m)
  assert.match(ncov, /^Tips: 1$/m)
  assert.match(ncov, /^Date range: n\/a \(no num_date attributes\)$/m)
  assert.match(ncov, /^Colorings: none listed$/m)

  await assert.rejects(() => getDataset({ prefix: "does/not/exist" }), /Unknown dataset prefix "does\/not\/exist"/)
})

test("list_tips sorts by date and filters by coloring value and years", async () => {
  const all = await listTips({ prefix: "seasonal-flu/h3n2/ha/2y" })
  assert.match(all, /^Tips for seasonal-flu\/h3n2\/ha\/2y — 4 matched of 4 total, showing 1-4$/m)
  const names = all.split("\n").filter((l) => l.startsWith("- ")).map((l) => l.slice(2).split(" — ")[0])
  assert.deepEqual(names, ["A/1/2024", "A/2/2025", "A/3/2026", "A/4/2026"])
  assert.match(all, /^- A\/1\/2024 — 2024-07-02$/m)
  assert.match(all, /^- A\/4\/2026 — 2026-08-24$/m)

  const usa = await listTips({ prefix: "seasonal-flu/h3n2/ha/2y", color_by: "country", value: "usa" })
  assert.match(usa, /^Tips for seasonal-flu\/h3n2\/ha\/2y — 2 matched of 4 total \(country=usa\), showing 1-2$/m)
  assert.match(usa, /^- A\/1\/2024 — 2024-07-02 — country: USA$/m)
  assert.match(usa, /^- A\/4\/2026 — 2026-08-24 — country: USA$/m)

  const clade = await listTips({ prefix: "seasonal-flu/h3n2/ha/2y", color_by: "clade" })
  assert.match(clade, /^- A\/3\/2026 — 2026-01-01 — clade: 3C\.2a1b$/m)
  assert.match(clade, /^- A\/4\/2026 — 2026-08-24 — clade: \(missing\)$/m)

  const years = await listTips({ prefix: "seasonal-flu/h3n2/ha/2y", year_from: 2025, year_to: 2027 })
  assert.match(years, /3 matched of 4 total \(year_from=2025, year_to=2027\), showing 1-3/)
  assert.doesNotMatch(years, /A\/1\/2024/)
  assert.match(years, /A\/2\/2025/)
  assert.match(years, /A\/3\/2026/)
  assert.match(years, /A\/4\/2026/)

  const openEnded = await listTips({ prefix: "seasonal-flu/h3n2/ha/2y", year_to: 2025.5 })
  assert.match(openEnded, /2 matched of 4 total \(year_to=2025\.5\), showing 1-2/)

  const paged = await listTips({ prefix: "seasonal-flu/h3n2/ha/2y", limit: 2, offset: 1 })
  assert.match(paged, /4 matched of 4 total, showing 2-3/)
  const pagedNames = paged.split("\n").filter((l) => l.startsWith("- ")).map((l) => l.slice(2).split(" — ")[0])
  assert.deepEqual(pagedNames, ["A/2/2025", "A/3/2026"])

  assert.match(await listTips({ prefix: "seasonal-flu/h3n2/ha/2y", color_by: "country", value: "Mars" }), /No tips matched the filters \(country=Mars\)/)
  assert.match(await listTips({ prefix: "seasonal-flu/h3n2/ha/2y", offset: 9 }), /No tips at offset 9 — only 4 matched/)

  await assert.rejects(() => listTips({ prefix: "seasonal-flu/h3n2/ha/2y", color_by: "nope" }), /Unknown color_by "nope"\. Available colorings: country, num_date, clade/)
  await assert.rejects(() => listTips({ prefix: "seasonal-flu/h3n2/ha/2y", value: "USA" }), /color_by is required when value is set/)
  await assert.rejects(() => listTips({ prefix: "seasonal-flu/h3n2/ha/2y", year_from: 2026, year_to: 2020 }), /year_from must not be greater than year_to/)
  await assert.rejects(() => listTips({ prefix: "seasonal-flu/h3n2/ha/2y", year_from: 1000 }), /year_from must be a year between 1800 and 2200/)
  await assert.rejects(() => listTips({ prefix: "seasonal-flu/h3n2/ha/2y", offset: -1 }), /offset must be an integer of 0 or more/)
  await assert.rejects(() => listTips({ prefix: "x/y" }), /Unknown dataset prefix/)
})

test("caching, HTTP errors and network errors are handled", async () => {
  await getDataset({ prefix: "seasonal-flu/h3n2/ha/2y" })
  assert.equal(fetchCalls, 2)
  await getDataset({ prefix: "seasonal-flu/h3n2/ha/2y" })
  await listTips({ prefix: "seasonal-flu/h3n2/ha/2y" })
  assert.equal(fetchCalls, 2)
  await getDataset({ prefix: "ncov/open/global/2y" })
  assert.equal(fetchCalls, 3)
  resetCache()
  globalThis.fetch = async () => new Response("down", { status: 500 })
  await assert.rejects(() => listDatasets(), /Nextstrain responded HTTP 500/)
  resetCache()
  globalThis.fetch = async () => new Response("not json", { status: 200 })
  await assert.rejects(() => listDatasets(), /Nextstrain returned invalid JSON/)
  resetCache()
  globalThis.fetch = async () => {
    throw new Error("network down")
  }
  await assert.rejects(() => listDatasets(), /Nextstrain request failed: network down/)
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
  for (const required of ["list_datasets", "get_dataset", "list_tips"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

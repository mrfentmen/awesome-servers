import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  datastoreQuery,
  getDataset,
  getOrganization,
  listOrganizations,
  portalStatus,
  searchDatasets,
  searchResources,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const PACKAGE_SEARCH = {
  success: true,
  result: {
    count: 2,
    results: [
      {
        name: "air-quality",
        title: "Air Quality Monitoring",
        organization: { name: "epa", title: "Environmental Protection Agency" },
        metadata_modified: "2026-01-02T10:00:00",
        num_resources: 2,
        resources: [{ format: "CSV" }, { format: "JSON" }],
        tags: [{ name: "air" }, { name: "environment" }],
      },
      {
        name: "housing-starts",
        title: "Housing Starts",
        organization: { name: "dhlgh", title: "Department of Housing" },
        metadata_modified: "2025-11-20T09:00:00",
        num_resources: 1,
        resources: [{ format: "CSV" }],
        tags: [{ name: "housing" }],
      },
    ],
  },
}

const PACKAGE_SHOW = {
  success: true,
  result: {
    id: "a50eb3aa-b26e-4d61-947c-eaf7f559853a",
    name: "air-quality",
    title: "Air Quality Monitoring",
    organization: { name: "epa", title: "Environmental Protection Agency" },
    license_title: "Creative Commons Attribution 4.0",
    frequency: "daily",
    metadata_modified: "2026-01-02T10:00:00",
    metadata_created: "2020-05-01T00:00:00",
    tags: [{ name: "air" }],
    url: "https://epa.ie/air",
    notes: "<p>Hourly air quality readings from EPA stations.</p>",
    resources: [
      {
        id: "ed9f6310-777d-407a-a876-4819c6edd47a",
        name: "Air quality data",
        format: "CSV",
        datastore_active: true,
        size: 12345,
        url: "https://epa.ie/air.csv",
      },
    ],
  },
}

const ORG_LIST = {
  success: true,
  result: [
    { name: "3d", title: "", description: "3d", package_count: 0 },
    { name: "epa", title: "Environmental Protection Agency", description: "Protect the environment", package_count: 120 },
    { name: "dhlgh", title: "Department of Housing", description: "Housing", package_count: 45 },
  ],
}

const ORG_SHOW = {
  success: true,
  result: {
    id: "f42d0e39-6bd6-4763-bd6c-29611335ef47",
    name: "epa",
    title: "Environmental Protection Agency",
    package_count: 120,
    created: "2018-03-05T11:28:53",
    email: "data@epa.ie",
    description: "<p>To protect the environment.</p>",
  },
}

const RESOURCE_SEARCH = {
  success: true,
  result: {
    count: 1,
    results: [
      {
        id: "ed9f6310-777d-407a-a876-4819c6edd47a",
        name: "Air quality data",
        format: "CSV",
        datastore_active: true,
        url: "https://epa.ie/air.csv",
      },
    ],
  },
}

const DATASTORE_SEARCH = {
  success: true,
  result: {
    total: 2,
    fields: [{ id: "_id" }, { id: "COUNTY" }, { id: "VALUE" }],
    records: [
      { _id: 1, COUNTY: "CARLOW", VALUE: 1222.5 },
      { _id: 2, COUNTY: "DUBLIN", VALUE: 837 },
    ],
  },
}

const STATUS_SHOW = {
  success: true,
  result: {
    site_title: "data.gov.ie",
    site_description: "Ireland's Open Data Portal",
    site_url: "https://data.gov.ie",
    locale_default: "en_GB",
    extensions: ["activity", "datastore", "stats"],
  },
}

function stubFetch() {
  globalThis.fetch = async (url) => {
    const u = new URL(String(url))
    globalThis.lastUrl = String(url)
    const action = u.pathname.split("/").pop()
    const json = (v) => new Response(JSON.stringify(v), { status: 200 })
    if (action === "package_search") return json(PACKAGE_SEARCH)
    if (action === "package_show") return json(PACKAGE_SHOW)
    if (action === "organization_list") return json(ORG_LIST)
    if (action === "organization_show") return json(ORG_SHOW)
    if (action === "resource_search") return json(RESOURCE_SEARCH)
    if (action === "datastore_search") return json(DATASTORE_SEARCH)
    if (action === "status_show") return json(STATUS_SHOW)
    return new Response("not found", { status: 404 })
  }
}

test("search_datasets formats rows, builds filters and validates input", async () => {
  stubFetch()
  const out = await searchDatasets()
  assert.match(out, /^data\.gov\.ie — 2 datasets match \(showing 1–2\)$/m)
  assert.match(out, /^- air-quality — Air Quality Monitoring \[Environmental Protection Agency\] \(modified 2026-01-02; resources 2; formats CSV, JSON; tags air, environment\)$/m)
  assert.match(out, /^- housing-starts — Housing Starts \[Department of Housing\] \(modified 2025-11-20; resources 1; formats CSV; tags housing\)$/m)

  await searchDatasets("air", 5, 0, "epa", "CSV", "metadata_modified desc")
  assert.match(globalThis.lastUrl, /[?&]q=air(&|$)/)
  assert.match(globalThis.lastUrl, /fq=organization%3Aepa/)
  assert.match(globalThis.lastUrl, /fq=res_format%3ACSV/)
  assert.match(globalThis.lastUrl, /sort=metadata_modified\+desc|sort=metadata_modified%20desc/)
  await assert.rejects(() => searchDatasets(undefined, 500), /rows must be an integer from 1 to 50/)
  await assert.rejects(() => searchDatasets(undefined, 10, -1), /start must be an integer from 0 to 100000/)
  await assert.rejects(() => searchDatasets(undefined, 10, 0, undefined, undefined, "bogus"), /sort must look like/)
})

test("get_dataset prints details, notes and resources", async () => {
  stubFetch()
  const out = await getDataset("air-quality")
  assert.match(out, /^data\.gov\.ie — dataset Air Quality Monitoring \(air-quality\)$/m)
  assert.match(out, /^- id: a50eb3aa-b26e-4d61-947c-eaf7f559853a$/m)
  assert.match(out, /^- organization: Environmental Protection Agency \(epa\)$/m)
  assert.match(out, /^- license: Creative Commons Attribution 4.0$/m)
  assert.match(out, /^- frequency: daily$/m)
  assert.match(out, /^- dates: modified 2026-01-02, created 2020-05-01$/m)
  assert.match(out, /^- notes: Hourly air quality readings from EPA stations\.$/m)
  assert.match(out, /^- resources \(1\):$/m)
  assert.match(out, /^  - Air quality data \[CSV\] \(datastore: yes; size 12345\): https:\/\/epa\.ie\/air\.csv \(resource ed9f6310-777d-407a-a876-4819c6edd47a\)$/m)
  await assert.rejects(() => getDataset("bad id!"), /id must be a dataset or organization name\/id/)
})

test("organization tools sort by dataset count and show details", async () => {
  stubFetch()
  const list = await listOrganizations()
  assert.match(list, /^data\.gov\.ie — 3 organizations, sorted by dataset count \(showing 3\)$/m)
  const lines = list.split("\n")
  assert.equal(lines[1], "- epa — Environmental Protection Agency (datasets: 120)")
  assert.equal(lines[2], "- dhlgh — Department of Housing (datasets: 45)")
  assert.equal(lines[3], "- 3d (datasets: 0)")
  const one = await listOrganizations("hous")
  assert.match(one, /^data\.gov\.ie — 1 organization matching "hous", sorted by dataset count \(showing 1\)$/m)
  assert.ok(!one.includes("Environmental Protection Agency"))
  await assert.rejects(() => listOrganizations("zzz"), /No data\.gov\.ie organization matches "zzz"/)

  const org = await getOrganization("epa")
  assert.match(org, /^data\.gov\.ie — organization Environmental Protection Agency \(epa\)$/m)
  assert.match(org, /^- datasets: 120$/m)
  assert.match(org, /^- created: 2018-03-05$/m)
  assert.match(org, /^- email: data@epa\.ie$/m)
  assert.match(org, /^- description: To protect the environment\.$/m)
})

test("resource search, datastore query and portal status", async () => {
  stubFetch()
  const res = await searchResources("air")
  assert.match(res, /^data\.gov\.ie — 1 resource match "air" \(showing 1\)$/m)
  assert.match(res, /^- Air quality data \[CSV\] \(datastore: yes\) — https:\/\/epa\.ie\/air\.csv \(resource ed9f6310-777d-407a-a876-4819c6edd47a\)$/m)
  assert.match(globalThis.lastUrl, /query=name%3Aair/)

  const rows = await datastoreQuery("ed9f6310-777d-407a-a876-4819c6edd47a", 2, 0, "carlow", "COUNTY,VALUE", "COUNTY asc")
  assert.match(rows, /^data\.gov\.ie — datastore rows for resource ed9f6310-777d-407a-a876-4819c6edd47a \(total 2, showing 1–2\)$/m)
  assert.match(rows, /^fields: _id, COUNTY, VALUE$/m)
  assert.match(rows, /^- _id=1, COUNTY=CARLOW, VALUE=1222\.5$/m)
  assert.match(rows, /^- _id=2, COUNTY=DUBLIN, VALUE=837$/m)
  assert.match(globalThis.lastUrl, /q=carlow/)
  assert.match(globalThis.lastUrl, /fields=COUNTY%2CVALUE|fields=COUNTY,VALUE/)
  await assert.rejects(() => datastoreQuery("not-a-uuid"), /resource_id must be a CKAN resource UUID/)
  await assert.rejects(() => datastoreQuery("ed9f6310-777d-407a-a876-4819c6edd47a", 200), /limit must be an integer from 1 to 100/)

  const status = await portalStatus()
  assert.match(status, /^data\.gov\.ie — portal status$/m)
  assert.match(status, /^- title: data\.gov\.ie$/m)
  assert.match(status, /^- description: Ireland's Open Data Portal$/m)
  assert.match(status, /^- site URL: https:\/\/data\.gov\.ie$/m)
  assert.match(status, /^- datasets: 2$/m)
  assert.match(status, /^- extensions \(3\): activity, datastore, stats$/m)
})

test("HTTP and CKAN errors are clear", async () => {
  globalThis.fetch = async () => new Response("down", { status: 503 })
  await assert.rejects(() => searchDatasets(), /data\.gov\.ie responded HTTP 503/)
  globalThis.fetch = async () => new Response(JSON.stringify({ success: false, error: { message: "Not found" } }), { status: 200 })
  await assert.rejects(() => getDataset("missing"), /data\.gov\.ie error: Not found/)
  globalThis.fetch = async () => new Response("nope", { status: 404 })
  await assert.rejects(() => getDataset("missing"), /found no record with that id \(HTTP 404\)/)
  globalThis.fetch = async () => new Response("<html>", { status: 200 })
  await assert.rejects(() => portalStatus(), /data\.gov\.ie returned invalid JSON/)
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

test("server boots and registers its 7 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 7)
  const names = new Set(tools.map((t) => t.name))
  for (const required of [
    "search_datasets",
    "get_dataset",
    "list_organizations",
    "get_organization",
    "search_resources",
    "datastore_query",
    "portal_status",
  ]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

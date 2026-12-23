import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { apiVersion, listOrganisms, searchInteractions } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const INTERACTIONS = {
  "439969": {
    BIOGRID_INTERACTION_ID: 439969,
    BIOGRID_ID_A: 33287,
    BIOGRID_ID_B: 31905,
    ENTREZ_GENE_A: "852931",
    ENTREZ_GENE_B: "851396",
    EXPERIMENTAL_SYSTEM: "Affinity Capture-MS",
    EXPERIMENTAL_SYSTEM_TYPE: "physical",
    OFFICIAL_SYMBOL_A: "KSS1",
    OFFICIAL_SYMBOL_B: "STE7",
    ORGANISM_A: 559292,
    ORGANISM_B: 559292,
    PUBMED_AUTHOR: "Breitkreutz A (2010)",
    PUBMED_ID: 20489023,
    QUALIFICATIONS: "-",
    QUANTITATION: "1.0",
    SOURCEDB: "BIOGRID",
    THROUGHPUT: "High Throughput",
  },
  "102009": {
    BIOGRID_INTERACTION_ID: 102009,
    OFFICIAL_SYMBOL_A: "GDI1",
    OFFICIAL_SYMBOL_B: "STE11",
    EXPERIMENTAL_SYSTEM: "Affinity Capture-MS",
    EXPERIMENTAL_SYSTEM_TYPE: "physical",
    ORGANISM_A: 559292,
    ORGANISM_B: 9606,
    PUBMED_ID: 11805837,
    QUALIFICATIONS: "Figure 4",
    THROUGHPUT: "High Throughput",
  },
}

const ORGANISMS = {
  "9606": "Homo sapiens",
  "559292": "Saccharomyces cerevisiae",
  "10090": "Mus musculus",
}

function withEnv(name, value, fn) {
  const old = process.env[name]
  if (value === undefined) delete process.env[name]
  else process.env[name] = value
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      if (old === undefined) delete process.env[name]
      else process.env[name] = old
    })
}

test("missing BIOGRID_API_KEY stops before any network call", async () => {
  let calls = 0
  globalThis.fetch = async () => {
    calls += 1
    return new Response("{}", { status: 200 })
  }
  await withEnv("BIOGRID_API_KEY", undefined, async () => {
    await assert.rejects(
      () => searchInteractions({ gene: "TP53" }),
      /BIOGRID_API_KEY is not set\. Register a free BioGRID access key at https:\/\/webservice\.thebiogrid\.org\//
    )
    await assert.rejects(() => listOrganisms(), /BIOGRID_API_KEY is not set/)
    await assert.rejects(() => apiVersion(), /BIOGRID_API_KEY is not set/)
  })
  assert.equal(calls, 0)
})

test("search_interactions sends documented params and formats interactions", async () => {
  let seen = null
  globalThis.fetch = async (url, init) => {
    seen = { url: String(url), headers: init?.headers }
    return new Response(JSON.stringify(INTERACTIONS), { status: 200 })
  }
  await withEnv("BIOGRID_API_KEY", "test-key", async () => {
    const out = await searchInteractions({ gene: "KSS1", organism: "559292", limit: 2 })
    assert.match(out, /^BioGRID — 2 interaction\(s\) for KSS1 \(taxId 559292\)$/m)
    assert.match(out, /^- 439969: KSS1 – STE7 \[physical — Affinity Capture-MS\]; taxId 559292; PMID 20489023; High Throughput$/m)
    assert.match(out, /^- 102009: GDI1 – STE11 \[physical — Affinity Capture-MS\]; taxId 559292\/9606; PMID 11805837; High Throughput; Figure 4$/m)

    const limited = await searchInteractions({ gene: "KSS1", limit: 1 })
    assert.match(limited, /^BioGRID — 1 of 2 interaction\(s\) for KSS1 \(taxId 9606\)$/m)
  })
  const u = new URL(seen.url)
  assert.equal(u.origin + u.pathname, "https://webservice.thebiogrid.org/interactions/")
  assert.equal(u.searchParams.get("accesskey"), "test-key")
  assert.equal(u.searchParams.get("format"), "json")
  assert.equal(u.searchParams.get("geneList"), "KSS1")
  assert.equal(u.searchParams.get("searchNames"), "true")
  assert.equal(u.searchParams.get("includeInteractors"), "true")
  assert.equal(u.searchParams.get("taxId"), "9606")
  assert.equal(u.searchParams.get("max"), "1")
  assert.equal(u.searchParams.get("start"), "0")
})

test("search_interactions accepts All organisms and empty results", async () => {
  let seen = null
  globalThis.fetch = async (url) => {
    seen = String(url)
    return new Response("{}", { status: 200 })
  }
  await withEnv("BIOGRID_API_KEY", "k", async () => {
    const out = await searchInteractions({ gene: "TP53", organism: "All", limit: 5 })
    assert.match(out, /^BioGRID — 0 interaction\(s\) for TP53 \(all organisms\): no interactions found\.$/m)
  })
  assert.equal(new URL(seen).searchParams.has("taxId"), false)
})

test("search_interactions validates gene, organism and limit", async () => {
  await withEnv("BIOGRID_API_KEY", "k", async () => {
    await assert.rejects(() => searchInteractions({ gene: "TP53;drop" }), /gene must be one gene symbol/)
    await assert.rejects(() => searchInteractions({ gene: "TP53", organism: "human" }), /organism must be "All" or one or more pipe-separated NCBI taxonomy IDs/)
    await assert.rejects(() => searchInteractions({ gene: "TP53", limit: 0 }), /limit must be an integer from 1 to 200/)
  })
})

test("list_organisms filters and sorts by taxonomy id", async () => {
  let seen = null
  globalThis.fetch = async (url) => {
    seen = String(url)
    return new Response(JSON.stringify(ORGANISMS), { status: 200 })
  }
  await withEnv("BIOGRID_API_KEY", "k", async () => {
    const all = await listOrganisms()
    assert.equal(all, "BioGRID — supported organisms (showing 3 of 3)\n- 9606: Homo sapiens\n- 10090: Mus musculus\n- 559292: Saccharomyces cerevisiae")
    const hit = await listOrganisms("sacc", 10)
    assert.match(hit, /^BioGRID — supported organisms \(showing 1 of 1 matching "sacc"\)$/m)
    assert.match(hit, /^- 559292: Saccharomyces cerevisiae$/m)
    await assert.rejects(() => listOrganisms("dragon"), /No BioGRID organisms match "dragon"/)
  })
  const u = new URL(seen)
  assert.equal(u.pathname, "/organisms/")
  assert.equal(u.searchParams.get("accesskey"), "k")
})

test("api_version formats the version object", async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({ version: "4.4.227" }), { status: 200 })
  await withEnv("BIOGRID_API_KEY", "k", async () => {
    assert.equal(await apiVersion(), "BioGRID REST — version: 4.4.227")
  })
})

test("HTTP and STATUS errors surface clear messages", async () => {
  await withEnv("BIOGRID_API_KEY", "bad", async () => {
    globalThis.fetch = async () => new Response("Your Access Key is Not Validly Formatted...", { status: 401 })
    await assert.rejects(() => searchInteractions({ gene: "TP53" }), /BioGRID responded HTTP 401: Your Access Key is Not Validly Formatted/)

    globalThis.fetch = async () => new Response(JSON.stringify({ STATUS: "ERROR", MESSAGE: "Invalid access key" }), { status: 200 })
    await assert.rejects(() => searchInteractions({ gene: "TP53" }), /BioGRID error: Invalid access key/)
  })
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
  for (const required of ["search_interactions", "list_organisms", "api_version"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

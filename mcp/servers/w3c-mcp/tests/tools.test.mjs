import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getSpec, listSpecs, resetCache, searchSpec } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const item = ({ url, title, status, highlighted = false, date, tags, deliverers }) => `<div class="tr-list__item"> <div class="tr-list__item__header"> <h3 data-anchor="no"> <a href="${url}">${title}</a> </h3> <span class="maturity-level${highlighted ? " maturity-level--highlighted" : ""}">${status}</span> </div> <div><time datetime="${date}">${date}</time> - <a href="/standards/history/x/">history</a></div> <dl class="inline"> <div> <dt>Tags</dt> <dd>${tags.join("</dd><dd>")}</dd> </div> <div> <dt>Deliverers</dt> ${deliverers.map((d) => `<dd><a href="/groups/wg/x/">${d}</a></dd>`).join(" ")} </div> </dl> </div>`

const TR_HTML = `<html><body><div class="tr-list">
<section class="family-grouping"><h2>Accessibility</h2>
${item({ url: "https://www.w3.org/TR/WCAG22/", title: "Web Content Accessibility Guidelines (WCAG) 2.2", status: "Standard", highlighted: true, date: "2025-12-11", tags: ["Accessibility"], deliverers: ["Accessibility Guidelines Working Group"] })}
</section>
<section class="family-grouping"><h2>CSS</h2>
${item({ url: "https://www.w3.org/TR/css-color-5/", title: "CSS Color Module Level 5 &amp; Extras", status: "Draft Standard", date: "2025-01-01", tags: ["CSS"], deliverers: ["CSS Working Group"] })}
</section>
<section class="family-grouping"><h2>Web API</h2>
${item({ url: "https://www.w3.org/TR/orientation-event/", title: "Device Orientation and Motion", status: "Candidate Standard", date: "2026-12-21", tags: ["Web API"], deliverers: ["Devices and Sensors Working Group", "Web Applications Working Group"] })}
</section>
</div></body></html>`

const WCAG_HTML = `<!DOCTYPE html><html><head><title>Web Content Accessibility Guidelines (WCAG) 2.2</title>
<style>.x{color:red}</style><script>var secret = "scriptword";</script></head>
<body><nav>Skip to content</nav>
<h1>Web Content Accessibility Guidelines (WCAG) 2.2</h1>
<p>Web content should meet color contrast minimums.</p>
<p>Other paragraph without the keyword.</p>
<p>This section explains contrast ratio calculations for text.</p>
<footer>Footer text</footer></body></html>`

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    if (u === "https://www.w3.org/TR/") return new Response(TR_HTML, { status: 200, headers: { "content-type": "text/html" } })
    if (u === "https://www.w3.org/TR/WCAG22/") return new Response(WCAG_HTML, { status: 200, headers: { "content-type": "text/html" } })
    return new Response("not found", { status: 404 })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_specs parses the TR index and filters by query, status and limit", async () => {
  const all = await listSpecs({})
  assert.match(all, /^W3C technical reports — 3 matches of 3$/m)
  assert.match(all, /^WCAG22 — Web Content Accessibility Guidelines \(WCAG\) 2\.2 — Standard \(2025-12-11\) — Accessibility Guidelines Working Group$/m)
  assert.match(all, /^css-color-5 — CSS Color Module Level 5 & Extras — Draft Standard \(2025-01-01\) — CSS Working Group$/m)
  assert.match(all, /^orientation-event — Device Orientation and Motion — Candidate Standard \(2026-12-21\) — Devices and Sensors Working Group; Web Applications Working Group$/m)

  const acc = await listSpecs({ query: "accessibility" })
  assert.match(acc, /^W3C technical reports — 1 match of 3 for query "accessibility"$/m)
  assert.match(acc, /WCAG22/)
  assert.doesNotMatch(acc, /css-color-5/)

  const draft = await listSpecs({ status: "draft" })
  assert.match(draft, /1 match of 3 for status "draft"/)
  assert.match(draft, /css-color-5/)

  const candidate = await listSpecs({ query: "orientation", status: "candidate" })
  assert.match(candidate, /1 match of 3 for query "orientation" and status "candidate"/)

  const none = await listSpecs({ query: "css", status: "recommendation" })
  assert.match(none, /^No W3C technical reports match query "css" and status "recommendation" \(3 reports in the index\)\./)

  const standard = await listSpecs({ status: "standard" })
  assert.match(standard, /3 matches of 3 for status "standard"/)
  assert.match(standard, /WCAG22/)
  assert.match(standard, /css-color-5/)
  assert.match(standard, /orientation-event/)

  const limited = await listSpecs({ limit: 2 })
  assert.match(limited, /3 matches of 3 \(showing 2\)/)

  await assert.rejects(() => listSpecs({ limit: 0 }), /between 1 and 100/)
  await assert.rejects(() => listSpecs({ query: "x".repeat(101) }), /100 characters or fewer/)
  await assert.rejects(() => listSpecs({ status: "x".repeat(61) }), /60 characters or fewer/)
})

test("get_spec resolves shortnames and URLs, strips scripts/styles/nav and decodes entities", async () => {
  const byName = await getSpec({ spec: "wcag22" })
  assert.match(byName, /^# Web Content Accessibility Guidelines \(WCAG\) 2\.2$/m)
  assert.match(byName, /^URL: https:\/\/www\.w3\.org\/TR\/WCAG22\/$/m)
  assert.match(byName, /^Status: Standard$/m)
  assert.match(byName, /^Web content should meet color contrast minimums\.$/m)
  assert.match(byName, /^This section explains contrast ratio calculations for text\.$/m)
  assert.doesNotMatch(byName, /scriptword/)
  assert.doesNotMatch(byName, /color:red/)
  assert.doesNotMatch(byName, /Skip to content/)
  assert.doesNotMatch(byName, /Footer text/)

  const byUrl = await getSpec({ spec: "https://www.w3.org/TR/WCAG22/" })
  assert.equal(byUrl, byName)
  const upper = await getSpec({ spec: "WCAG22" })
  assert.equal(upper, byName)

  await assert.rejects(() => getSpec({ spec: "nope" }), /unknown W3C spec "nope"/)
  await assert.rejects(() => getSpec({ spec: "https://example.com/TR/WCAG22/" }), /W3C TR shortname or https:\/\/www\.w3\.org\/TR\/ URL/)
  await assert.rejects(() => getSpec({ spec: "https://www.w3.org/TR/" }), /spec URL must point to https:\/\/www\.w3\.org\/TR\/<shortname>\//)
  await assert.rejects(() => getSpec({ spec: "  " }), /must not be empty/)
})

test("search_spec returns matching snippets and handles misses", async () => {
  const hit = await searchSpec({ spec: "wcag22", query: "contrast" })
  assert.match(hit, /^Web Content Accessibility Guidelines \(WCAG\) 2\.2 — 2 matches for "contrast"$/m)
  assert.match(hit, /^1\. Web content should meet color contrast minimums\.$/m)
  assert.match(hit, /^2\. This section explains contrast ratio calculations for text\.$/m)

  const byUrl = await searchSpec({ spec: "https://www.w3.org/TR/WCAG22/", query: "contrast" })
  assert.match(byUrl, /2 matches for "contrast"/)

  const none = await searchSpec({ spec: "wcag22", query: "zzz" })
  assert.match(none, /^No matches for "zzz" in Web Content Accessibility Guidelines \(WCAG\) 2\.2 \(https:\/\/www\.w3\.org\/TR\/WCAG22\/\)\.$/)

  await assert.rejects(() => searchSpec({ spec: "wcag22", query: "   " }), /must not be empty/)
  await assert.rejects(() => searchSpec({ spec: "wcag22", query: "x".repeat(101) }), /100 characters or fewer/)
  await assert.rejects(() => searchSpec({ spec: "nope", query: "contrast" }), /unknown W3C spec/)
})

test("caching and HTTP errors are clear", async () => {
  await listSpecs({})
  await listSpecs({})
  assert.equal(fetchCalls, 1)
  await getSpec({ spec: "wcag22" })
  await searchSpec({ spec: "wcag22", query: "contrast" })
  assert.equal(fetchCalls, 2)

  resetCache()
  globalThis.fetch = async () => new Response("down", { status: 503 })
  await assert.rejects(() => listSpecs({}), /W3C responded HTTP 503/)
  resetCache()
  globalThis.fetch = async () => new Response("<html><body><div>no items</div></body></html>", { status: 200 })
  await assert.rejects(() => listSpecs({}), /W3C returned no technical reports/)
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
  for (const required of ["list_specs", "get_spec", "search_spec"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

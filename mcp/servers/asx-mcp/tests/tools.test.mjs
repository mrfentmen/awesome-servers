import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getCompany, listCompanies, listIndustryGroups, parseDirectory, searchCompanies } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const CSV = [
  "ASX listed companies as at Thu Dec 24 05:15:18 AEDT 2026",
  "",
  "Company name,ASX code,GICS industry group",
  '"1414 DEGREES LIMITED","14D","Capital Goods"',
  '"BHP GROUP LIMITED","BHP","Materials"',
  '"COMMONWEALTH BANK OF AUSTRALIA","CBA","Banks"',
  '"WOOLWORTHS GROUP LIMITED","WOW","Consumer Staples Distribution & Retail"',
  '"WESFARMERS LIMITED, THE","WES","Consumer Staples Distribution & Retail"',
  '"BANK OF QUEENSLAND LIMITED","BOQ","Banks"',
  "",
].join("\r\n")

function stubFetch() {
  globalThis.fetch = async () => new Response(CSV, { status: 200 })
}

test("parseDirectory reads title, header and quoted rows", () => {
  const dir = parseDirectory(CSV)
  assert.equal(dir.asAt, "Thu Dec 24 05:15:18 AEDT 2026")
  assert.equal(dir.companies.length, 6)
  assert.deepEqual(dir.companies[0], { code: "14D", name: "1414 DEGREES LIMITED", industry: "Capital Goods" })
  assert.deepEqual(dir.companies[4], { code: "WES", name: "WESFARMERS LIMITED, THE", industry: "Consumer Staples Distribution & Retail" })

  const bom = parseDirectory("\uFEFF" + CSV)
  assert.equal(bom.companies.length, 6)

  assert.throws(() => parseDirectory("hello world"), /ASX returned an unexpected directory format/)
  assert.throws(() => parseDirectory("Company name,ASX code,GICS industry group\n"), /ASX directory returned no companies/)
})

test("list_companies pages, filters by industry and validates input", async () => {
  stubFetch()
  const all = await listCompanies()
  assert.match(all, /^ASX — listed companies \(6, showing 1–6; as at Thu Dec 24 05:15:18 AEDT 2026\)$/m)
  assert.match(all, /^- BHP — BHP GROUP LIMITED \(Materials\)$/m)
  assert.match(all, /^- WES — WESFARMERS LIMITED, THE \(Consumer Staples Distribution & Retail\)$/m)

  const page = await listCompanies(2, 2)
  assert.match(page, /^ASX — listed companies \(6, showing 3–4; as at Thu Dec 24 05:15:18 AEDT 2026\)$/m)
  assert.match(page, /^- CBA — COMMONWEALTH BANK OF AUSTRALIA \(Banks\)$/m)
  assert.ok(!page.includes("14D"))

  const mat = await listCompanies(20, 0, "materials")
  assert.match(mat, /^ASX — listed companies \(1 in industry groups matching "materials", showing 1–1; as at Thu Dec 24 05:15:18 AEDT 2026\)$/m)
  assert.match(mat, /BHP/)
  const banks = await listCompanies(20, 0, "banks")
  assert.match(banks, /\(2 in industry groups matching "banks"/)
  assert.ok(banks.includes("CBA") && banks.includes("BOQ"))

  await assert.rejects(() => listCompanies(20, 0, "zzz"), /No ASX companies in a GICS industry group matching "zzz"/)
  await assert.rejects(() => listCompanies(2, 99), /offset 99 is past the end of the list \(6 companies\)/)
  await assert.rejects(() => listCompanies(0), /limit must be an integer from 1 to 100/)
  await assert.rejects(() => listCompanies(101), /limit must be an integer from 1 to 100/)
  await assert.rejects(() => listCompanies(20, -1), /offset must be an integer from 0 to 100000/)
})

test("search_companies matches codes and names", async () => {
  stubFetch()
  const one = await searchCompanies("bhp")
  assert.match(one, /^ASX — listed companies matching "bhp" \(1 match, showing 1\)$/m)
  assert.match(one, /^- BHP — BHP GROUP LIMITED \(Materials\)$/m)

  const bank = await searchCompanies("bank")
  assert.match(bank, /^ASX — listed companies matching "bank" \(2 matches, showing 2\)$/m)
  assert.ok(bank.includes("COMMONWEALTH BANK") && bank.includes("BANK OF QUEENSLAND"))

  const code = await searchCompanies("14d")
  assert.match(code, /^ASX — listed companies matching "14d" \(1 match, showing 1\)$/m)
  assert.match(await searchCompanies("bank", 1), /\(2 matches, showing 1\)/)

  await assert.rejects(() => searchCompanies("zzzz"), /No ASX company matches "zzzz"/)
  await assert.rejects(() => searchCompanies("   "), /query must not be empty/)
  await assert.rejects(() => searchCompanies("bhp", 500), /limit must be an integer from 1 to 100/)
})

test("get_company returns one company by code", async () => {
  stubFetch()
  const out = await getCompany("bhp")
  assert.match(out, /^ASX — company BHP$/m)
  assert.match(out, /^- name: BHP GROUP LIMITED$/m)
  assert.match(out, /^- ASX code: BHP$/m)
  assert.match(out, /^- GICS industry group: Materials$/m)
  assert.match(out, /^- directory as at: Thu Dec 24 05:15:18 AEDT 2026$/m)

  await assert.rejects(() => getCompany("ZZZ"), /No ASX-listed company with code "ZZZ"/)
  await assert.rejects(() => getCompany("B HP"), /code must be 1 to 6 letters or digits \(e\.g\. BHP\)/)
  await assert.rejects(() => getCompany("TOOLONGCODE"), /code must be 1 to 6 letters or digits/)
})

test("list_industry_groups counts and sorts groups", async () => {
  stubFetch()
  const out = await listIndustryGroups()
  assert.match(out, /^ASX — GICS industry groups \(4, 6 companies; as at Thu Dec 24 05:15:18 AEDT 2026\)$/m)
  const lines = out.split("\n")
  assert.equal(lines[1], "- Banks: 2 companies")
  assert.equal(lines[2], "- Consumer Staples Distribution & Retail: 2 companies")
  assert.equal(lines[3], "- Capital Goods: 1 company")
  assert.equal(lines[4], "- Materials: 1 company")
})

test("HTTP and format errors are clear", async () => {
  globalThis.fetch = async () => new Response("down", { status: 503 })
  await assert.rejects(() => listCompanies(), /ASX responded HTTP 503/)
  globalThis.fetch = async () => new Response("Company name,ASX code,GICS industry group\n", { status: 200 })
  await assert.rejects(() => listCompanies(), /ASX directory returned no companies/)
  globalThis.fetch = async () => {
    throw new Error("offline")
  }
  await assert.rejects(() => listCompanies(), /ASX request failed: offline/)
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
  for (const required of ["list_companies", "search_companies", "get_company", "list_industry_groups"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

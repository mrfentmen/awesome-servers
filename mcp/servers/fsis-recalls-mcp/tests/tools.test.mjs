import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getRecall, listRecalls, resetCache, searchRecalls } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const RECALLS = [
  {
    field_title: "FSIS Issues Public Health Alert for Ready-To-Eat Meatloaf Products due to Misbranding and Undeclared Allergens",
    field_recall_number_export: "PHA-12182026-001",
    field_recall_number: "PHA-12182026-001",
    field_recall_url: "https://www.fsis.usda.gov/recalls-alerts/meatloaf",
    field_active_notice: "True",
    field_archive_recall: "False",
    field_recall_date: "2026-12-18",
    field_year: "2026",
    field_recall_classification: "Public Health Alert",
    field_risk_level: "Public Health Alert",
    field_recall_type: "Public Health Alert",
    field_establishment: ["Roth Premium Foods, LLC"],
    field_states: ["Arizona", "Texas"],
    field_recall_reason: ["Misbranding", "Unreported Allergens"],
    field_summary: "<p><strong>WASHINGTON, Dec. 18, 2026 –</strong>&nbsp;FSIS is issuing a public health alert.</p>",
    field_product_items: ["16-oz. sealed trays of meatloaf with USE BY dates in 2026."],
    field_qty_recovered: "",
    field_related_to_outbreak: "False",
    field_last_modified_date: "2026-12-19",
  },
  {
    field_title: "XYZ Foods Recalls Chicken Due to Listeria Monocytogenes",
    field_recall_number_export: "012-345-6789",
    field_recall_number: "012-345-6789",
    field_recall_url: "https://www.fsis.usda.gov/recalls-alerts/chicken",
    field_active_notice: "False",
    field_archive_recall: "True",
    field_recall_date: "2025-03-04",
    field_year: "2025",
    field_recall_classification: "Class I",
    field_risk_level: "High",
    field_recall_type: "Recall",
    field_establishment: ["XYZ Foods Inc."],
    field_states: ["California"],
    field_recall_reason: ["Listeria Monocytogenes"],
    field_summary: "<p>XYZ Foods recalls ready-to-eat chicken.</p>",
    field_product_items: ["8-oz. packs of cooked chicken."],
    field_related_to_outbreak: "True",
  },
  {
    field_title: "ABC Meats Recalls Sausage Due to Undeclared Milk",
    field_recall_number_export: "PHA-01022024-002",
    field_recall_number: "PHA-01022024-002",
    field_active_notice: "False",
    field_archive_recall: "False",
    field_recall_date: "2024-01-02",
    field_year: "2024",
    field_recall_classification: "Class II",
    field_risk_level: "Low",
    field_recall_type: "Recall",
    field_establishment: ["ABC Meats"],
    field_states: ["Texas", "Oklahoma"],
    field_recall_reason: ["Undeclared Milk"],
    field_summary: "<p>Sausage with undeclared milk.</p>",
    field_product_items: ["12-oz. sausage links."],
    field_related_to_outbreak: "False",
  },
]

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u === "https://www.fsis.usda.gov/fsis/api/recall/v/1") return json(RECALLS)
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_recalls sorts newest first and applies filters", async () => {
  const all = await listRecalls({ limit: 2 })
  assert.match(all, /^FSIS recalls — 3 matches of 3, showing 2$/m)
  assert.match(all, /^- PHA-12182026-001 — 2026-12-18 — Public Health Alert \[ACTIVE\] — FSIS Issues Public Health Alert.* — Roth Premium Foods, LLC$/m)
  assert.doesNotMatch(all, /ABC Meats/)

  const active = await listRecalls({ active_only: true })
  assert.match(active, /1 match of 3 \(active only\)/)
  assert.match(active, /PHA-12182026-001/)

  const year = await listRecalls({ year: 2024 })
  assert.match(year, /1 match of 3 \(year 2024\)/)
  assert.match(year, /ABC Meats/)

  const state = await listRecalls({ state: "texas" })
  assert.match(state, /2 matches of 3 \(state "texas"\)/)
  assert.match(state, /PHA-01022024-002/)
  assert.doesNotMatch(state, /012-345-6789/)

  const cls = await listRecalls({ classification: "class i" })
  assert.match(cls, /1 match of 3 \(classification "class i"\)/)
  assert.match(cls, /012-345-6789/)

  const none = await listRecalls({ year: 1999 })
  assert.match(none, /^No FSIS recalls match year 1999\./)
  await assert.rejects(() => listRecalls({ year: 1800 }), /year must be an integer between 1900 and 2100/)
  await assert.rejects(() => listRecalls({ limit: 101 }), /limit must be an integer between 1 and 100/)
})

test("search_recalls searches title, reason, summary and states", async () => {
  const listeria = await searchRecalls({ query: "listeria" })
  assert.match(listeria, /^FSIS recalls matching "listeria" — 1 of 3$/m)
  assert.match(listeria, /^- 012-345-6789 — 2025-03-04 — Class I — XYZ Foods/m)
  assert.match(listeria, /Call get_recall with a recall number/)

  const texas = await searchRecalls({ query: "Texas", limit: 1 })
  assert.match(texas, /2 of 3, showing 1/)
  assert.match(texas, /PHA-12182026-001/)

  const none = await searchRecalls({ query: "unicorn" })
  assert.match(none, /^No FSIS recalls mention "unicorn"\./)
  await assert.rejects(() => searchRecalls({ query: "" }), /query must not be empty/)
  await assert.rejects(() => searchRecalls({ query: "x".repeat(101) }), /query must be 100 characters or fewer/)
})

test("get_recall resolves by export or internal number and formats details", async () => {
  const out = await getRecall({ recall_number: "pha-12182026-001" })
  assert.match(out, /^# FSIS Issues Public Health Alert for Ready-To-Eat Meatloaf Products/m)
  assert.match(out, /^Recall number: PHA-12182026-001$/m)
  assert.match(out, /^Date: 2026-12-18 · Year: 2026$/m)
  assert.match(out, /^Status: active$/m)
  assert.match(out, /^Classification: Public Health Alert$/m)
  assert.match(out, /^Establishment: Roth Premium Foods, LLC$/m)
  assert.match(out, /^States: Arizona, Texas$/m)
  assert.match(out, /^Reason: Misbranding, Unreported Allergens$/m)
  assert.match(out, /Summary:\nWASHINGTON, Dec\. 18, 2026 – FSIS is issuing a public health alert\./m)
  assert.match(out, /^Products:\n- 16-oz\. sealed trays of meatloaf with USE BY dates in 2026\.$/m)
  assert.match(out, /^Related to outbreak: False$/m)
  assert.match(out, /^Source: https:\/\/www\.fsis\.usda\.gov\/recalls-alerts\/meatloaf$/m)
  assert.doesNotMatch(out, /<p>|<strong>/)

  const archived = await getRecall({ recall_number: "012-345-6789" })
  assert.match(archived, /^Status: not active \(archived\)$/m)
  assert.match(archived, /^Risk level: High$/m)

  await assert.rejects(() => getRecall({ recall_number: "NOPE-1" }), /unknown FSIS recall number "NOPE-1"/)
  await assert.rejects(() => getRecall({ recall_number: "" }), /recall_number must not be empty/)
  await assert.rejects(() => getRecall({ recall_number: "bad number!" }), /recall_number must be 1-60 letters, digits or hyphens/)
})

test("caching and HTTP errors are clear", async () => {
  await listRecalls({ limit: 1 })
  await searchRecalls({ query: "listeria" })
  await getRecall({ recall_number: "PHA-12182026-001" })
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("server down", { status: 503 })
  await assert.rejects(() => listRecalls({}), /FSIS responded HTTP 503/)
  resetCache()
  globalThis.fetch = async () => new Response("not json", { status: 200 })
  await assert.rejects(() => listRecalls({}), /FSIS request failed/)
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
  for (const required of ["list_recalls", "search_recalls", "get_recall"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

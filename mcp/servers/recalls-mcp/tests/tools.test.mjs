import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getRecall, listRecalls, resetCache, searchRecalls } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const VULY = {
  RecallID: 11101,
  RecallNumber: "27137",
  RecallDate: "2026-12-17T00:00:00",
  LastPublishDate: "2026-12-17T00:00:00",
  Title: "American Play Recalls Vuly Play Children’s Playground Equipment Due to Risk of Serious Injury from Fall Hazard",
  URL: "https://www.cpsc.gov/Recalls/2027/American-Play-Recalls-Vuly-Play-Childrens-Playground-Equipment",
  ConsumerContact: "Vuly Play Group toll-free at 833-333-8888 or online at vulyplay.com.",
  Description: "This recall involves Vuly Play’s home playground equipment: the Vuly Max 2.1 swing sets.",
  SoldAtLabel: "Online at vulyplay.com and other retailers",
  Products: [
    {
      Name: "Vuly Play Max 2.1 Swing Sets and Quest 2.1 Monkey Bar Playsets",
      Description: "",
      Model: "",
      Type: "Swings or Swing Sets",
      NumberOfUnits: "About 9,236",
    },
  ],
  Hazards: [{ Name: "The swing’s seats can detach, posing a risk of serious injury from fall hazard." }],
  Remedies: [{ Name: "Consumers should stop using the swing seats and contact Vuly Play for a free replacement." }],
  RemedyOptions: [{ Option: "Replace" }],
  Injuries: [{ Name: "381 reports worldwide, including seven injuries." }],
  Manufacturers: [{ Name: "Vuly Play Pty Ltd., of Australia" }],
  Retailers: [],
  Images: [{ URL: "https://www.cpsc.gov/s3fs-public/American1.jpg", Caption: "Recalled Vuly Play swing." }],
  Inconjunctions: [{ URL: "https://recalls-rappels.canada.ca/en/alert-recall/vuly-seat-swing" }],
}

const CHARGER = {
  RecallID: 11102,
  RecallNumber: "27136",
  RecallDate: "2026-12-10T00:00:00",
  LastPublishDate: "2026-12-10T00:00:00",
  Title: "Example Co. Recalls Lithium Battery Chargers Due to Fire Hazard",
  URL: "https://www.cpsc.gov/Recalls/2027/example-chargers",
  ConsumerContact: "Example Co. at 800-555-0100.",
  Description: "USB battery chargers sold in black and white.",
  Products: [{ Name: "USB Battery Charger", Type: "Battery Chargers", Model: "BC-100", NumberOfUnits: "About 2,000" }],
  Hazards: [{ Name: "The battery can overheat, posing a fire hazard." }],
  Remedies: [{ Name: "Consumers should immediately unplug the charger and contact Example Co. for a refund." }],
  RemedyOptions: [{ Option: "Refund" }],
  Injuries: [],
  Manufacturers: [],
  Images: [],
  Inconjunctions: [],
}

const ALL = [VULY, CHARGER]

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
    if (url.origin + url.pathname !== "https://www.saferproducts.gov/RestWebServices/Recall") return json({}, 404)
    if (url.searchParams.get("format") !== "json") return json({ error: "format" }, 400)
    const num = url.searchParams.get("RecallNumber")
    if (num) return json(ALL.filter((r) => r.RecallNumber === num))
    const start = url.searchParams.get("RecallDateStart")
    const end = url.searchParams.get("RecallDateEnd")
    if (!start || !end) return json(ALL)
    return json(ALL.filter((r) => r.RecallDate.slice(0, 10) >= start && r.RecallDate.slice(0, 10) <= end))
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_recalls fetches a date range, pages it and reports empty ranges", async () => {
  const out = await listRecalls({ start_date: "2026-12-01", end_date: "2026-12-21" })
  assert.match(out, /^CPSC recalls — 2026-12-01 to 2026-12-21 — 2 recalls$/m)
  assert.match(out, /^27137 — 2026-12-17 — American Play Recalls Vuly Play Children’s Playground Equipment/m)
  assert.match(out, /^27136 — 2026-12-10 — Example Co\. Recalls Lithium Battery Chargers Due to Fire Hazard$/m)
  assert.equal(seen[0].searchParams.get("RecallDateStart"), "2026-12-01")
  assert.equal(seen[0].searchParams.get("RecallDateEnd"), "2026-12-21")

  const limited = await listRecalls({ start_date: "2026-12-01", end_date: "2026-12-21", limit: 1 })
  assert.match(limited, /^CPSC recalls — 2026-12-01 to 2026-12-21 — 2 recalls \(showing 1\)$/m)
  assert.match(limited, /27137/)
  assert.doesNotMatch(limited, /27136/)

  const empty = await listRecalls({ start_date: "2020-01-01", end_date: "2020-01-31" })
  assert.match(empty, /^No CPSC recalls published from 2020-01-01 to 2020-01-31\./)

  const defaults = await listRecalls({})
  assert.match(
    defaults,
    /^(CPSC recalls — \d{4}-\d{2}-\d{2} to \d{4}-\d{2}-\d{2} — \d+ recalls?|No CPSC recalls published from \d{4}-\d{2}-\d{2} to \d{4}-\d{2}-\d{2}\.)/m
  )

  await assert.rejects(() => listRecalls({ end_date: "2026-02-31" }), /not a real calendar day/)
  await assert.rejects(() => listRecalls({ start_date: "2026-13-01" }), /not a real calendar day/)
  await assert.rejects(() => listRecalls({ start_date: "12/01/2026" }), /must be YYYY-MM-DD/)
  await assert.rejects(() => listRecalls({ start_date: "2026-12-21", end_date: "2026-12-01" }), /start_date must not be after end_date/)
  await assert.rejects(() => listRecalls({ start_date: "2024-01-01", end_date: "2026-01-01" }), /366 days or fewer/)
  await assert.rejects(() => listRecalls({ limit: 0 }), /between 1 and 50/)
})

test("search_recalls matches all words across title, description, products and hazards", async () => {
  const swing = await searchRecalls({ query: "swing", start_date: "2026-12-01", end_date: "2026-12-21" })
  assert.match(swing, /^CPSC recalls matching "swing" — 2026-12-01 to 2026-12-21 — 1 match$/m)
  assert.match(swing, /27137/)
  assert.doesNotMatch(swing, /27136/)

  const fire = await searchRecalls({ query: "battery fire", start_date: "2026-12-01", end_date: "2026-12-21" })
  assert.match(fire, /1 match/)
  assert.match(fire, /27136/)

  const type = await searchRecalls({ query: "swings or swing sets", start_date: "2026-12-01", end_date: "2026-12-21" })
  assert.match(type, /27137/)

  const none = await searchRecalls({ query: "zzz", start_date: "2026-12-01", end_date: "2026-12-21" })
  assert.match(none, /^No CPSC recalls matching "zzz" from 2026-12-01 to 2026-12-21 \(2 recalls checked\)\./)

  const limited = await searchRecalls({ query: "hazard", start_date: "2026-12-01", end_date: "2026-12-21", limit: 1 })
  assert.match(limited, /2 matches \(showing 1\)/)

  await assert.rejects(() => searchRecalls({ query: "   " }), /must not be empty/)
  await assert.rejects(() => searchRecalls({ query: "x".repeat(101) }), /100 characters or fewer/)
  await assert.rejects(() => searchRecalls({ query: "swing", start_date: "2026-12-01", end_date: "2026-12-21", limit: 51 }), /between 1 and 50/)
})

test("get_recall formats one recall and handles unknown numbers", async () => {
  const out = await getRecall({ recall_number: "27137" })
  assert.match(out, /^# 27137 — American Play Recalls Vuly Play/m)
  assert.match(out, /^Recall date: 2026-12-17$/m)
  assert.match(out, /^URL: https:\/\/www\.cpsc\.gov\/Recalls\/2027\/American-Play-Recalls-Vuly-Play-Childrens-Playground-Equipment$/m)
  assert.match(out, /^Description: This recall involves Vuly Play’s home playground equipment/m)
  assert.match(out, /^Products \(1\):$/m)
  assert.match(out, /^- Vuly Play Max 2\.1 Swing Sets and Quest 2\.1 Monkey Bar Playsets — Swings or Swing Sets — units: About 9,236$/m)
  assert.match(out, /^Hazards:$/m)
  assert.match(out, /^- The swing’s seats can detach, posing a risk of serious injury from fall hazard\.$/m)
  assert.match(out, /^Injuries:$/m)
  assert.match(out, /^Remedies:$/m)
  assert.match(out, /^- Consumers should stop using the swing seats and contact Vuly Play for a free replacement\.$/m)
  assert.match(out, /^Remedy types: Replace$/m)
  assert.match(out, /^Manufacturers: Vuly Play Pty Ltd\., of Australia$/m)
  assert.match(out, /^Sold at: Online at vulyplay\.com and other retailers$/m)
  assert.match(out, /^Consumer contact: Vuly Play Group toll-free at 833-333-8888 or online at vulyplay\.com\.$/m)
  assert.match(out, /^Images \(1\):$/m)
  assert.match(out, /^- Recalled Vuly Play swing\. — https:\/\/www\.cpsc\.gov\/s3fs-public\/American1\.jpg$/m)
  assert.match(out, /^Related notices:$/m)
  assert.match(out, /^Source: https:\/\/www\.cpsc\.gov\/Recalls\/2027\/American-Play-Recalls-Vuly-Play-Childrens-Playground-Equipment$/m)

  const plain = await getRecall({ recall_number: "27136" })
  assert.match(plain, /^Remedy types: Refund$/m)
  assert.doesNotMatch(plain, /^Images/m)
  assert.doesNotMatch(plain, /^Injuries:$/m)

  await assert.rejects(() => getRecall({ recall_number: "99999" }), /recall "99999" not found in the CPSC database/)
  await assert.rejects(() => getRecall({ recall_number: "!!" }), /2 to 20 letters, digits or dashes/)
})

test("caching and HTTP errors are clear", async () => {
  await getRecall({ recall_number: "27137" })
  await getRecall({ recall_number: "27137" })
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("down", { status: 503 })
  await assert.rejects(() => listRecalls({ start_date: "2026-12-01", end_date: "2026-12-21" }), /CPSC responded HTTP 503/)
  resetCache()
  globalThis.fetch = async () => new Response("oops", { status: 200 })
  await assert.rejects(() => listRecalls({ start_date: "2026-12-01", end_date: "2026-12-21" }), /CPSC returned invalid JSON/)
  resetCache()
  globalThis.fetch = async () => new Response(JSON.stringify({ nope: 1 }), { status: 200 })
  await assert.rejects(() => listRecalls({ start_date: "2026-12-01", end_date: "2026-12-21" }), /CPSC returned an unexpected reply/)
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

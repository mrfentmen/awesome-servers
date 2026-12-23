import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getConstant, listConstants, parseConstants, resetCache, searchConstants } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

function row(q, v, u, unit = "") {
  return q.padEnd(60) + v.padEnd(26) + u.padEnd(25) + unit
}

const TABLE = [
  "             Fundamental Physical Constants --- Complete Listing",
  "             2022 CODATA adjustment",
  "",
  "  From:  http://physics.nist.gov/constants",
  "",
  "  Quantity                                                       Value                 Uncertainty           Unit",
  "-----------------------------------------------------------------------------------------------------------------------------",
  row("alpha particle-electron mass ratio", "7294.299 541 71", "0.000 000 17"),
  row("alpha particle mass", "6.644 657 3450 e-27", "0.000 000 0021 e-27", "kg"),
  row("electron mass", "9.109 383 7139 e-31", "0.000 000 0028 e-31", "kg"),
  row("electron mass energy equivalent", "8.187 105 7880 e-14", "0.000 000 0025 e-14", "J"),
  row("Planck constant", "6.626 070 15 e-34", "(exact)", "J s"),
  row("Planck length", "1.616 255 e-35", "0.000 018 e-35", "m"),
  row("reduced Planck constant", "1.054 571 817... e-34", "(exact)", "J s"),
  row("speed of light in vacuum", "299 792 458", "(exact)", "m s^-1"),
  row("Wien frequency displacement law constant", "5.878 925 757... e10", "(exact)", "Hz K^-1"),
  "",
].join("\n")

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    if (String(rawUrl) === "https://physics.nist.gov/cuu/Constants/Table/allascii.txt") {
      return new Response(TABLE, { status: 200, headers: { "content-type": "text/plain" } })
    }
    return new Response("not found", { status: 404 })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("parseConstants reads fixed-width rows and keeps digit-group spacing", () => {
  const rows = parseConstants(TABLE)
  assert.equal(rows.length, 9)
  assert.deepEqual(rows[0], {
    quantity: "alpha particle-electron mass ratio",
    value: "7294.299 541 71",
    uncertainty: "0.000 000 17",
    unit: "",
  })
  assert.deepEqual(rows.find((r) => r.quantity === "Planck constant"), {
    quantity: "Planck constant",
    value: "6.626 070 15 e-34",
    uncertainty: "(exact)",
    unit: "J s",
  })
  assert.equal(rows.find((r) => r.quantity === "speed of light in vacuum").unit, "m s^-1")
  assert.equal(rows.find((r) => r.quantity === "Wien frequency displacement law constant").value, "5.878 925 757... e10")
  assert.deepEqual(parseConstants("just header text\n---\n"), [])
})

test("search_constants matches all words and limits output", async () => {
  const planck = await searchConstants({ query: "planck" })
  assert.match(planck, /^CODATA 2022 constants matching "planck" — 3 total:$/m)
  assert.match(planck, /^- Planck constant — 6\.626 070 15 e-34 J s \(exact\)$/m)
  assert.match(planck, /^- reduced Planck constant — 1\.054 571 817\.\.\. e-34 J s \(exact\)$/m)
  assert.match(planck, /^- Planck length — 1\.616 255 e-35 m \(0\.000 018 e-35\)$/m)

  const em = await searchConstants({ query: "electron MASS" })
  assert.match(em, /3 total/)
  assert.match(em, /^- electron mass — 9\.109 383 7139 e-31 kg/m)
  assert.match(em, /^- electron mass energy equivalent — 8\.187 105 7880 e-14 J/m)

  const one = await searchConstants({ query: "planck", limit: 1 })
  assert.match(one, /3 total, showing first 1/)
  assert.doesNotMatch(one, /Planck length/)

  const ratio = await searchConstants({ query: "mass ratio" })
  assert.match(ratio, /^CODATA 2022 constants matching "mass ratio" — 1 total:$/m)
  assert.match(ratio, /^- alpha particle-electron mass ratio — 7294\.299 541 71 \(0\.000 000 17\)$/m)

  assert.match(await searchConstants({ query: "zzz" }), /No CODATA 2022 constants match "zzz"/)
  await assert.rejects(() => searchConstants({ query: " " }), /query must not be empty/)
  await assert.rejects(() => searchConstants({ query: "planck", limit: 51 }), /limit must be an integer between 1 and 50/)
})

test("get_constant resolves exact names, unique substrings and ambiguity", async () => {
  const exact = await getConstant({ name: "planck constant" })
  assert.match(exact, /^# Planck constant$/m)
  assert.match(exact, /^Value: 6\.626 070 15 e-34$/m)
  assert.match(exact, /^Uncertainty: \(exact\)$/m)
  assert.match(exact, /^Unit: J s$/m)
  assert.match(exact, /^Source: NIST CODATA 2022, https:\/\/physics\.nist\.gov\/constants$/m)

  const unique = await getConstant({ name: "speed of light" })
  assert.match(unique, /^# speed of light in vacuum$/m)
  assert.match(unique, /^Value: 299 792 458$/m)
  assert.match(unique, /^Unit: m s\^-1$/m)

  const dimless = await getConstant({ name: "alpha particle-electron mass ratio" })
  assert.match(dimless, /^Unit: \(dimensionless\)$/m)

  const amb = await getConstant({ name: "planck" })
  assert.match(amb, /^Multiple CODATA 2022 constants match "planck"\. Use one of these exact names:$/m)
  assert.match(amb, /^- Planck constant$/m)
  assert.match(amb, /^- Planck length$/m)
  assert.match(amb, /^- reduced Planck constant$/m)

  assert.match(await getConstant({ name: "nope" }), /No CODATA 2022 constant named "nope"/)
  await assert.rejects(() => getConstant({ name: " " }), /name must not be empty/)
})

test("list_constants pages through the table", async () => {
  const all = await listConstants()
  assert.match(all, /^CODATA 2022 constants — 9 total, showing 1-9:$/m)
  assert.equal(all.split("\n").filter((l) => l.startsWith("- ")).length, 9)

  const page = await listConstants({ limit: 2, offset: 4 })
  assert.match(page, /^CODATA 2022 constants — 9 total, showing 5-6:$/m)
  assert.match(page, /^- Planck constant — /m)
  assert.match(page, /^- Planck length — /m)
  assert.doesNotMatch(page, /electron mass/)

  assert.match(await listConstants({ offset: 9 }), /No constants at offset 9 — the table has 9 entries/)
  await assert.rejects(() => listConstants({ limit: 101 }), /limit must be an integer between 1 and 100/)
  await assert.rejects(() => listConstants({ offset: -1 }), /offset must be an integer of 0 or more/)
})

test("caching and errors are handled", async () => {
  await searchConstants({ query: "planck" })
  await searchConstants({ query: "electron" })
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("down", { status: 503 })
  await assert.rejects(() => searchConstants({ query: "planck" }), /NIST responded HTTP 503/)
  resetCache()
  globalThis.fetch = async () => new Response("no rows here", { status: 200 })
  await assert.rejects(() => searchConstants({ query: "planck" }), /no readable rows/)
  resetCache()
  globalThis.fetch = async () => {
    throw new Error("network down")
  }
  await assert.rejects(() => searchConstants({ query: "planck" }), /NIST request failed: network down/)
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
  for (const required of ["search_constants", "get_constant", "list_constants"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

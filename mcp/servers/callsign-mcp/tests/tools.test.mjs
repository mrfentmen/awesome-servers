import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { callsignDistance, lookupCallsign, lookupCallsigns, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const W1AW = {
  status: "VALID",
  type: "CLUB",
  current: { callsign: "W1AW", operClass: "" },
  previous: { callsign: "W1INF", operClass: "Extra" },
  trustee: { callsign: "AF5ID", name: "WELLS, JOSHUA D" },
  name: "ARRL HQ OPERATORS CLUB",
  address: { line1: "225 MAIN ST", line2: "NEWINGTON, CT 06111", attn: "ATTN: JOSHUA D WELLS" },
  location: { latitude: "41.714707", longitude: "-72.728411", gridsquare: "FN31pr" },
  otherInfo: {
    grantDate: "12/08/2020",
    expiryDate: "02/26/2031",
    lastActionDate: "10/16/2026",
    frn: "0004511143",
    ulsUrl: "https://wireless2.fcc.gov/UlsApp/UlsSearch/license.jsp?licKey=780866",
  },
}

const K1ABC = {
  status: "VALID",
  type: "AMATEUR",
  current: { callsign: "K1ABC", operClass: "GENERAL" },
  previous: { callsign: "", operClass: "" },
  trustee: { callsign: "", name: "" },
  name: "DOE, JANE",
  address: { line1: "1 MAIN ST", line2: "BOSTON, MA 02101", attn: "" },
  location: { latitude: "42.3601", longitude: "-71.0589", gridsquare: "FN42li" },
  otherInfo: {
    grantDate: "01/02/2020",
    expiryDate: "01/02/2030",
    lastActionDate: "01/02/2020",
    frn: "0001234567",
    ulsUrl: "https://wireless2.fcc.gov/UlsApp/UlsSearch/license.jsp?licKey=1",
  },
}

let fetchCalls = 0
const seen = []
function stubFetch() {
  fetchCalls = 0
  seen.length = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    seen.push(u)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u === "https://callook.info/W1AW/json") return json(W1AW)
    if (u === "https://callook.info/K1ABC/json") return json(K1ABC)
    if (u === "https://callook.info/ZZZZZZZZ/json") return json({ status: "INVALID" })
    return new Response("<html>not found</html>", { status: 404 })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("lookup_callsign formats a club licence and a personal licence", async () => {
  const club = await lookupCallsign({ callsign: " w1aw " })
  assert.equal(seen[0], "https://callook.info/W1AW/json")
  assert.match(club, /^# W1AW — VALID \(CLUB\)$/m)
  assert.match(club, /^Name: ARRL HQ OPERATORS CLUB$/m)
  assert.match(club, /^Trustee: WELLS, JOSHUA D \(AF5ID\)$/m)
  assert.doesNotMatch(club, /^Operator class:/m)
  assert.match(club, /^Address: ATTN: JOSHUA D WELLS, 225 MAIN ST, NEWINGTON, CT 06111$/m)
  assert.match(club, /^Location: grid FN31pr — 41\.7147, -72\.7284$/m)
  assert.match(club, /^Granted: 12\/08\/2020$/m)
  assert.match(club, /^Expires: 02\/26\/2031$/m)
  assert.match(club, /^Last action: 10\/16\/2026$/m)
  assert.match(club, /^FRN: 0004511143$/m)
  assert.match(club, /^Previous callsign: W1INF \(Extra\)$/m)
  assert.match(club, /^FCC ULS: https:\/\/wireless2\.fcc\.gov\/UlsApp\/UlsSearch\/license\.jsp\?licKey=780866$/m)
  assert.match(club, /^Source: https:\/\/callook\.info\/W1AW\/json$/m)

  const personal = await lookupCallsign({ callsign: "k1abc" })
  assert.match(personal, /^# K1ABC — VALID \(AMATEUR\)$/m)
  assert.match(personal, /^Operator class: GENERAL$/m)
  assert.match(personal, /^Name: DOE, JANE$/m)
  assert.doesNotMatch(personal, /^Trustee:/m)
  assert.doesNotMatch(personal, /^Previous callsign:/m)
  assert.match(personal, /^Address: 1 MAIN ST, BOSTON, MA 02101$/m)

  const invalid = await lookupCallsign({ callsign: "ZZZZZZZZ" })
  assert.match(invalid, /^# ZZZZZZZZ — INVALID$/m)
  assert.match(invalid, /No matching US amateur radio licence found \(callook\.info\)\./)

  await assert.rejects(() => lookupCallsign({ callsign: "ab" }), /3 to 10 letters or digits/)
  await assert.rejects(() => lookupCallsign({ callsign: "W1AW!" }), /3 to 10 letters or digits/)
})

test("lookup_callsigns handles a batch of 2 to 10", async () => {
  const out = await lookupCallsigns({ callsigns: ["w1aw", "zzzzzzzz"] })
  assert.match(out, /^# W1AW — VALID \(CLUB\)$/m)
  assert.match(out, /^# ZZZZZZZZ — INVALID$/m)
  assert.equal(out.split("\n\n").length >= 2, true)

  await assert.rejects(() => lookupCallsigns({ callsigns: ["W1AW"] }), /2 to 10 callsigns/)
  await assert.rejects(() => lookupCallsigns({ callsigns: Array.from({ length: 11 }, () => "W1AW") }), /2 to 10 callsigns/)
  await assert.rejects(() => lookupCallsigns({ callsigns: ["W1AW", "bad!"] }), /3 to 10 letters or digits/)
})

test("callsign_distance computes great-circle distance and bearing", async () => {
  const out = await callsignDistance({ from: "w1aw", to: "k1abc" })
  assert.match(out, /^Distance: W1AW → K1ABC$/m)
  assert.match(out, /^Great-circle distance: \d+\.\d km \(\d+\.\d mi\)$/m)
  assert.match(out, /^Initial bearing: \d+\.\d° \([A-Z]{1,3}\)$/m)
  assert.match(out, /^From: 41\.7147, -72\.7284 \(grid FN31pr\)$/m)
  assert.match(out, /^To: 42\.3601, -71\.0589 \(grid FN42li\)$/m)

  const same = await callsignDistance({ from: "W1AW", to: "W1AW" })
  assert.match(same, /^Great-circle distance: 0\.0 km \(0\.0 mi\)$/m)
  assert.match(same, /^Initial bearing: 0\.0° \(N\)$/m)

  await assert.rejects(() => callsignDistance({ from: "W1AW", to: "ZZZZZZZZ" }), /ZZZZZZZZ is not a valid callsign/)
  await assert.rejects(() => callsignDistance({ from: "ZZZZZZZZ", to: "W1AW" }), /ZZZZZZZZ is not a valid callsign/)
  await assert.rejects(() => callsignDistance({ from: "W1AW", to: "bad!" }), /3 to 10 letters or digits/)
})

test("caching and HTTP errors are clear", async () => {
  await lookupCallsign({ callsign: "W1AW" })
  await lookupCallsign({ callsign: "W1AW" })
  await callsignDistance({ from: "W1AW", to: "W1AW" })
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("down", { status: 503 })
  await assert.rejects(() => lookupCallsign({ callsign: "W1AW" }), /Callook responded HTTP 503/)
  resetCache()
  globalThis.fetch = async () => new Response("oops", { status: 200 })
  await assert.rejects(() => lookupCallsign({ callsign: "W1AW" }), /Callook returned invalid JSON/)
  resetCache()
  globalThis.fetch = async () => new Response(JSON.stringify({ nope: 1 }), { status: 200 })
  await assert.rejects(() => lookupCallsign({ callsign: "W1AW" }), /Callook returned an unexpected reply/)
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
  for (const required of ["lookup_callsign", "lookup_callsigns", "callsign_distance"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

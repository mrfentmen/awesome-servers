import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { checkTicket, drawHistory, latestDraw, listGames, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const POWERBALL = [
  { draw_date: "2026-12-19T00:00:00.000", winning_numbers: "06 50 54 58 66 25", multiplier: "2" },
  { draw_date: "2026-12-16T00:00:00.000", winning_numbers: "01 12 15 28 67 16", multiplier: "2" },
]
const MEGA = [{ draw_date: "2026-12-18T00:00:00.000", winning_numbers: "17 48 50 55 70", mega_ball: "13", multiplier: "3" }]

const UK_DRAWS = [
  {
    gameId: 6,
    drawNo: 3234,
    drawDate: "2026-12-19T20:00:00.000Z",
    drawnNumbers: {
      drawnNumbers: { primaryNumbers: [3, 26, 34, 46, 48, 52], secondaryNumbers: [37] },
      drawnNumbersAdditional: { primaryNumbers: [1, 3, 19, 43, 47, 49], secondaryNumbers: [31] },
    },
  },
  {
    gameId: 6,
    drawNo: 3233,
    drawDate: "2026-12-16T20:00:00.000Z",
    drawnNumbers: {
      drawnNumbers: { primaryNumbers: [11, 28, 36, 46, 51, 59], secondaryNumbers: [18] },
      drawnNumbersAdditional: null,
    },
  },
]
const esc = (s) => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')
const UK_HTML = `<html><body><script>self.__next_f.push([1,"\\"drawResultsData\\":${esc(
  JSON.stringify({ drawResults: UK_DRAWS })
)}"])</script></body></html>`

let fetchCalls = 0
const seenUrls = []
function stubFetch() {
  fetchCalls = 0
  seenUrls.length = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    seenUrls.push(u)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u.startsWith("https://data.ny.gov/resource/d6yy-54nr.json")) {
      const url = new URL(u)
      const where = url.searchParams.get("$where") ?? ""
      let rows = POWERBALL
      const dateMatch = /between '(\d{4}-\d{2}-\d{2})T/.exec(where)
      const beforeMatch = /< '(\d{4}-\d{2}-\d{2})T/.exec(where)
      if (dateMatch) rows = rows.filter((r) => r.draw_date.startsWith(dateMatch[1]))
      if (beforeMatch) rows = rows.filter((r) => r.draw_date.slice(0, 10) < beforeMatch[1])
      const limit = Number(url.searchParams.get("$limit") ?? "10")
      return json(rows.slice(0, limit))
    }
    if (u.startsWith("https://data.ny.gov/resource/5xaw-6ayf.json")) return json(MEGA)
    if (u.startsWith("https://www.national-lottery.co.uk/results/lotto/draw-history")) {
      return new Response(UK_HTML, { status: 200, headers: { "content-type": "text/html" } })
    }
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_games names all six games", () => {
  const out = listGames()
  assert.match(out, /^Lottery games$/m)
  assert.match(out, /^powerball — Powerball — pick 5 numbers \+ 1 powerball · New York State Open Data$/m)
  assert.match(out, /^mega-millions — Mega Millions — pick 5 numbers \+ 1 mega ball/m)
  assert.match(out, /^uk-lotto — UK Lotto — pick 6 numbers \+ 1 bonus ball · UK National Lottery$/m)
  assert.match(out, /^euromillions — EuroMillions — pick 5 numbers \+ 2 lucky stars/m)
  assert.match(out, /^thunderball — Thunderball — pick 5 numbers \+ 1 thunderball/m)
  assert.match(out, /^set-for-life — Set for Life — pick 5 numbers \+ 1 life ball/m)
})

test("latest_draw reads US and UK games", async () => {
  const pb = await latestDraw({ game: "powerball" })
  assert.match(pb, /^Powerball — latest draw \(New York State Open Data\)$/m)
  assert.match(pb, /^Draw — 2026-12-19$/m)
  assert.match(pb, /^Numbers: 06 50 54 58 66 \| Powerball: 25$/m)
  assert.match(pb, /^Multiplier: 2x$/m)
  assert.ok(seenUrls[0].includes("d6yy-54nr.json"))
  assert.ok(seenUrls[0].includes("%24order=draw_date+DESC") || seenUrls[0].includes("$order=draw_date+DESC"))

  const mm = await latestDraw({ game: "mega-millions" })
  assert.match(mm, /^Numbers: 17 48 50 55 70 \| Mega Ball: 13$/m)

  const uk = await latestDraw({ game: "uk-lotto" })
  assert.match(uk, /^UK Lotto — latest draw \(UK National Lottery\)$/m)
  assert.match(uk, /^Draw 3234 — 2026-12-19$/m)
  assert.match(uk, /^Numbers: 03 26 34 46 48 52 \| Bonus ball: 37$/m)
  assert.match(uk, /^Additional numbers: 01 03 19 43 47 49 \| Bonus ball: 31$/m)

  await assert.rejects(() => latestDraw({ game: "bingo" }), /unknown game "bingo"/)
})

test("draw_history returns past draws and honours before_date", async () => {
  const pb = await drawHistory({ game: "powerball", limit: 2 })
  assert.match(pb, /^Powerball — 2 draws \(New York State Open Data\)$/m)
  assert.match(pb, /Numbers: 06 50 54 58 66 \| Powerball: 25/)
  assert.match(pb, /Numbers: 01 12 15 28 67 \| Powerball: 16/)

  const uk = await drawHistory({ game: "uk-lotto", before_date: "2026-12-19", limit: 5 })
  assert.match(uk, /^UK Lotto — 1 draw before 2026-12-19 \(UK National Lottery\)$/m)
  assert.match(uk, /Draw 3233 — 2026-12-16/)
  assert.doesNotMatch(uk, /Draw 3234/)

  const none = await drawHistory({ game: "powerball", before_date: "2020-01-01" })
  assert.match(none, /^No Powerball draws found before 2020-01-01\./)
  await assert.rejects(() => drawHistory({ game: "powerball", limit: 0 }), /between 1 and 50/)
  await assert.rejects(() => drawHistory({ game: "powerball", before_date: "2026-02-31" }), /not a real calendar day/)
  await assert.rejects(() => drawHistory({ game: "powerball", before_date: "19-12-2026" }), /YYYY-MM-DD/)
})

test("check_ticket compares numbers against a draw", async () => {
  const pb = await checkTicket({ game: "powerball", numbers: [6, 50, 54, 58, 66, 25] })
  assert.match(pb, /^Powerball — draw 2026-12-19$/m)
  assert.match(pb, /^Winning numbers: 06 50 54 58 66 \| Powerball: 25$/m)
  assert.match(pb, /^Your numbers: 06 50 54 58 66 \| Powerball: 25$/m)
  assert.match(pb, /^Main numbers matched: 5 of 5 \(06, 50, 54, 58, 66\)$/m)
  assert.match(pb, /^Powerball matched: 1 of 1 \(25\)$/m)

  const lose = await checkTicket({ game: "powerball", numbers: [6, 1, 2, 3, 4, 25], draw_date: "2026-12-16" })
  assert.match(lose, /^Winning numbers: 01 12 15 28 67 \| Powerball: 16$/m)
  assert.match(lose, /^Main numbers matched: 1 of 5 \(01\)$/m)
  assert.match(lose, /^Powerball matched: 0 of 1$/m)

  const uk = await checkTicket({ game: "uk-lotto", numbers: [3, 26, 34, 46, 48, 52, 37], draw_date: "2026-12-19" })
  assert.match(uk, /^UK Lotto — draw 2026-12-19 \(draw 3234\)$/m)
  assert.match(uk, /^Main numbers matched: 6 of 6/m)
  assert.match(uk, /^Bonus ball matched: 1 of 1 \(37\)$/m)

  await assert.rejects(() => checkTicket({ game: "powerball", numbers: [1, 2, 3] }), /needs 6 numbers/)
  await assert.rejects(() => checkTicket({ game: "uk-lotto", numbers: [1, 2, 3, 4, 5, 6] }), /needs 7 numbers \(6 main \+ 1 bonus ball\)/)
  await assert.rejects(() => checkTicket({ game: "powerball", numbers: [0, 2, 3, 4, 5, 6] }), /between 1 and 99/)
  await assert.rejects(() => checkTicket({ game: "powerball", numbers: [1, 2, 3, 4, 5, 6], draw_date: "2020-01-01" }), /no Powerball draw found for 2020-01-01/)
  await assert.rejects(() => checkTicket({ game: "uk-lotto", numbers: [1, 2, 3, 4, 5, 6, 7], draw_date: "2020-01-01" }), /no UK Lotto draw found for 2020-01-01/)
})

test("caching and HTTP errors are clear", async () => {
  await drawHistory({ game: "uk-lotto", limit: 1 })
  const calls = fetchCalls
  await latestDraw({ game: "uk-lotto" })
  assert.equal(fetchCalls, calls)
  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 503 })
  await assert.rejects(() => latestDraw({ game: "powerball" }), /New York Open Data responded HTTP 503/)
  resetCache()
  globalThis.fetch = async () => new Response("<html>no data here</html>", { status: 200 })
  await assert.rejects(() => latestDraw({ game: "uk-lotto" }), /did not include draw history/)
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
  for (const required of ["list_games", "latest_draw", "draw_history", "check_ticket"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

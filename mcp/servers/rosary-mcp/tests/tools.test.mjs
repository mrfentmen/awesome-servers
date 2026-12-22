import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { dailyMysteries, getMysteries, getPrayer, listPrayers, rosaryGuide } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

test("daily_mysteries follows the usual weekday pattern", () => {
  const monday = dailyMysteries({ date: "2026-12-21" })
  assert.match(monday, /^Mysteries for Monday, 21 December 2026 — Joyful Mysteries/m)
  assert.match(monday, /1\. The Annunciation — Luke 1:26–38/)
  assert.match(monday, /5\. The Finding in the Temple — Luke 2:41–52/)

  assert.match(dailyMysteries({ date: "2026-12-20" }), /Glorious Mysteries/)
  assert.match(dailyMysteries({ date: "2026-12-22" }), /Sorrowful Mysteries/)
  assert.match(dailyMysteries({ date: "2026-12-24" }), /Luminous Mysteries/)
  assert.match(dailyMysteries({ date: "2026-12-26" }), /Joyful Mysteries/)

  assert.throws(() => dailyMysteries({ date: "2026-02-31" }), /not a real calendar day/)
  assert.throws(() => dailyMysteries({ date: "21-12-2026" }), /YYYY-MM-DD/)
  assert.match(dailyMysteries({}), /^Mysteries for /)
})

test("get_mysteries lists each set and validates the name", () => {
  const luminous = getMysteries({ set: "luminous" })
  assert.match(luminous, /^Luminous Mysteries — 5 mysteries/m)
  assert.match(luminous, /The Baptism of Jesus — Matthew 3:13–17/)
  assert.match(luminous, /The Institution of the Eucharist — Luke 22:19–20/)
  assert.match(getMysteries({ set: "Glorious Mysteries" }), /The Resurrection — Matthew 28:1–10/)
  assert.throws(() => getMysteries({ set: "happy" }), /Unknown mystery set/)
})

test("get_prayer returns full prayer text and accepts friendly names", () => {
  assert.match(getPrayer({ name: "Hail Mary" }), /^Hail Mary\n\nHail Mary, full of grace/)
  assert.match(getPrayer({ name: "our father" }), /^Our Father\n\nOur Father, who art in heaven/)
  assert.match(getPrayer({ name: "Salve Regina" }), /^Hail Holy Queen/)
  assert.match(getPrayer({ name: "sign_of_the_cross" }), /In the name of the Father/)
  assert.match(getPrayer({ name: "Fatima" }), /O my Jesus, forgive us our sins/)
  assert.throws(() => getPrayer({ name: "grace before meals" }), /Unknown prayer/)
  assert.throws(() => getPrayer({ name: " " }), /name must not be empty/)
})

test("rosary_guide builds the full rosary for a set or a date", () => {
  const guide = rosaryGuide({ set: "joyful" })
  assert.match(guide, /^Joyful Mysteries — full rosary/m)
  assert.match(guide, /Opening/)
  assert.match(guide, /Apostles' Creed/)
  assert.match(guide, /First Mystery — The Annunciation \(Luke 1:26–38\)/)
  assert.match(guide, /Fifth Mystery — The Finding in the Temple/)
  assert.equal((guide.match(/Ten Hail Marys/g) ?? []).length, 5)
  assert.equal((guide.match(/Fatima Prayer/g) ?? []).length, 5)
  assert.match(guide, /Closing/)
  assert.match(guide, /Hail Holy Queen: Hail, holy Queen/)
  assert.match(rosaryGuide({ date: "2026-12-21" }), /^Joyful Mysteries — full rosary for Monday, 21 December 2026/m)
  assert.throws(() => rosaryGuide({ set: "sad" }), /Unknown mystery set/)
})

test("list_prayers lists prayers and sets with their days", () => {
  const out = listPrayers()
  assert.match(out, /^Rosary prayers/m)
  assert.match(out, /- Hail Mary \(use name "hail mary"\)/)
  assert.match(out, /- joyful: Joyful Mysteries — usual days: Monday, Saturday/)
  assert.match(out, /- luminous: Luminous Mysteries — usual days: Thursday/)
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

test("server boots and registers its 5 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 5)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["daily_mysteries", "get_mysteries", "get_prayer", "rosary_guide", "list_prayers"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

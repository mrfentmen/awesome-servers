import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const TOOLS = ["get_player_count", "get_global_achievements"]

function call(requests) {
  return new Promise((resolve, reject) => {
    const child = spawn("node", ["dist/index.js"], { cwd: root, stdio: ["pipe", "pipe", "pipe"] })
    let buf = ""
    const answers = new Map()
    const timer = setTimeout(() => {
      child.kill()
      reject(new Error("server did not answer within 30s"))
    }, 30000)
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
        if (msg.id !== undefined && msg.id !== null && msg.id !== 0) answers.set(msg.id, msg)
        if (requests.every((_, index) => answers.has(index + 1))) {
          clearTimeout(timer)
          child.kill()
          resolve(answers)
        }
      }
    })
    child.stderr.on("data", () => {})
    child.on("error", reject)
    const send = (value) => child.stdin.write(JSON.stringify(value) + "\n")
    send({
      jsonrpc: "2.0",
      id: 0,
      method: "initialize",
      params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "1.0.0" } },
    })
    setTimeout(() => send({ jsonrpc: "2.0", method: "notifications/initialized" }), 100)
    requests.forEach((request, index) =>
      setTimeout(() => send({ ...request, id: index + 1 }), 150 + index * 40),
    )
  })
}

const toolsList = { jsonrpc: "2.0", method: "tools/list" }
const tool = (name, args) => ({ jsonrpc: "2.0", method: "tools/call", params: { name, arguments: args } })

test("server boots and registers 2 tools", async () => {
  const answers = await call([toolsList])
  assert.ok(answers.get(1).result, "expected a tools/list result")
  const names = new Set(answers.get(1).result.tools.map((item) => item.name))
  for (const required of TOOLS) assert.ok(names.has(required), `missing tool ${required}`)
  assert.equal(names.size, TOOLS.length)
})

test("get_player_count returns a live count for CS2", async () => {
  const answers = await call([tool("get_player_count", { appid: 730 })])
  const result = answers.get(1).result
  assert.notEqual(result.isError, true, result.content[0].text)
  const body = result.content[0].text
  assert.match(body, /^# Steam players right now/m)
  assert.match(body, /- App: 730/)
  assert.match(body, /- Playing now: [\d,]+/)
})

test("get_global_achievements returns live achievement percentages", async () => {
  const answers = await call([tool("get_global_achievements", { appid: 730 })])
  const result = answers.get(1).result
  assert.notEqual(result.isError, true, result.content[0].text)
  const body = result.content[0].text
  assert.match(body, /^# Steam global achievements/m)
  assert.match(body, /- Achievements tracked: \d+/)
  assert.match(body, /1\. \w+ — [\d.]+%/)
})

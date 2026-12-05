import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const TOOLS = ["get_current_players", "get_global_achievements"]

function call(requests) {
  return new Promise((resolve, reject) => {
    const child = spawn("node", ["dist/index.js"], { cwd: root, stdio: ["pipe", "pipe", "pipe"] })
    let buf = ""
    const answers = new Map()
    const timer = setTimeout(() => {
      child.kill()
      reject(new Error("server did not answer within 25s"))
    }, 25000)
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
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "test", version: "1.0.0" },
      },
    })
    setTimeout(() => send({ jsonrpc: "2.0", method: "notifications/initialized" }), 100)
    requests.forEach((request, index) =>
      setTimeout(() => send({ ...request, id: index + 1 }), 150 + index * 40),
    )
  })
}

const toolsList = { jsonrpc: "2.0", method: "tools/list" }

test("server boots and registers 2 tools", async () => {
  const answers = await call([toolsList])
  assert.ok(answers.get(1).result, "expected a tools/list result")
  const names = new Set(answers.get(1).result.tools.map((item) => item.name))
  for (const required of TOOLS) assert.ok(names.has(required), `missing tool ${required}`)
  assert.equal(names.size, TOOLS.length)
})

test("get_current_players returns a formatted count for Dota 2", async () => {
  const answers = await call([
    {
      jsonrpc: "2.0",
      method: "tools/call",
      params: { name: "get_current_players", arguments: { appid: "570" } },
    },
  ])
  const result = answers.get(1).result
  assert.notEqual(result.isError, true, result.content[0].text)
  const body = result.content[0].text
  assert.match(body, /^# Current players for app 570/m)
  assert.match(body, /[\d,]+ players right now\./)
})

test("get_global_achievements lists rarest achievements", async () => {
  const answers = await call([
    {
      jsonrpc: "2.0",
      method: "tools/call",
      params: { name: "get_global_achievements", arguments: { appid: "730", top: 5 } },
    },
  ])
  const result = answers.get(1).result
  assert.notEqual(result.isError, true, result.content[0].text)
  const body = result.content[0].text
  assert.match(body, /^# Global achievements for app 730/m)
  if (body.includes("does not publish")) return
  assert.match(body, /^1\. .+ — \d+\.\d% of players$/m)
})

test("a bad app id reports a clear error", async () => {
  const answers = await call([
    {
      jsonrpc: "2.0",
      method: "tools/call",
      params: { name: "get_current_players", arguments: { appid: "not-an-app" } },
    },
  ])
  assert.match(answers.get(1).result.content[0].text, /Error: not a Steam app id/)
})

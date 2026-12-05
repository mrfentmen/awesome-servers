import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const TOOLS = ["search_games", "get_game", "get_leaderboard"]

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

test("server boots and registers 3 tools", async () => {
  const answers = await call([toolsList])
  assert.ok(answers.get(1).result, "expected a tools/list result")
  const names = new Set(answers.get(1).result.tools.map((item) => item.name))
  for (const required of TOOLS) assert.ok(names.has(required), `missing tool ${required}`)
  assert.equal(names.size, TOOLS.length)
})

test("search_games finds Super Mario 64", async () => {
  const answers = await call([
    {
      jsonrpc: "2.0",
      method: "tools/call",
      params: { name: "search_games", arguments: { name: "Super Mario 64", limit: 3 } },
    },
  ])
  const result = answers.get(1).result
  assert.notEqual(result.isError, true, result.content[0].text)
  const body = result.content[0].text
  assert.match(body, /^# Speedrun games: Super Mario 64/m)
  assert.match(body, /Super Mario 64 \(o1y9wo6q\)/)
})

test("get_game lists its categories", async () => {
  const answers = await call([
    {
      jsonrpc: "2.0",
      method: "tools/call",
      params: { name: "get_game", arguments: { id: "o1y9wo6q" } },
    },
  ])
  const result = answers.get(1).result
  assert.notEqual(result.isError, true, result.content[0].text)
  const body = result.content[0].text
  assert.match(body, /^# Super Mario 64 \(o1y9wo6q\)/m)
  assert.match(body, /- Categories: .+\([a-z0-9]+\)/)
})

test("get_leaderboard returns a top run list", async () => {
  const answers = await call([
    {
      jsonrpc: "2.0",
      method: "tools/call",
      params: { name: "get_leaderboard", arguments: { game: "o1y9wo6q", category: "wkpoo02r", top: 3 } },
    },
  ])
  const result = answers.get(1).result
  assert.notEqual(result.isError, true, result.content[0].text)
  assert.match(result.content[0].text, /^# Leaderboard o1y9wo6q \/ wkpoo02r/m)
  assert.match(result.content[0].text, /^1\. .+ — [\d:]+/m)
})

test("an unknown game id reports a clear error", async () => {
  const answers = await call([
    {
      jsonrpc: "2.0",
      method: "tools/call",
      params: { name: "get_game", arguments: { id: "not-a-real-game-id" } },
    },
  ])
  assert.match(answers.get(1).result.content[0].text, /Error: /)
})

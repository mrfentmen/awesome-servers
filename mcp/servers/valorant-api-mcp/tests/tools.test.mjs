import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const TOOLS = ["get_agents", "get_maps", "get_weapons", "get_ranks"]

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

function toolCall(name, args) {
  return { jsonrpc: "2.0", method: "tools/call", params: { name, arguments: args } }
}

test("server boots and registers 4 tools", async () => {
  const answers = await call([toolsList])
  assert.ok(answers.get(1).result, "expected a tools/list result")
  const names = new Set(answers.get(1).result.tools.map((item) => item.name))
  for (const required of TOOLS) assert.ok(names.has(required), `missing tool ${required}`)
  assert.equal(names.size, TOOLS.length)
})

test("get_agents lists Jett", async () => {
  const answers = await call([toolCall("get_agents", {})])
  const result = answers.get(1).result
  assert.notEqual(result.isError, true, result.content[0].text)
  assert.match(result.content[0].text, /^# Valorant agents/m)
  assert.match(result.content[0].text, /Jett — Duelist/)
})

test("get_maps lists Ascent", async () => {
  const answers = await call([toolCall("get_maps", {})])
  assert.match(answers.get(1).result.content[0].text, /^# Valorant maps\n\n1\. /m)
  assert.match(answers.get(1).result.content[0].text, /Ascent/)
})

test("get_weapons lists Vandal with its price", async () => {
  const answers = await call([toolCall("get_weapons", {})])
  assert.match(answers.get(1).result.content[0].text, /Vandal — 2900 credits/)
})

test("get_ranks goes UNRANKED then Iron 1", async () => {
  const answers = await call([toolCall("get_ranks", {})])
  assert.match(answers.get(1).result.content[0].text, /^# Valorant ranks/m)
  assert.match(answers.get(1).result.content[0].text, /^1\. UNRANKED$/m)
  assert.match(answers.get(1).result.content[0].text, /^2\. IRON 1$/m)
})

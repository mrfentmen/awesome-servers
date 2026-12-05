import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const TOOLS = ["get_pokemon", "get_move", "get_ability"]

function call(requests) {
  return new Promise((resolve, reject) => {
    const child = spawn("node", ["dist/index.js"], { cwd: root, stdio: ["pipe", "pipe", "pipe"] })
    let buf = ""
    const answers = new Map()
    const timer = setTimeout(() => {
      child.kill()
      reject(new Error("server did not answer within 40s"))
    }, 40000)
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

test("server boots and registers 3 tools", async () => {
  const answers = await call([toolsList])
  assert.ok(answers.get(1).result, "expected a tools/list result")
  const names = new Set(answers.get(1).result.tools.map((item) => item.name))
  for (const required of TOOLS) assert.ok(names.has(required), `missing tool ${required}`)
  assert.equal(names.size, TOOLS.length)
})

test("get_pokemon returns live Pikachu data", async () => {
  const answers = await call([tool("get_pokemon", { name: "pikachu" })])
  const result = answers.get(1).result
  assert.notEqual(result.isError, true, result.content[0].text)
  const body = result.content[0].text
  assert.match(body, /^# Pikachu/m)
  assert.match(body, /- National dex: #25/)
  assert.match(body, /- Type: electric/)
  assert.match(body, /- Abilities: Static/)
})

test("get_move returns live Thunderbolt data", async () => {
  const answers = await call([tool("get_move", { name: "thunderbolt" })])
  const result = answers.get(1).result
  assert.notEqual(result.isError, true, result.content[0].text)
  const body = result.content[0].text
  assert.match(body, /^# Thunderbolt/m)
  assert.match(body, /- Type: Electric/)
  assert.match(body, /- Power: 90/)
})

test("get_ability returns live Static data", async () => {
  const answers = await call([tool("get_ability", { name: "static" })])
  const result = answers.get(1).result
  assert.notEqual(result.isError, true, result.content[0].text)
  const body = result.content[0].text
  assert.match(body, /^# Static/m)
  assert.match(body, /- Effect: .+/)
})

test("unknown pokemon returns a clear error", async () => {
  const answers = await call([tool("get_pokemon", { name: "not-a-real-pokemon" })])
  const text = answers.get(1).result.content[0].text
  assert.match(text, /^Error: PokeAPI has no entry/)
})

import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const TOOLS = [
  "search_games",
  "get_sections",
  "get_section",
  "get_page",
  "get_links",
  "get_categories",
]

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

test("server boots and registers 6 tools", async () => {
  const answers = await call([toolsList])
  const listed = answers.get(1)
  assert.ok(listed.result, "expected a tools/list result")
  const names = new Set(listed.result.tools.map((item) => item.name))
  for (const required of TOOLS) assert.ok(names.has(required), `missing tool ${required}`)
  assert.equal(names.size, TOOLS.length)
})

test("every tool has a description and a schema", async () => {
  const answers = await call([toolsList])
  for (const item of answers.get(1).result.tools) {
    assert.ok(item.description.length > 10, `${item.name} needs a real description`)
    assert.equal(typeof item.inputSchema, "object", `${item.name} needs an input schema`)
  }
})

test("search_games finds a real game", async () => {
  const answers = await call([
    {
      jsonrpc: "2.0",
      method: "tools/call",
      params: { name: "search_games", arguments: { query: "Hades", limit: 5 } },
    },
  ])
  const result = answers.get(1).result
  assert.notEqual(result.isError, true, result.content[0].text)
  assert.match(result.content[0].text, /Hades/)
})

test("get_sections returns the page outline", async () => {
  const answers = await call([
    {
      jsonrpc: "2.0",
      method: "tools/call",
      params: { name: "get_sections", arguments: { title: "Hades II" } },
    },
  ])
  const result = answers.get(1).result
  assert.notEqual(result.isError, true, result.content[0].text)
  assert.match(result.content[0].text, /Availability/)
})

test("get_section reads configuration markup", async () => {
  const answers = await call([
    {
      jsonrpc: "2.0",
      method: "tools/call",
      params: { name: "get_sections", arguments: { title: "Hades II" } },
    },
  ])
  const outline = answers.get(1).result.content[0].text
  const match = outline.match(/^\s*(\d+)\.\s*Configuration file/m)
  assert.ok(match, "expected a Configuration section in the outline")
  const index = match[1]
  const read = await call([
    {
      jsonrpc: "2.0",
      method: "tools/call",
      params: { name: "get_section", arguments: { title: "Hades II", index } },
    },
  ])
  const text = read.get(1).result.content[0].text
  assert.notEqual(read.get(1).result.isError, true, text)
  assert.ok(text.length > 50, "expected real section markup")
})

test("a missing page reports a clear error", async () => {
  const answers = await call([
    {
      jsonrpc: "2.0",
      method: "tools/call",
      params: { name: "get_sections", arguments: { title: "This Page Does Not Exist 12345" } },
    },
  ])
  const text = answers.get(1).result.content[0].text
  assert.match(text, /Error:/)
})

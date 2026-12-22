import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getSection, listBooks, listScriptures, listSections, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const RAMAYANA_LINKS = {
  parse: {
    links: [
      { "*": "The Ramayana/Invocation" },
      { "*": "The Ramayana/Book I/Canto I: Nárad" },
      { "*": "The Ramayana/Book I/Canto II: Brahmá's Visit" },
      { "*": "The Ramayana/Book II/Canto I: The Scene" },
      { "*": "Author:Valmiki" },
    ],
  },
}

const MAHABHARATA_LINKS = {
  parse: {
    links: [
      { "*": "The Mahabharata/Book 1: Adi Parva" },
      { "*": "The Mahabharata/Book 2: Sabha Parva" },
      { "*": "The Mahabharata/Book 1: Adi Parva/Section 1" },
      { "*": "The Mahabharata/Book 1: Adi Parva/Section 2" },
      { "*": "Portal:Hinduism" },
    ],
  },
}

const MAHA_BOOK1_LINKS = {
  parse: {
    links: [
      { "*": "The Mahabharata/Book 1: Adi Parva/Section 1" },
      { "*": "The Mahabharata/Book 1: Adi Parva/Section 2" },
      { "*": "The Mahabharata/Book 1: Adi Parva/Section 3" },
      { "*": "The Mahabharata/Book 2: Sabha Parva" },
    ],
  },
}

const RAM_CANTO_HTML = `<style>.x{}</style><div class="wst-header"><span>The Ramayana header</span></div><div class="ws-noexport" id="ws-data"><span>header data</span></div></div><div class="ws-poem ws-poem-hi"><div class="ws-poem-stanza"><span class="ws-poem-line">OM.<sup class="reference"><a>[2]</a></sup><span class="ws-poem-break"><br /></span></span><span class="ws-poem-line">To sainted Nárad, prince of those<br /></span><span class="ws-poem-line">Whose lore in words &amp; wisdom flows.<br /></span></div></div><!-- footer --><div class="licenseContainer">Licence text</div>`

const MAHA_SECTION_HTML = `<div class="ws-noexport" id="ws-data"><span>header data</span></div></div><p>Calcutta edition</p><p>Introduction — Section I</p><p>Om! Having bowed down to Narayana.</p>`

const RAM_MOCK = { parse: { text: { "*": RAM_CANTO_HTML } } }
const MAHA_MOCK = { parse: { text: { "*": MAHA_SECTION_HTML } } }

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = new URL(String(rawUrl))
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    const action = u.searchParams.get("action")
    const page = u.searchParams.get("page") ?? ""
    const prop = u.searchParams.get("prop")
    if (action === "parse" && prop === "links" && page === "The Ramayana") return json(RAMAYANA_LINKS)
    if (action === "parse" && prop === "links" && page === "The Mahabharata") return json(MAHABHARATA_LINKS)
    if (action === "parse" && prop === "links" && page === "The Mahabharata/Book 1: Adi Parva") return json(MAHA_BOOK1_LINKS)
    if (action === "parse" && prop === "links" && page === "The Mahabharata/Book 2: Sabha Parva") return json({ parse: { links: [] } })
    if (action === "parse" && prop === "text" && page === "The Ramayana/Book I/Canto I: Nárad") return json(RAM_MOCK)
    if (action === "parse" && prop === "text" && page === "The Mahabharata/Book 1: Adi Parva/Section 1") return json(MAHA_MOCK)
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_scriptures names both epics and translators", () => {
  const out = listScriptures()
  assert.match(out, /^Hindu epics on Wikisource — English translations/m)
  assert.match(out, /ramayana — Ramayana/)
  assert.match(out, /Ralph T\. H\. Griffith/)
  assert.match(out, /mahabharata — Mahabharata/)
  assert.match(out, /Kisari Mohan Ganguli/)
})

test("list_books lists Ramayana and Mahabharata books", async () => {
  const ram = await listBooks({ scripture: "ramayana" })
  assert.match(ram, /^Ramayana — Valmiki, translated by Ralph T\. H\. Griffith \(2 books available on Wikisource\)/m)
  assert.match(ram, /1 — Bāla Kāṇḍa \(Book I\) — 2 cantos/)
  assert.match(ram, /2 — Ayodhyā Kāṇḍa \(Book II\) — 1 cantos/)
  const maha = await listBooks({ scripture: "mahabharata" })
  assert.match(maha, /^Mahabharata — Vyasa, translated by Kisari Mohan Ganguli \(2 books\)/m)
  assert.match(maha, /^1 — Adi Parva$/m)
  assert.match(maha, /^2 — Sabha Parva$/m)
  await assert.rejects(() => listBooks({ scripture: "bible" }), /Unknown scripture/)
})

test("list_sections lists cantos and sections", async () => {
  const ram = await listSections({ scripture: "ramayana", book: 1 })
  assert.match(ram, /^The Ramayana, Book 1: Bāla Kāṇḍa \(Book I\) — 2 cantos$/m)
  assert.match(ram, /^1 — Nárad$/m)
  assert.match(ram, /^2 — Brahmá's Visit$/m)
  await assert.rejects(() => listSections({ scripture: "ramayana", book: 3 }), /between 1 and 2 for the Ramayana/)
  const maha = await listSections({ scripture: "mahabharata", book: 1 })
  assert.match(maha, /^The Mahabharata, Book 1: Adi Parva — 3 sections$/m)
  assert.match(maha, /^3 — Section 3$/m)
  await assert.rejects(() => listSections({ scripture: "mahabharata", book: 2 }), /no sections for Mahabharata book 2/)
  await assert.rejects(() => listSections({ scripture: "mahabharata", book: 5 }), /between 1 and 2 for the Mahabharata/)
  await assert.rejects(() => listSections({ scripture: "ramayana", book: 0 }), /positive integer/)
})

test("get_section reads and cleans Wikisource text", async () => {
  const ram = await getSection({ scripture: "ramayana", book: 1, section: 1 })
  assert.match(ram, /^# The Ramayana — Book 1 \(Bāla Kāṇḍa\), Canto 1: Nárad$/m)
  assert.match(ram, /Translation: Ralph T\. H\. Griffith \(Wikisource\)/)
  assert.match(ram, /Source: https:\/\/en\.wikisource\.org\/wiki\/The_Ramayana\/Book_I\/Canto_I:_N%C3%A1rad/)
  assert.match(ram, /OM\.\nTo sainted Nárad, prince of those\nWhose lore in words & wisdom flows\./)
  assert.doesNotMatch(ram, /header data|Licence text|\[2\]|wst-header/)
  const maha = await getSection({ scripture: "mahabharata", book: 1, section: 1 })
  assert.match(maha, /^# The Mahabharata — Book 1: Adi Parva, Section 1$/m)
  assert.match(maha, /Translation: Kisari Mohan Ganguli \(Wikisource\)/)
  assert.match(maha, /Calcutta edition\n\nIntroduction — Section I\n\nOm! Having bowed down to Narayana\./)
  await assert.rejects(() => getSection({ scripture: "ramayana", book: 1, section: 9 }), /canto must be between 1 and 2/)
  await assert.rejects(() => getSection({ scripture: "mahabharata", book: 1, section: 9 }), /section must be between 1 and 3/)
  await assert.rejects(() => getSection({ scripture: "mahabharata", book: 2, section: 1 }), /section must be between 1 and 0/)
  await assert.rejects(() => getSection({ scripture: "ramayana", book: 1, section: 0 }), /positive integer/)
})

test("caching and HTTP errors are clear", async () => {
  const first = await getSection({ scripture: "ramayana", book: 1, section: 1 })
  const before = fetchCalls
  const second = await getSection({ scripture: "ramayana", book: 1, section: 1 })
  assert.equal(fetchCalls, before)
  assert.equal(first, second)
  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 500 })
  await assert.rejects(() => listBooks({ scripture: "ramayana" }), /Wikisource responded HTTP 500/)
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
  for (const required of ["list_scriptures", "list_books", "list_sections", "get_section"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

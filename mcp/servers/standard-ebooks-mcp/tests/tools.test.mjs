import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getEbook, latestReleases, parseAtomFeed, parseEbookPage, parseSearch, searchEbooks } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const FEED = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<id>https://standardebooks.org/feeds/atom/new-releases</id>
<title>Standard Ebooks - New Releases</title>
<entry>
  <id>https://standardebooks.org/ebooks/j-j-connington/nemesis-at-raynham-parva</id>
  <title>Nemesis at Raynham Parva</title>
  <author><name>J. J. Connington</name><uri>https://standardebooks.org/ebooks/j-j-connington</uri></author>
  <published>2026-12-20T22:47:46Z</published>
  <updated>2026-12-20T22:47:48Z</updated>
  <summary type="text">A recently retired chief constable is drawn into an investigation.</summary>
</entry>
<entry>
  <id>https://standardebooks.org/ebooks/jules-verne/robur-the-conqueror/sampson-low-marston-searle-rivington</id>
  <title>Robur the Conqueror</title>
  <author><name>Jules Verne</name></author>
  <published>2026-12-10T10:00:00Z</published>
  <summary type="text">A domineering inventor kidnaps members of a balloonist club.</summary>
</entry>
</feed>`

const SEARCH = `<html><body><ol class="ebooks-list grid">
<li typeof="schema:Book" about="/ebooks/jules-verne/robur-the-conqueror/sampson-low-marston-searle-rivington">
  <div class="thumbnail-container"><a href="/ebooks/jules-verne/robur-the-conqueror/sampson-low-marston-searle-rivington"><img src="/c.jpg"/></a></div>
  <p><a href="/ebooks/jules-verne/robur-the-conqueror/sampson-low-marston-searle-rivington"><span property="schema:name">Robur the Conqueror</span></a></p>
  <p class="author" typeof="schema:Person" property="schema:author" resource="/ebooks/jules-verne"><a href="https://standardebooks.org/ebooks/jules-verne"><span property="schema:name">Jules Verne</span></a></p>
</li>
<li typeof="schema:Book" about="/ebooks/jules-verne/the-giant-raft/w-j-gordon">
  <p><a href="/ebooks/jules-verne/the-giant-raft/w-j-gordon"><span property="schema:name">The Giant Raft</span></a></p>
  <p class="author" typeof="schema:Person" property="schema:author"><a href="/ebooks/jules-verne"><span property="schema:name">Jules Verne</span></a></p>
</li>
</ol></body></html>`

const PAGE = `<html><head>
<title>Robur the Conqueror, by Jules Verne - Free ebook download - Standard Ebooks</title>
<meta content="Free epub ebook download of the Standard Ebooks edition of Robur the Conqueror: A domineering inventor kidnaps members of a balloonist club." name="description"/>
</head><body>
<h1 property="schema:name">Robur the Conqueror</h1>
<p class="author" property="schema:author" typeof="schema:Person" href="/ebooks/jules-verne" resource="/ebooks/jules-verne"><span property="schema:name">Jules Verne</span></p>
<a href="/subjects/adventure">Adventure</a> <a href="/subjects/science-fiction">Science Fiction</a>
<a href="/ebooks/jules-verne/robur-the-conqueror/sampson-low-marston-searle-rivington/downloads/jules-verne_robur-the-conqueror_sampson-low-marston-searle-rivington.epub">EPUB</a>
<a href="/ebooks/jules-verne/robur-the-conqueror/sampson-low-marston-searle-rivington/downloads/jules-verne_robur-the-conqueror_sampson-low-marston-searle-rivington.epub">EPUB again</a>
<a href="/ebooks/jules-verne/robur-the-conqueror/sampson-low-marston-searle-rivington/downloads/jules-verne_robur-the-conqueror_sampson-low-marston-searle-rivington_advanced.epub">Advanced</a>
<a href="/ebooks/jules-verne/robur-the-conqueror/sampson-low-marston-searle-rivington/downloads/jules-verne_robur-the-conqueror_sampson-low-marston-searle-rivington.azw3">AZW3</a>
</body></html>`

let lastUrl = ""
function stubFetch(body, status = 200) {
  lastUrl = ""
  globalThis.fetch = async (url) => {
    lastUrl = String(url)
    return new Response(body, { status, headers: { "content-type": "text/html" } })
  }
}

test("parseAtomFeed reads title, author, url and date", () => {
  const entries = parseAtomFeed(FEED)
  assert.equal(entries.length, 2)
  assert.equal(entries[0].title, "Nemesis at Raynham Parva")
  assert.equal(entries[0].author, "J. J. Connington")
  assert.equal(entries[0].url, "https://standardebooks.org/ebooks/j-j-connington/nemesis-at-raynham-parva")
  assert.equal(entries[0].published, "2026-12-20T22:47:46Z")
  assert.throws(() => parseAtomFeed("<html></html>"), /did not return Atom XML/)
})

test("parseSearch and parseEbookPage read the HTML pages", () => {
  const hits = parseSearch(SEARCH)
  assert.equal(hits.length, 2)
  assert.equal(hits[0].title, "Robur the Conqueror")
  assert.equal(hits[0].author, "Jules Verne")
  assert.equal(hits[0].path, "/ebooks/jules-verne/robur-the-conqueror/sampson-low-marston-searle-rivington")
  assert.equal(hits[1].title, "The Giant Raft")

  const page = parseEbookPage(PAGE)
  assert.equal(page.title, "Robur the Conqueror")
  assert.deepEqual(page.authors, ["Jules Verne"])
  assert.deepEqual(page.subjects, ["adventure", "science-fiction"])
  assert.match(page.description, /^Free epub ebook download of the Standard Ebooks edition/)
  assert.deepEqual(page.downloads, [
    { label: "EPUB", url: "https://standardebooks.org/ebooks/jules-verne/robur-the-conqueror/sampson-low-marston-searle-rivington/downloads/jules-verne_robur-the-conqueror_sampson-low-marston-searle-rivington.epub" },
    { label: "EPUB (advanced)", url: "https://standardebooks.org/ebooks/jules-verne/robur-the-conqueror/sampson-low-marston-searle-rivington/downloads/jules-verne_robur-the-conqueror_sampson-low-marston-searle-rivington_advanced.epub" },
    { label: "AZW3", url: "https://standardebooks.org/ebooks/jules-verne/robur-the-conqueror/sampson-low-marston-searle-rivington/downloads/jules-verne_robur-the-conqueror_sampson-low-marston-searle-rivington.azw3" },
  ])
  assert.throws(() => parseEbookPage("<html><body>Not found</body></html>"), /no ebook details/)
})

test("latestReleases formats the feed and applies limit", async () => {
  stubFetch(FEED)
  const out = await latestReleases(1)
  assert.equal(lastUrl, "https://standardebooks.org/feeds/atom/new-releases")
  assert.match(out, /^Standard Ebooks — new releases \(showing 1 of 2\)$/m)
  assert.match(out, /^- 2026-12-20: Nemesis at Raynham Parva — J\. J\. Connington — https:\/\/standardebooks\.org\/ebooks\/j-j-connington\/nemesis-at-raynham-parva$/m)
  await assert.rejects(() => latestReleases(0), /limit must be an integer from 1 to 50/)
})

test("searchEbooks formats hits and handles empty results", async () => {
  stubFetch(SEARCH)
  const out = await searchEbooks("verne", 5)
  assert.equal(lastUrl, "https://standardebooks.org/ebooks?query=verne")
  assert.match(out, /^Standard Ebooks — search "verne" \(showing 2 of 2\)$/m)
  assert.match(out, /^- Robur the Conqueror — Jules Verne — https:\/\/standardebooks\.org\/ebooks\/jules-verne\/robur-the-conqueror\/sampson-low-marston-searle-rivington$/m)

  stubFetch('<html><body><ol class="ebooks-list grid"></ol></body></html>')
  const none = await searchEbooks("zzzz", 5)
  assert.equal(none, 'Standard Ebooks — search "zzzz" (0 results)\nNo ebooks found.')
  await assert.rejects(() => searchEbooks(""), /query must be 1 to 100 characters/)
})

test("getEbook validates paths and formats downloads", async () => {
  stubFetch(PAGE)
  const out = await getEbook("https://standardebooks.org/ebooks/jules-verne/robur-the-conqueror/sampson-low-marston-searle-rivington/")
  assert.equal(lastUrl, "https://standardebooks.org/ebooks/jules-verne/robur-the-conqueror/sampson-low-marston-searle-rivington")
  assert.match(out, /^Standard Ebooks — Robur the Conqueror$/m)
  assert.match(out, /^Authors: Jules Verne$/m)
  assert.match(out, /^Subjects: adventure, science-fiction$/m)
  assert.match(out, /^- EPUB: https:\/\/standardebooks\.org\/ebooks\/jules-verne\/robur-the-conqueror\/sampson-low-marston-searle-rivington\/downloads\/jules-verne_robur-the-conqueror_sampson-low-marston-searle-rivington\.epub$/m)
  await assert.rejects(() => getEbook("/about"), /path must look like \/ebooks\//)
  await assert.rejects(() => getEbook("/ebooks/BAD PATH"), /path must look like \/ebooks\//)
})

test("HTTP errors are clear", async () => {
  stubFetch("missing", 404)
  await assert.rejects(() => getEbook("/ebooks/a-b/c-d"), /Standard Ebooks responded HTTP 404/)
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
  for (const required of ["latest_releases", "search_ebooks", "get_ebook"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

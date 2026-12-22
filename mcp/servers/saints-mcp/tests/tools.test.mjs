import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { feastDays, getSaint, resetCache, saintOfTheDay, saintsOn, searchSaints } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const SOFD = `<html><body>
<h1 class="page-title">Saint of the Day for Monday, December 21st, 2026</h1>
<div id="saintsSofd">
	<a href="/saints/saint.php?saint_id=93"><img title="St. Peter Canisius"></a>
	<h3><a href="/saints/saint.php?saint_id=93">St. Peter Canisius</a></h3>
	In 1565, the Vatican was looking for a secret agent. ... <a href="/saints/saint.php?saint_id=93">continue reading</a>
	<h3>More Saints of the Day</h3>
	<div class="row">
		<a href="/saints/saint.php?saint_id=93" class="list-group-item">St. Peter Canisius</a>
		<a href="/saints/saint.php?saint_id=1187" class="list-group-item">Bl. Adrian</a>
		<a href="/saints/saint.php?saint_id=1358" class="list-group-item">St. Anastasius XII</a>
	</div>
	<h3>Tomorrow's Saint</h3>
	<a href="/saints/saint.php?saint_id=2657">St. Chaeromon</a>
</div>
</body></html>`

const SAINT_93 = `<html><head><title>St. Peter Canisius - Saints &amp; Angels - Catholic Online</title></head><body>
<h1>St. Peter Canisius</h1>
<div id="saintContent">In 1565, the Vatican was looking for a secret agent. They gave him a cover as official &quot;visitor&quot; of Jesuit foundations. <br>He died in 1597.</div>
<div id="saintWiki">wiki links</div>
</body></html>`

const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<item>
  <title>Most Holy Mary, Mother of God - 1 January</title>
  <link>https://www.vaticannews.va/en/saints/01/01/most-holy-mary--mother-of-god.html</link>
  <description><![CDATA[The Council of Ephesus in 431 confirmed a truth very dear to the Christian people: Mary is the true Mother of God.]]></description>
</item>
<item>
  <title>St. Peter Canisius, Priest and Doctor of the Church - 21 December</title>
  <link>https://www.vaticannews.va/en/saints/12/21/st--peter-canisius.html</link>
  <description><![CDATA[Peter Canisius was a Jesuit who worked in Germany and wrote a famous catechism.]]></description>
</item>
<item>
  <title>St. Patrick, Bishop - 17 March</title>
  <link>https://www.vaticannews.va/en/saints/03/17/st--patrick.html</link>
  <description><![CDATA[Apostle of Ireland.]]></description>
</item>
</channel></rss>`

const FEAST_DEC = `<html><body>
<a name="2026-12-20"></a>
<div class="list-group-item">
  <div class="row">
    <div class="col-md-2"><h4>December</h4><h2>20</h2></div>
    <div class="col-md-5">
      <a href="/saints/saint.php?saint_id=1">St. Example</a><br>
      <a href="/saints/saint.php?saint_id=2">Bl. Sample</a><br>
    </div>
  </div>
</div>
<a name="2026-12-21"></a>
<div class="list-group-item">
  <div class="row">
    <div class="col-md-2"><h4>December</h4><h2>21</h2></div>
    <div class="col-md-5">
      <a href="/saints/saint.php?saint_id=1187">Bl. Adrian</a><br>
      <a href="/saints/saint.php?saint_id=93">St. Peter Canisius</a><br>
    </div>
  </div>
</div>
</body></html>`

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const html = (body, status = 200) => new Response(body, { status, headers: { "content-type": "text/html" } })
    if (u.includes("saints.rss.xml")) return new Response(RSS, { status: 200, headers: { "content-type": "application/rss+xml" } })
    if (u.includes("sofd.php")) return html(SOFD)
    if (u.includes("f_day/dec.php")) return html(FEAST_DEC)
    if (u.includes("f_day/mar.php")) return html("<html><body>no days</body></html>")
    if (u.includes("saint_id=93")) return html(SAINT_93)
    if (u.includes("saint_id=")) return html(`<html><body><h1>St. Unknown</h1><div id="saintContent">A short life of the saint.</div></body></html>`)
    return html("not found", 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("saint_of_the_day shows date, name, decoded biography, other saints and link", async () => {
  const out = await saintOfTheDay({ date: "2026-12-21" })
  assert.match(out, /^Saint of the Day — Monday, 21 December 2026/m)
  assert.match(out, /^St\. Peter Canisius$/m)
  assert.match(out, /Link: https:\/\/www\.catholic\.org\/saints\/saint\.php\?saint_id=93/)
  assert.match(out, /official "visitor" of Jesuit foundations\./)
  assert.match(out, /Also on this day: Bl\. Adrian · St\. Anastasius XII/)
  assert.doesNotMatch(out, /St\. Chaeromon/)
})

test("saints_on lists the day's saints with ids", async () => {
  const out = await saintsOn({ month: 12, day: 21 })
  assert.match(out, /^Saints for 21 December — 3/m)
  assert.match(out, /- St\. Peter Canisius \(id 93\)/)
  assert.match(out, /- Bl\. Adrian \(id 1187\)/)
  assert.match(out, /Use get_saint with an id/)
  await assert.rejects(() => saintsOn({ month: 13, day: 1 }), /month must be/)
  await assert.rejects(() => saintsOn({ month: 2, day: 30 }), /day must be an integer between 1 and 29/)
})

test("get_saint returns a biography and validates the id", async () => {
  const out = await getSaint({ saintId: 93 })
  assert.match(out, /^St\. Peter Canisius$/m)
  assert.match(out, /In 1565, the Vatican was looking for a secret agent\./)
  assert.doesNotMatch(out, /wiki links/)
  const other = await getSaint({ saintId: 5 })
  assert.match(other, /A short life of the saint\./)
  await assert.rejects(() => getSaint({ saintId: 0 }), /between 1 and 1000000/)
})

test("search_saints matches names and summaries in the Vatican News index", async () => {
  const byName = await searchSaints({ query: "canisius" })
  assert.match(byName, /^Saints matching "canisius" — 1 found/m)
  assert.match(byName, /1\. St\. Peter Canisius, Priest and Doctor of the Church \(feast day: 21 December\)/)
  assert.match(byName, /Peter Canisius was a Jesuit/)
  assert.match(byName, /https:\/\/www\.vaticannews\.va\/en\/saints\/12\/21\/st--peter-canisius\.html/)

  const byWord = await searchSaints({ query: "Ireland" })
  assert.match(byWord, /St\. Patrick, Bishop \(feast day: 17 March\)/)
  const none = await searchSaints({ query: "zzzznothing" })
  assert.match(none, /No saints match "zzzznothing" in the Vatican News saints index \(3 entries\)\./)
  await assert.rejects(() => searchSaints({ query: "a" }), /at least 2 characters/)

  const before = fetchCalls
  await searchSaints({ query: "mary" })
  assert.equal(fetchCalls, before)
})

test("feast_days lists each day of the month with names and ids", async () => {
  const out = await feastDays({ month: 12 })
  assert.match(out, /^Feast days in December — 2 days, 4 saints/m)
  assert.match(out, /- 20 December: St\. Example \(1\), Bl\. Sample \(2\)/)
  assert.match(out, /- 21 December: Bl\. Adrian \(1187\), St\. Peter Canisius \(93\)/)
  const empty = await feastDays({ month: 3 })
  assert.match(empty, /No feast days were found for March/)
  await assert.rejects(() => feastDays({ month: 0 }), /month must be/)
})

test("date validation, caching and HTTP errors are clear", async () => {
  await assert.rejects(() => saintOfTheDay({ date: "2026-02-31" }), /not a real calendar day/)
  await assert.rejects(() => saintOfTheDay({ date: "21-12-2026" }), /YYYY-MM-DD/)

  const out = await saintOfTheDay({ date: "2026-12-21" })
  const before = fetchCalls
  await saintOfTheDay({ date: "2026-12-21" })
  assert.equal(fetchCalls, before)
  assert.match(out, /St\. Peter Canisius/)

  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 503 })
  await assert.rejects(() => saintsOn({ month: 12, day: 21 }), /Catholic Online responded HTTP 503/)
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
  for (const required of ["saint_of_the_day", "saints_on", "get_saint", "search_saints", "feast_days"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

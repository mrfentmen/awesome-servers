import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { decodeEntities, getArticle, latestNews, newsByCategory, newsTopics, parseFeed, searchNews, stripHtml, vaticanNews } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

function rnsItem({ title, link, date, author, cats = [], desc, content }) {
  return `<item>
    <title>${title}</title>
    <link>${link}</link>
    <dc:creator><![CDATA[${author}]]></dc:creator>
    <pubDate>${date}</pubDate>
    ${cats.map((c) => `<category><![CDATA[${c}]]></category>`).join("\n")}
    <description><![CDATA[${desc}]]></description>
    ${content ? `<content:encoded><![CDATA[${content}]]></content:encoded>` : ""}
  </item>`
}

const MAIN_FEED = `<?xml version="1.0"?><rss version="2.0"><channel><title>RNS</title>
${rnsItem({
  title: "&#8216;Never Vance&#8217; chants and a rift over Israel",
  link: "https://religionnews.com/2026/12/21/amfest/",
  date: "Mon, 21 Dec 2026 23:49:35 +0000",
  author: "Amanda Koehn",
  cats: ["Christianity", "Islam", "Politics", "News"],
  desc: "<![CDATA[(RNS) — The annual conference exposed rifts.]]>",
  content: "<![CDATA[<p>Get RNS’s thoughtful, essential religion reporting every morning. Sign up for free!</p><p>(RNS) — The annual conference exposed rifts in the base.</p><p>Second paragraph &amp; more.</p>]]>",
})}
${rnsItem({
  title: "Media Assets for &#8220;Pope Leo begins to put his own imprint&#8221;",
  link: "https://religionnews.com/media-assets/",
  date: "Mon, 21 Dec 2026 22:00:00 +0000",
  author: "RNS",
  cats: ["News"],
  desc: "Press kit",
})}
${rnsItem({
  title: "Muslim groups oppose confirmation of ambassador",
  link: "https://religionnews.com/2026/12/21/ambassador/",
  date: "Mon, 21 Dec 2026 20:09:32 +0000",
  author: "Adelle Banks",
  cats: ["Islam", "Politics"],
  desc: "<![CDATA[(RNS) — Groups cite past statements.]]>",
})}
${rnsItem({
  title: "A quiet Advent in a small town",
  link: "https://religionnews.com/2026/12/20/advent/",
  date: "Sun, 20 Dec 2026 10:00:00 +0000",
  author: "Dawn Araujo-Hawkins",
  cats: ["Christianity"],
  desc: "<![CDATA[(RNS) — A local congregation waits.]]>",
})}
</channel></rss>`

const SEARCH_FEED = `<?xml version="1.0"?><rss version="2.0"><channel><title>You searched for pope | RNS</title>
${rnsItem({
  title: "Media Assets for &#8220;Pope Leo begins to put his own imprint&#8221;",
  link: "https://religionnews.com/media-assets/",
  date: "Mon, 21 Dec 2026 22:00:00 +0000",
  author: "RNS",
  cats: ["News"],
  desc: "Press kit",
})}
${rnsItem({
  title: "Pope Leo begins to put his own imprint on the College of Cardinals",
  link: "https://religionnews.com/2026/12/19/pope-leo-cardinals/",
  date: "Sat, 19 Dec 2026 12:00:00 +0000",
  author: "Claire Giangravé",
  cats: ["Christianity", "Home Top Story"],
  desc: "<![CDATA[(RNS) — The new pope names cardinals.]]>",
  content: "<![CDATA[<p>Get RNS’s thoughtful, essential religion reporting every morning. Sign up for free!</p><p>(RNS) — The new pope named cardinals from across the world.</p>]]>",
})}
</channel></rss>`

const VATICAN_FEED = `<?xml version="1.0"?><rss version="2.0"><channel><title><![CDATA[Vatican News - English]]></title>
<item>
  <title><![CDATA[Christmas in St Peter’s]]></title>
  <link>https://www.vaticannews.va/en/vatican-city/news/2026-12/christmas.html</link>
  <pubDate>Mon, 21 Dec 2026 16:39:00 +0100</pubDate>
  <description><![CDATA[<p>The icon will be displayed at the Altar.</p><p><a href="https://www.vaticannews.va/en/x.html">Read all</a></p><p>&nbsp;</p>]]></description>
</item>
<item>
  <title><![CDATA[Pope Leo meets pilgrims]]></title>
  <link>https://www.vaticannews.va/en/pope/news/2026-12/pilgrims.html</link>
  <pubDate>Sun, 20 Dec 2026 09:00:00 +0100</pubDate>
  <description><![CDATA[<p>A short summary.</p><p><a href="https://www.vaticannews.va/en/y.html">Read all</a></p>]]></description>
</item>
</channel></rss>`

let calls = []
function stubFetch(opts = {}) {
  calls = []
  globalThis.fetch = async (input) => {
    const url = String(input)
    calls.push(url)
    if (url.includes("vaticannews.va")) {
      if (opts.vaticanFail) return new Response("down", { status: 503 })
      return new Response(VATICAN_FEED, { status: 200 })
    }
    if (url.includes("?s=")) {
      if (opts.searchFail) return new Response("<html>Just a moment...</html>", { status: 403 })
      return new Response(SEARCH_FEED, { status: 200 })
    }
    if (opts.rnsFail) return new Response("busy", { status: 502 })
    return new Response(MAIN_FEED, { status: 200 })
  }
}

test.beforeEach(() => stubFetch())

test("decodeEntities and stripHtml clean RSS markup", () => {
  assert.equal(decodeEntities("&#8216;hi&#8217; &amp; &#x2014; &nbsp;"), "‘hi’ & —  ")
  const text = stripHtml("<p>First &amp; best.</p><p>Second<br>line.</p><script>x()</script>")
  assert.match(text, /First & best\.\n\nSecond\nline\./)
  assert.doesNotMatch(text, /x\(\)/)
})

test("parseFeed reads title, author, categories, summary and content", () => {
  const items = parseFeed(MAIN_FEED)
  assert.equal(items.length, 4)
  assert.equal(items[0].title, "‘Never Vance’ chants and a rift over Israel")
  assert.equal(items[0].author, "Amanda Koehn")
  assert.deepEqual(items[0].categories, ["Christianity", "Islam", "Politics", "News"])
  assert.match(items[0].summary, /^\(RNS\) — The annual conference exposed rifts\.$/)
  assert.match(items[0].content, /^\(RNS\) — The annual conference exposed rifts in the base\./)
  assert.match(items[0].content, /Second paragraph & more\./)
  assert.doesNotMatch(items[0].content, /Sign up for free/)
})

test("latest_news skips press-kit posts and respects limit", async () => {
  const out = await latestNews({ limit: 2 })
  assert.match(out, /^Religion News Service — latest 2 of 3 articles/)
  assert.match(out, /1\. ‘Never Vance’ chants and a rift over Israel/)
  assert.match(out, /2026-12-21 · Amanda Koehn · Christianity, Islam, Politics, News/)
  assert.match(out, /2\. Muslim groups oppose confirmation of ambassador/)
  assert.doesNotMatch(out, /Media Assets for/)
  assert.doesNotMatch(out, /quiet Advent/)
  assert.equal(calls[0], "https://religionnews.com/feed/")
})

test("search_news uses the RSS search feed and skips press-kit posts", async () => {
  const out = await searchNews({ query: "pope", limit: 5 })
  assert.equal(calls[0], "https://religionnews.com/feed/?s=pope")
  assert.match(out, /^RNS search "pope" — 1 results \(press-kit posts skipped\)/)
  assert.match(out, /Pope Leo begins to put his own imprint on the College of Cardinals/)
  assert.match(out, /Claire Giangravé/)
  assert.doesNotMatch(out, /Media Assets for/)
  await assert.rejects(() => searchNews({ query: "p" }), /2 to 100 characters/)
})

test("news_by_category filters the latest feed case-insensitively", async () => {
  const out = await newsByCategory({ category: "politics" })
  assert.match(out, /^RNS articles tagged "politics" — 2 of the latest 3 articles/)
  assert.match(out, /Never Vance/)
  assert.match(out, /Muslim groups oppose/)
  assert.doesNotMatch(out, /quiet Advent/)

  const none = await newsByCategory({ category: "hinduism" })
  assert.match(none, /No article in the latest 3 RNS articles is tagged "hinduism"/)
  assert.match(none, /Current topics include: /)
  await assert.rejects(() => newsByCategory({ category: "<script>" }), /category must be 2 to 40/)
})

test("news_topics counts tags across the latest feed", async () => {
  const out = await newsTopics()
  assert.match(out, /^RNS topics across the latest 3 articles — \d+ tags/)
  assert.match(out, /^1\. (Christianity|Islam|Politics) \(2\)$/m)
  assert.match(out, /News \(1\)/)
})

test("get_article returns the full cleaned text of the top non-media search result", async () => {
  const out = await getArticle("pope")
  assert.equal(calls[0], "https://religionnews.com/feed/?s=pope")
  assert.match(out, /^# Pope Leo begins to put his own imprint on the College of Cardinals/m)
  assert.match(out, /Date: 2026-12-19 · Author: Claire Giangravé · Categories: Christianity, Home Top Story/)
  assert.match(out, /URL: https:\/\/religionnews\.com\/2026\/12\/19\/pope-leo-cardinals\//)
  assert.match(out, /\(RNS\) — The new pope named cardinals from across the world\./)
  assert.doesNotMatch(out, /Sign up for free/)

  await assert.rejects(() => getArticle("a"), /2 to 100 characters/)
})

test("get_article throws when nothing matches", async () => {
  globalThis.fetch = async () => new Response("<rss><channel></channel></rss>", { status: 200 })
  await assert.rejects(() => getArticle("nothing here"), /No RNS article found for "nothing here"/)
})

test("vatican_news parses the feed and strips HTML and 'Read all'", async () => {
  const out = await vaticanNews({ limit: 2 })
  assert.match(out, /^Vatican News \(English\) — latest 2 of 2 articles/)
  assert.match(out, /1\. Christmas in St Peter’s/)
  assert.match(out, /2026-12-21/)
  assert.match(out, /The icon will be displayed at the Altar\./)
  assert.doesNotMatch(out, /Read all/)
  assert.match(out, /https:\/\/www\.vaticannews\.va\/en\/vatican-city\/news\/2026-12\/christmas\.html/)
})

test("errors from the feeds are clear", async () => {
  stubFetch({ rnsFail: true })
  await assert.rejects(() => latestNews({}), /Religion News Service returned HTTP 502/)
  stubFetch({ vaticanFail: true })
  await assert.rejects(() => vaticanNews({}), /Vatican News returned HTTP 503/)
  stubFetch({ searchFail: true })
  await assert.rejects(() => searchNews({ query: "pope" }), /Religion News Service returned HTTP 403/)
  globalThis.fetch = async () => new Response("<html>challenge</html>", { status: 200 })
  await assert.rejects(() => latestNews({}), /not an RSS feed/)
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

test("server boots and registers its 6 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 6)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["latest_news", "search_news", "news_by_category", "news_topics", "get_article", "vatican_news"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

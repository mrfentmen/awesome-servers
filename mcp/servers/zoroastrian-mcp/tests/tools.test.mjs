import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  compressRanges,
  dailyVerse,
  decodeEntities,
  getText,
  glossary,
  htmlToText,
  listWorks,
  randomVerse,
  resetCache,
  searchScriptures,
  splitVerses,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const YASNA_HTML = `<HTML><HEAD><TITLE>AVESTA: YASNA: (English)</TITLE></HEAD><BODY>
<div id="menu"><ul><li><a href="index.html">Home</a></li></ul></div>
<H2 id=y0>Introduction.<SUP>1</SUP></H2><P>In the name of God.</P>
<H2 id=y28>28.</H2>
<TABLE><TR><TD VALIGN=TOP><P>1.
With outspread hands in petition for help, O Mazda, I will pray.</P>
<P>2.
I who would serve you, O Mazda Ahura and Vohu Mano.</P>
<TD CLASS="NOTE">1. This footnote must not leak.</TD>
</TR><TR><TD VALIGN=TOP><P>3.
Teach me the truth through Asha.</P></TD></TR></TABLE>
<H2 id=y29>29.</H2>
<P>1.
Unto you wailed the Ox-soul, asking for a shepherd.</P>
<H2 id=y43>43.</H2>
<P>1.
May Ahura Mazda grant the best gifts.</P>
<P>2.
Asha gives blessed life.</P>
${[30, 31, 32, 33, 34, 44, 45, 46, 47, 48, 49, 50, 51, 53]
  .map((n) => `<H2 id=y${n}>${n}.</H2>\n<P>1.\nVerse one of chapter ${n} speaks of wisdom.\n</P>\n<P>2.\nSecond verse of chapter ${n}.\n</P>`)
  .join("\n")}
</BODY></HTML>`

const VISPERAD_HTML = `<HTML><BODY>
<div id="menu"><ul><li>Home</li></ul></div>
<H3 id=chap1>VISPERAD 1.<SUP>1</SUP></H3><P>1. I announce and complete my Yasna to the lords of the spiritual creatures.</P>
<H3><A NAME="chap21"></A>VISPERAD 21.</H3><P>1. We strive earnestly, and we take up our Yasna and our homage.</P>
</BODY></HTML>`

const VENDIDAD_HTML = `<HTML><HEAD><TITLE>AVESTA: VENDIDAD (English): Fargard 1.</TITLE></HEAD><BODY>
<div id="menu"><ul><li><a href="index.html">Contents</a></li></ul></div>
<H2>AVESTA: VENDIDAD (English): Fargard 1.</H2>
<P>Translated by James Darmesteter.</P>
<TABLE><TR><TD VALIGN=TOP><P>1. Ahura Mazda spake unto Zarathushtra, saying: I created sixteen lovely regions.</P>
<TD CLASS="NOTE">Footnote about Airyana Vaejah.</TD></TR></TABLE><BR><BR>
<div id="menu"><ul><li>Home</li></ul></div>
</BODY></HTML>`

const YASHT_HTML = `<HTML><HEAD><TITLE>AVESTA: KHORDA AVESTA (English): MIHR YASHT</TITLE></HEAD><BODY>
<div id="menu"><ul><li>Home</li></ul></div>
<H1>AVESTA: KHORDA AVESTA (English): MIHR YASHT ('Hymn to Mithra')</H1>
<P>1. Ahura Mazda spake unto Spitama Zarathushtra: "Mithra, the lord of wide pastures, protects the settlements of the righteous."</P>
</BODY></HTML>`

const GLOSSARY_HTML = `<HTML><BODY><TABLE>
<TR><TH VALIGN=TOP>Asha (Av.)</TH><TD>Righteousness, truth, the cosmic order.</TD></TR>
<TR><TH VALIGN=TOP id=Ahura_mazda>Ahura Mazda</TH><TD>Lit. 'Wise Lord'; the supreme god in Zoroastrianism.</TD></TR>
<TR><TH VALIGN=TOP>Amesha Spenta (Av.)</TH><TD>The 'Beneficent Immortals', highest spiritual beings.</TD></TR>
</TABLE></BODY></HTML>`

let requested = []
function stubFetch() {
  requested = []
  globalThis.fetch = async (input) => {
    const url = new URL(String(input))
    requested.push(url.pathname)
    if (url.pathname === "/yasna/yasna.htm") return new Response(YASNA_HTML, { status: 200 })
    if (url.pathname === "/visperad/vrsbe.htm") return new Response(VISPERAD_HTML, { status: 200 })
    if (/^\/vendidad\/vd\d+sbe\.htm$/.test(url.pathname)) return new Response(VENDIDAD_HTML, { status: 200 })
    if (url.pathname === "/ka/yt10sbe.htm") return new Response(YASHT_HTML, { status: 200 })
    if (url.pathname === "/zglos.html") return new Response(GLOSSARY_HTML, { status: 200 })
    return new Response("not found", { status: 404 })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("decodeEntities and htmlToText clean avesta.org markup", () => {
  assert.equal(decodeEntities("&lt;b&gt; &amp;amp; &#65; &#x42; &rsquo; &unknown;"), "<b> &amp; A B ’ &unknown;")
  const text = htmlToText(YASNA_HTML)
  assert.match(text, /With outspread hands in petition for help/)
  assert.doesNotMatch(text, /footnote must not leak/)
  assert.doesNotMatch(text, /Home/)
  assert.match(text, /^1\.\nWith outspread hands/m)
})

test("compressRanges and splitVerses work on real shapes", () => {
  assert.equal(compressRanges([1, 2, 3, 5, 7, 8]), "1–3, 5, 7, 8")
  assert.equal(compressRanges([28, 29, 30, 31, 32, 33, 34, 43, 44, 45, 46, 47, 48, 49, 50, 51, 53]), "28–34, 43–51, 53")
  const verses = splitVerses(53, "Vahishtoishti Gatha\n53.\n\n1.\nFirst verse text.\n\n2.\nSecond verse text.")
  assert.deepEqual(verses.map((v) => v.n), [1, 2])
  assert.equal(verses[0].text, "First verse text.")
})

test("list_works lists all 25 works grouped", () => {
  const out = listWorks()
  assert.match(out, /^Zoroastrian texts on avesta\.org — 25 works/m)
  assert.match(out, /yasna — chapters 0–72 — Yasna/)
  assert.match(out, /gathas — chapters 28–34, 43–51, 53/)
  assert.match(out, /mihr_yasht — Mihr Yasht — Hymn to Mithra/)
  assert.match(out, /afrin_zartusht — Afrin Paighambar Zartusht \(fragment\)/)
})

test("get_text returns outlines when chapter is omitted, and chapter text when given", async () => {
  const yasnaOutline = await getText("yasna")
  assert.match(yasnaOutline, /Chapters: 0–72/)
  assert.match(yasnaOutline, /0: Introduction/)
  assert.match(yasnaOutline, /Call get_text again with work="yasna"/)
  assert.equal(requested.length, 0)

  const gathasOutline = await getText("gathas")
  assert.match(gathasOutline, /Ahunavaiti Gatha \(chapters 28–34\)/)

  const chapter = await getText("yasna", 28)
  assert.match(chapter, /^# Yasna — chapter 28$/m)
  assert.match(chapter, /Translation: L\. H\. Mills/)
  assert.match(chapter, /Source: https:\/\/avesta\.org\/yasna\/yasna\.htm/)
  assert.match(chapter, /With outspread hands in petition for help/)
  assert.match(chapter, /Teach me the truth through Asha/)
  assert.doesNotMatch(chapter, /This footnote must not leak/)

  const intro = await getText("yasna", 0)
  assert.match(intro, /^# Yasna — chapter 0 \(Introduction\)$/m)
  assert.match(intro, /In the name of God/)
})

test("get_text handles Visperad, Vendidad, Gathas and single-page Yashts", async () => {
  const v21 = await getText("visperad", 21)
  assert.match(v21, /^# Visperad — chapter 21$/m)
  assert.match(v21, /We strive earnestly/)
  assert.doesNotMatch(v21, /I announce and complete/)

  const vd1 = await getText("vendidad", 1)
  assert.match(vd1, /^# Vendidad \(Videvdad\) — chapter 1$/m)
  assert.match(vd1, /sixteen lovely regions/)
  assert.doesNotMatch(vd1, /Footnote about Airyana/)
  assert.doesNotMatch(vd1, /Contents/)

  const gatha = await getText("gathas", 29)
  assert.match(gatha, /wailed the Ox-soul/)

  const yasht = await getText("mihr_yasht")
  assert.match(yasht, /^# Mihr Yasht — Hymn to Mithra$/m)
  assert.match(yasht, /Mithra, the lord of wide pastures/)
  assert.doesNotMatch(yasht, /AVESTA: KHORDA/)
  assert.equal(requested.filter((p) => p === "/ka/yt10sbe.htm").length, 1)
  await getText("mihr_yasht", 1)
  assert.equal(requested.filter((p) => p === "/ka/yt10sbe.htm").length, 1, "page should be cached")

  await assert.rejects(() => getText("mihr_yasht", 2), /Chapter 2 is not in mihr_yasht/)
  await assert.rejects(() => getText("gathas", 35), /Available chapters: 28–34, 43–51, 53/)
  await assert.rejects(() => getText("nope"), /Unknown work "nope"/)
})

test("search_scriptures searches the core texts or one named work", async () => {
  const core = await searchScriptures({ query: "Asha", limit: 5 })
  assert.match(core, /Matches for "Asha" — showing 2 in: yasna \(0–72\), visperad \(1–23\), vendidad \(1–22\)/)
  assert.match(core, /- yasna 28: ".*Teach me the truth through Asha\."/)
  assert.match(core, /- yasna 43: ".*Asha gives blessed life\."/)
  assert.match(core, /Default search covers Yasna, Visperad and Vendidad only/)
  assert.equal(requested.filter((p) => p.startsWith("/vendidad/")).length, 22)

  const single = await searchScriptures({ query: "Mithra", work: "mihr_yasht" })
  assert.match(single, /- mihr_yasht: ".*Mithra, the lord of wide pastures/)
  assert.equal(requested.filter((p) => p.startsWith("/vendidad/")).length, 22, "vendidad pages should be cached")

  const none = await searchScriptures({ query: "zzzznothing", work: "visperad" })
  assert.match(none, /No matches for "zzzznothing" in: visperad/)

  await assert.rejects(() => searchScriptures({ query: "a" }), /2 to 100 characters/)
})

test("glossary ranks exact terms first and reads the table", async () => {
  const exact = await glossary("asha")
  assert.match(exact, /Glossary — 1 match for "asha"/)
  assert.match(exact, /^Asha \(Av\.\) — Righteousness, truth, the cosmic order\./m)

  const mazda = await glossary("mazda")
  assert.match(mazda, /^Ahura Mazda — Lit\. 'Wise Lord'; the supreme god in Zoroastrianism\./m)

  const none = await glossary("qwertyzzz")
  assert.match(none, /No glossary entry matches/)
})

test("daily_verse is deterministic for a date and random_verse picks a Gatha", async () => {
  const a = await dailyVerse("2026-12-22")
  const b = await dailyVerse("2026-12-22")
  assert.equal(a, b)
  assert.match(a, /^Gathas — Yasna \d+, verse \d+ \(2026-12-22\)\n\n/)
  await assert.rejects(() => dailyVerse("2026-02-31"), /not a real calendar day/)

  const r = await randomVerse()
  assert.match(r, /^Gathas — Yasna \d+, verse \d+\n\n/)
})

test("page failures surface clearly and are not cached", async () => {
  globalThis.fetch = async () => new Response("down", { status: 503 })
  await assert.rejects(() => getText("yasna", 28), /avesta\.org returned HTTP 503 for yasna\/yasna\.htm/)
  stubFetch()
  const chapter = await getText("yasna", 28)
  assert.match(chapter, /With outspread hands/)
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
  for (const required of ["list_works", "get_text", "search_scriptures", "glossary", "daily_verse", "random_verse"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

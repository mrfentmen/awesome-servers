import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getMetadata, listChapters, readChapter, searchChapters, listFiles, readFileEntry, getManifest, getSpine, getToc, getCover, getGuide, validateEpub, checkEncryption, extractText, chapterStats, listLinks, readChapterHtml, searchRegex, bookSummary, archiveInfo } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const BOOK = fileURLToPath(new URL("./fixtures/sample.epub", import.meta.url))
const NOT_ZIP = fileURLToPath(new URL("./fixtures/not-a-zip.txt", import.meta.url))
const ENCRYPTED = fileURLToPath(new URL("./fixtures/encrypted.epub", import.meta.url))
const BROKEN = fileURLToPath(new URL("./fixtures/broken.epub", import.meta.url))

test("get_metadata reads the EPUB package data", () => {
  const out = getMetadata(BOOK)
  assert.ok(out.includes("Package: OEBPS/content.opf (EPUB 3.0)"))
  assert.ok(out.includes("Title: Test Book"))
  assert.ok(out.includes("Creator: Jane Doe"))
  assert.ok(out.includes("Language: en"))
  assert.ok(out.includes("Publisher: Test Press"))
  assert.ok(out.includes("Date: 2026-01-02"))
  assert.ok(out.includes("Description: A tiny test book."))
  assert.ok(out.includes("Subjects: Fiction"))
  assert.ok(out.includes("Identifier: urn:uuid:1234"))
  assert.ok(out.includes("Chapters: 2"))
  assert.throws(() => getMetadata(NOT_ZIP), /not a ZIP\/EPUB archive/)
  assert.throws(() => getMetadata("/no/such/book.epub"), /file not found/)
})

test("list_chapters gives reading order with nav titles", () => {
  const out = listChapters(BOOK)
  assert.ok(out.includes("EPUB — chapters (2)"))
  assert.ok(out.includes("1. Chapter One — OEBPS/ch1.xhtml"))
  assert.ok(out.includes("2. Chapter Two — OEBPS/ch2.xhtml"))
})

test("read_chapter returns chapter text and validates the index", () => {
  const one = readChapter(BOOK, 1)
  assert.ok(one.includes("EPUB — chapter 1: Chapter One"))
  assert.ok(one.includes("File: OEBPS/ch1.xhtml"))
  assert.ok(one.includes("Hello EPUB world. The quick brown fox jumps over the lazy dog."))
  assert.ok(one.includes("Characters: 74"))
  const two = readChapter(BOOK, 2)
  assert.ok(two.includes("Second chapter text with fox again."))
  assert.throws(() => readChapter(BOOK, 0), /out of range \(1..2\)/)
  assert.throws(() => readChapter(BOOK, 9), /out of range \(1..2\)/)
})

test("search_chapters finds matches across chapters with snippets", () => {
  const out = searchChapters(BOOK, "FOX")
  assert.ok(out.includes("Matches: 2 in 2 chapter(s)"))
  assert.ok(out.includes("Chapter 1 (Chapter One):"))
  assert.ok(out.includes("Chapter 2 (Chapter Two):"))
  assert.ok(out.includes("quick brown fox jumps"))
  const limited = searchChapters(BOOK, "fox", 1)
  assert.ok(limited.includes("Matches: 2 in 2 chapter(s)"))
  assert.ok(limited.includes("1 more match(es) not shown"))
  assert.ok(searchChapters(BOOK, "nothing-matches-this").includes("Matches: 0 in 0 chapter(s)"))
  assert.throws(() => searchChapters(BOOK, " "), /query must not be empty/)
  assert.throws(() => searchChapters(BOOK, "fox", 0), /limit must be an integer/)
})

test("list_files and read_file reach raw archive entries", () => {
  const files = listFiles(BOOK)
  assert.ok(files.includes("EPUB — files ("))
  assert.ok(files.includes("META-INF/container.xml"))
  assert.ok(files.includes("OEBPS/ch1.xhtml"))
  assert.ok(files.includes("mimetype — 20 bytes, stored"))
  const mime = readFileEntry(BOOK, "mimetype")
  assert.ok(mime.includes("application/epub+zip"))
  const opf = readFileEntry(BOOK, "OEBPS/content.opf")
  assert.ok(opf.includes("<dc:title>Test Book</dc:title>"))
  const hex = readFileEntry(BOOK, "mimetype", "hex")
  assert.ok(hex.includes("Hex: 61 70 70 6C 69 63 61 74 69 6F 6E"))
  assert.throws(() => readFileEntry(BOOK, "nope.txt"), /entry not found in archive/)
  assert.throws(() => readFileEntry(BOOK, "mimetype", "base64"), /encoding must be/)
})
test("manifest, spine, toc, cover and guide tools", () => {
  const man = getManifest(BOOK)
  assert.ok(man.includes("EPUB — manifest (5)"))
  assert.ok(man.includes("- cover: cover.svg -> OEBPS/cover.svg [image/svg+xml] properties=cover-image"))
  assert.ok(man.includes("- css: style.css -> OEBPS/style.css [text/css]"))
  const spine = getSpine(BOOK)
  assert.ok(spine.includes("EPUB — spine (2)"))
  assert.ok(spine.includes("1. ch1 -> OEBPS/ch1.xhtml (linear: yes, file: present)"))
  assert.ok(spine.includes("2. ch2 -> OEBPS/ch2.xhtml (linear: yes, file: present)"))
  const toc = getToc(BOOK)
  assert.ok(toc.includes("Source: EPUB 3 nav (OEBPS/nav.xhtml)"))
  assert.ok(toc.includes("1. Chapter One -> OEBPS/ch1.xhtml"))
  assert.ok(toc.includes("2. Chapter Two -> OEBPS/ch2.xhtml"))
  const cover = getCover(BOOK)
  assert.ok(cover.includes("Id: cover"))
  assert.ok(cover.includes("Path: OEBPS/cover.svg"))
  assert.ok(cover.includes("Media type: image/svg+xml"))
  assert.ok(cover.includes("Present: yes"))
  const guide = getGuide(BOOK)
  assert.ok(guide.includes("EPUB — guide"))
  assert.ok(guide.includes("References: 2"))
  assert.ok(guide.includes("cover: Cover -> OEBPS/cover.svg"))
  assert.ok(guide.includes("text: Start -> OEBPS/ch1.xhtml"))
  assert.throws(() => getManifest(NOT_ZIP), /not a ZIP\/EPUB archive/)
})

test("validation, encryption, full text and statistics", () => {
  const val = validateEpub(BOOK)
  assert.ok(val.includes("Valid: yes"))
  assert.ok(val.includes("PASS mimetype: stored, application/epub+zip"))
  assert.ok(val.includes("PASS manifest files: all present"))
  assert.ok(val.includes("Failed checks: 0"))
  const bad = validateEpub(BROKEN)
  assert.ok(bad.includes("Valid: no"))
  assert.ok(bad.includes("FAIL manifest files: missing: OEBPS/ch2.xhtml"))
  assert.ok(bad.includes("FAIL reading order files: missing: OEBPS/ch2.xhtml"))
  assert.ok(bad.includes("Failed checks: 2"))
  const encNone = checkEncryption(BOOK)
  assert.ok(encNone.includes("Encryption: none"))
  assert.ok(encNone.includes("DRM: none detected"))
  const enc = checkEncryption(ENCRYPTED)
  assert.ok(enc.includes("Encrypted entries: 1"))
  assert.ok(enc.includes("OEBPS/ch2.xhtml — http://www.w3.org/2001/04/xmlenc#aes128-cbc"))
  const full = extractText(BOOK)
  assert.ok(full.includes("--- Chapter 1: Chapter One ---"))
  assert.ok(full.includes("Hello EPUB world. The quick brown fox jumps over the lazy dog."))
  assert.ok(full.includes("--- Chapter 2: Chapter Two ---"))
  assert.ok(full.includes("Second chapter text with fox again."))
  const stats = chapterStats(BOOK)
  assert.ok(stats.includes("Chapter 1 (Chapter One): 74 chars, 14 words, 2 paragraphs"))
  assert.ok(stats.includes("Chapter 2 (Chapter Two): 47 chars, 8 words, 2 paragraphs"))
  assert.ok(stats.includes("Total: 121 chars, 22 words, 4 paragraphs"))
})

test("links, chapter HTML, regex search, summary and archive info", () => {
  const links = listLinks(BOOK)
  assert.ok(links.includes("Links: 2 (1 internal, 1 external)"))
  assert.ok(links.includes("https://example.com/ref -> https://example.com/ref [external]"))
  assert.ok(links.includes("ch2.xhtml -> OEBPS/ch2.xhtml [internal]"))
  const html = readChapterHtml(BOOK, 1)
  assert.ok(html.includes("EPUB — chapter 1 HTML: Chapter One"))
  assert.ok(html.includes("File: OEBPS/ch1.xhtml"))
  assert.ok(html.includes("<h1>Chapter One</h1>"))
  assert.throws(() => readChapterHtml(BOOK, 3), /out of range/)
  const rx = searchRegex(BOOK, "fox\\s+\\w+", 10)
  assert.ok(rx.includes("Matches: 2 in 2 chapter(s)"))
  assert.ok(rx.includes("fox jumps"))
  assert.ok(rx.includes("fox again."))
  assert.ok(searchRegex(BOOK, "FOX", 10, false).includes("Matches: 0 in 0 chapter(s)"))
  assert.throws(() => searchRegex(BOOK, "["), /not a valid regular expression/)
  assert.throws(() => searchRegex(BOOK, "fox", 0), /limit must be an integer/)
  const sum = bookSummary(BOOK)
  assert.ok(sum.includes("Title: Test Book"))
  assert.ok(sum.includes("Author: Jane Doe"))
  assert.ok(sum.includes("Chapters: 2"))
  assert.ok(sum.includes("Manifest items: 5"))
  assert.ok(sum.includes("Archive files: 8"))
  assert.ok(sum.includes("Words: 22"))
  assert.ok(sum.includes("Characters: 121"))
  const info = archiveInfo(BOOK)
  assert.ok(info.includes("Entries: 8"))
  assert.ok(info.includes("Stored: 1, deflate: 7, other: 0"))
  assert.ok(info.includes("First entry: mimetype"))
  assert.ok(info.includes("Largest entry: OEBPS/content.opf"))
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

test("server boots and registers its 20 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 20)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["get_metadata", "list_chapters", "read_chapter", "search_chapters", "list_files", "read_file", "get_manifest", "get_spine", "get_toc", "get_cover", "get_guide", "validate_epub", "check_encryption", "extract_text", "chapter_stats", "list_links", "read_chapter_html", "search_regex", "book_summary", "archive_info"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

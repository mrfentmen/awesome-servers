/**
 * epub-mcp — offline toolkit (EPUB archive reader). No network, no API key, no environment variables.
 *
 * Everything runs locally in the Node.js process.
 */
export class SourceError extends Error {}


import { inflateRawSync } from "node:zlib"
import { readFileSync, statSync } from "node:fs"

const MAX_ARCHIVE_BYTES = 50 * 1024 * 1024
const MAX_ENTRY_BYTES = 20 * 1024 * 1024
const MAX_TEXT = 18000

type ZipEntry = { name: string; method: number; compSize: number; size: number; offset: number }
type Zip = { entries: Map<string, ZipEntry>; order: string[] }

function clip(s: string): string {
  return s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT - 40)}\n… (truncated, ${s.length} chars total)` : s
}

function loadFile(path: string, label = "path"): Buffer {
  if (typeof path !== "string" || !path.trim()) throw new SourceError(`${label} must not be empty`)
  let st
  try {
    st = statSync(path)
  } catch {
    throw new SourceError(`file not found: ${path}`)
  }
  if (!st.isFile()) throw new SourceError(`not a file: ${path}`)
  if (st.size > MAX_ARCHIVE_BYTES) throw new SourceError(`file is too large (${st.size} bytes, limit ${MAX_ARCHIVE_BYTES})`)
  try {
    return readFileSync(path)
  } catch (e) {
    throw new SourceError(`cannot read ${path}: ${e instanceof Error ? e.message : String(e)}`)
  }
}

function readZip(buf: Buffer): Zip {
  if (buf.length < 22) throw new SourceError("not a ZIP/EPUB archive: file is too small")
  let eocd = -1
  const stop = Math.max(0, buf.length - 65557)
  for (let i = buf.length - 22; i >= stop; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd < 0) throw new SourceError("not a ZIP/EPUB archive: end of central directory not found")
  const count = buf.readUInt16LE(eocd + 10)
  const cdOffset = buf.readUInt32LE(eocd + 16)
  if (cdOffset >= buf.length) throw new SourceError("ZIP central directory offset is outside the file")
  const entries = new Map<string, ZipEntry>()
  const order: string[] = []
  let pos = cdOffset
  for (let i = 0; i < count; i++) {
    if (pos + 46 > buf.length || buf.readUInt32LE(pos) !== 0x02014b50) throw new SourceError("ZIP central directory entry is corrupt")
    const method = buf.readUInt16LE(pos + 10)
    const compSize = buf.readUInt32LE(pos + 20)
    const size = buf.readUInt32LE(pos + 24)
    const nameLen = buf.readUInt16LE(pos + 28)
    const extraLen = buf.readUInt16LE(pos + 30)
    const commentLen = buf.readUInt16LE(pos + 32)
    const offset = buf.readUInt32LE(pos + 42)
    if (pos + 46 + nameLen > buf.length) throw new SourceError("ZIP central directory entry is truncated")
    const name = buf.toString("utf8", pos + 46, pos + 46 + nameLen)
    pos += 46 + nameLen + extraLen + commentLen
    if (!entries.has(name)) {
      entries.set(name, { name, method, compSize, size, offset })
      order.push(name)
    }
  }
  return { entries, order }
}

function readEntry(buf: Buffer, entry: ZipEntry): Buffer {
  const o = entry.offset
  if (o + 30 > buf.length || buf.readUInt32LE(o) !== 0x04034b50) throw new SourceError(`ZIP entry "${entry.name}" has a corrupt local header`)
  const nameLen = buf.readUInt16LE(o + 26)
  const extraLen = buf.readUInt16LE(o + 28)
  const start = o + 30 + nameLen + extraLen
  const end = start + entry.compSize
  if (end > buf.length) throw new SourceError(`ZIP entry "${entry.name}" is truncated`)
  const data = buf.subarray(start, end)
  if (entry.method === 0) {
    if (entry.size > MAX_ENTRY_BYTES) throw new SourceError(`ZIP entry "${entry.name}" is too large`)
    return Buffer.from(data)
  }
  if (entry.method === 8) {
    try {
      return inflateRawSync(data, { maxOutputLength: MAX_ENTRY_BYTES })
    } catch (e) {
      throw new SourceError(`cannot inflate ZIP entry "${entry.name}": ${e instanceof Error ? e.message : String(e)}`)
    }
  }
  throw new SourceError(`ZIP entry "${entry.name}" uses unsupported compression method ${entry.method}`)
}

function htmlDecode(s: string): string {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (m, e: string) => {
    if (e === "lt") return "<"
    if (e === "gt") return ">"
    if (e === "amp") return "&"
    if (e === "quot") return '"'
    if (e === "apos") return "'"
    if (e === "nbsp") return " "
    if (e.startsWith("#x")) {
      const cp = parseInt(e.slice(2), 16)
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m
    }
    if (e.startsWith("#")) {
      const cp = parseInt(e.slice(1), 10)
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m
    }
    return m
  })
}

function stripXml(s: string): string {
  return htmlDecode(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim()
}

function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {}
  const re = /([A-Za-z_:][\w:.-]*)\s*=\s*("([^"]*)"|'([^']*)')/g
  let m: RegExpExecArray | null
  while ((m = re.exec(tag))) out[m[1].toLowerCase()] = m[3] ?? m[4] ?? ""
  return out
}

function resolveHref(dir: string, href: string): string {
  const clean = href.split("#")[0]
  let decoded = clean
  try {
    decoded = decodeURIComponent(clean)
  } catch {
    decoded = clean
  }
  const out: string[] = []
  for (const part of (dir + decoded).split("/")) {
    if (part === "" || part === ".") continue
    if (part === "..") out.pop()
    else out.push(part)
  }
  return out.join("/")
}

type ManifestItem = { id: string; href: string; path: string; mediaType: string; properties: string }
type Chapter = { index: number; id: string; href: string; path: string; title: string }

type Epub = {
  buf: Buffer
  zip: Zip
  version: string
  opfPath: string
  opfDir: string
  metadata: Record<string, string[]>
  manifest: Map<string, ManifestItem>
  chapters: Chapter[]
}

function xmlValues(xml: string, localName: string): string[] {
  const re = new RegExp(`<(?:(?:\\w+):)?${localName}\\b[^>]*>([\\s\\S]*?)<\\/(?:(?:\\w+):)?${localName}>`, "gi")
  const out: string[] = []
  let m: RegExpExecArray | null
  while ((m = re.exec(xml))) {
    const text = htmlDecode(m[1].replace(/<[^>]+>/g, "")).trim()
    if (text) out.push(text)
  }
  return out
}

function openEpub(path: string): Epub {
  const buf = loadFile(path)
  const zip = readZip(buf)
  const containerEntry = zip.entries.get("META-INF/container.xml")
  if (!containerEntry) throw new SourceError("not a valid EPUB: META-INF/container.xml is missing")
  const container = readEntry(buf, containerEntry).toString("utf8")
  const rootMatch = /full-path\s*=\s*"([^"]+)"/i.exec(container) ?? /full-path\s*=\s*'([^']+)'/i.exec(container)
  if (!rootMatch) throw new SourceError("EPUB container.xml does not name a package document (full-path)")
  const opfPath = rootMatch[1].replace(/^\/+/, "")
  const opfEntry = zip.entries.get(opfPath)
  if (!opfEntry) throw new SourceError(`EPUB package document not found in archive: ${opfPath}`)
  const opf = readEntry(buf, opfEntry).toString("utf8")
  const opfDir = opfPath.includes("/") ? opfPath.slice(0, opfPath.lastIndexOf("/") + 1) : ""
  const versionMatch = /<package\b[^>]*\bversion\s*=\s*["']([^"']+)["']/i.exec(opf)
  const metadata: Record<string, string[]> = {
    title: xmlValues(opf, "title"),
    creator: xmlValues(opf, "creator"),
    language: xmlValues(opf, "language"),
    publisher: xmlValues(opf, "publisher"),
    date: xmlValues(opf, "date"),
    description: xmlValues(opf, "description"),
    subject: xmlValues(opf, "subject"),
    identifier: xmlValues(opf, "identifier"),
    rights: xmlValues(opf, "rights"),
  }
  const manifest = new Map<string, ManifestItem>()
  const addItems = (xml: string) => {
    const re = /<item\b[^>]*>/gi
    let m: RegExpExecArray | null
    while ((m = re.exec(xml))) {
      const a = attrs(m[0])
      if (!a.id || !a.href) continue
      manifest.set(a.id, {
        id: a.id,
        href: a.href,
        path: resolveHref(opfDir, a.href),
        mediaType: a["media-type"] ?? "",
        properties: a.properties ?? "",
      })
    }
  }
  const manifestBlock = /<manifest\b[^>]*>([\s\S]*?)<\/manifest>/i.exec(opf)
  if (!manifestBlock) throw new SourceError("EPUB package document has no manifest")
  addItems(manifestBlock[1])

  // Table of contents titles from EPUB3 nav or EPUB2 NCX
  const titles = new Map<string, string>()
  const navItem = [...manifest.values()].find((i) => i.properties.split(/\s+/).includes("nav"))
  const ncxItem = [...manifest.values()].find((i) => i.mediaType === "application/x-dtbncx+xml")
  if (navItem && zip.entries.has(navItem.path)) {
    const navXml = readEntry(buf, zip.entries.get(navItem.path) as ZipEntry).toString("utf8")
    const navDir = navItem.path.includes("/") ? navItem.path.slice(0, navItem.path.lastIndexOf("/") + 1) : ""
    const re = /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi
    let m: RegExpExecArray | null
    while ((m = re.exec(navXml))) {
      const label = stripXml(m[2])
      const target = resolveHref(navDir, m[1])
      if (label && !titles.has(target)) titles.set(target, label)
    }
  } else if (ncxItem && zip.entries.has(ncxItem.path)) {
    const ncxXml = readEntry(buf, zip.entries.get(ncxItem.path) as ZipEntry).toString("utf8")
    const ncxDir = ncxItem.path.includes("/") ? ncxItem.path.slice(0, ncxItem.path.lastIndexOf("/") + 1) : ""
    const re = /<navLabel\b[^>]*>([\s\S]*?)<\/navLabel>\s*<content\b[^>]*src\s*=\s*["']([^"']+)["']/gi
    let m: RegExpExecArray | null
    while ((m = re.exec(ncxXml))) {
      const label = stripXml(m[1])
      const target = resolveHref(ncxDir, m[2])
      if (label && !titles.has(target)) titles.set(target, label)
    }
  }

  const chapters: Chapter[] = []
  const spineBlock = /<spine\b[^>]*>([\s\S]*?)<\/spine>/i.exec(opf)
  if (!spineBlock) throw new SourceError("EPUB package document has no spine")
  const re = /<itemref\b[^>]*>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(spineBlock[1]))) {
    const a = attrs(m[0])
    if (!a.idref) continue
    const item = manifest.get(a.idref)
    if (!item) continue
    const index = chapters.length + 1
    let title = titles.get(item.path) ?? ""
    if (!title && zip.entries.has(item.path)) {
      const head = readEntry(buf, zip.entries.get(item.path) as ZipEntry).toString("utf8")
      const h = /<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/i.exec(head) ?? /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(head)
      if (h) title = stripXml(h[1])
    }
    chapters.push({ index, id: item.id, href: item.href, path: item.path, title: title || `Chapter ${index}` })
  }
  return { buf, zip, version: versionMatch?.[1] ?? "", opfPath, opfDir, metadata, manifest, chapters }
}

function metaLine(values: string[]): string {
  return values.length ? values.join("; ") : ""
}

export function getMetadata(path: string): string {
  const book = openEpub(path)
  const lines = ["EPUB — metadata", `File: ${path}`, `Package: ${book.opfPath}${book.version ? ` (EPUB ${book.version})` : ""}`]
  const labels: Array<[string, string]> = [
    ["title", "Title"],
    ["creator", "Creator"],
    ["language", "Language"],
    ["publisher", "Publisher"],
    ["date", "Date"],
    ["description", "Description"],
    ["subject", "Subjects"],
    ["identifier", "Identifier"],
    ["rights", "Rights"],
  ]
  for (const [key, label] of labels) {
    const v = metaLine(book.metadata[key])
    if (v) lines.push(`${label}: ${v.length > 400 ? `${v.slice(0, 397)}...` : v}`)
  }
  lines.push(`Chapters: ${book.chapters.length}`, `Files: ${book.zip.order.length}`)
  return lines.join("\n")
}

export function listChapters(path: string): string {
  const book = openEpub(path)
  const lines = [`EPUB — chapters (${book.chapters.length})`]
  for (const ch of book.chapters) lines.push(`${ch.index}. ${ch.title} — ${ch.path}`)
  return lines.join("\n")
}

function chapterAt(book: Epub, index: number): Chapter {
  if (!Number.isInteger(index) || index < 1 || index > book.chapters.length) {
    throw new SourceError(`chapter index ${index} is out of range (1..${book.chapters.length})`)
  }
  return book.chapters[index - 1]
}

function chapterText(book: Epub, ch: Chapter): string {
  const entry = book.zip.entries.get(ch.path)
  if (!entry) throw new SourceError(`chapter file "${ch.path}" is missing from the archive`)
  const html = readEntry(book.buf, entry).toString("utf8")
  const withoutScripts = html.replace(/<head\b[\s\S]*?<\/head>/gi, " ").replace(/<script\b[\s\S]*?<\/script>/gi, " ").replace(/<style\b[\s\S]*?<\/style>/gi, " ")
  const spaced = withoutScripts.replace(/<(?:br|\/(?:p|div|h[1-6]|li|tr|section|article))\b[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ")
  return htmlDecode(spaced)
    .replace(/[ \t\r\f\v]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

export function readChapter(path: string, index: number): string {
  const book = openEpub(path)
  const ch = chapterAt(book, index)
  const text = chapterText(book, ch)
  const body = clip(text)
  return [`EPUB — chapter ${ch.index}: ${ch.title}`, `File: ${ch.path}`, `Characters: ${text.length}`, "", body].join("\n")
}

export function searchChapters(path: string, query: string, limit = 20): string {
  const q = query.trim()
  if (!q) throw new SourceError("query must not be empty")
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new SourceError("limit must be an integer from 1 to 100")
  const book = openEpub(path)
  const needle = q.toLowerCase()
  const hits: Array<{ ch: Chapter; snippet: string }> = []
  let total = 0
  const chaptersHit = new Set<number>()
  for (const ch of book.chapters) {
    const text = chapterText(book, ch).replace(/\s+/g, " ")
    const lower = text.toLowerCase()
    let from = 0
    while (true) {
      const at = lower.indexOf(needle, from)
      if (at < 0) break
      total++
      chaptersHit.add(ch.index)
      if (hits.length < limit) {
        const start = Math.max(0, at - 50)
        const end = Math.min(text.length, at + q.length + 50)
        const snippet = `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`
        hits.push({ ch, snippet })
      }
      from = at + needle.length
    }
  }
  const lines = [`EPUB — search "${q}"`, `Matches: ${total} in ${chaptersHit.size} chapter(s)`]
  for (const h of hits) lines.push(`Chapter ${h.ch.index} (${h.ch.title}): ${h.snippet}`)
  if (total > hits.length) lines.push(`… ${total - hits.length} more match(es) not shown (raise limit)`)
  return clip(lines.join("\n"))
}

export function listFiles(path: string): string {
  const book = openEpub(path)
  const lines = [`EPUB — files (${book.zip.order.length})`, `Package: ${book.opfPath}`]
  for (const name of book.zip.order) {
    const e = book.zip.entries.get(name) as ZipEntry
    const method = e.method === 0 ? "stored" : e.method === 8 ? "deflate" : `method ${e.method}`
    lines.push(`- ${name} — ${e.size} bytes, ${method}`)
  }
  return clip(lines.join("\n"))
}

export function readFileEntry(path: string, entry: string, encoding = "text"): string {
  const book = openEpub(path)
  const name = entry.trim().replace(/^\/+/, "")
  if (!name) throw new SourceError("entry must not be empty")
  const e = book.zip.entries.get(name)
  if (!e) throw new SourceError(`entry not found in archive: ${name}`)
  if (encoding !== "text" && encoding !== "hex") throw new SourceError('encoding must be "text" or "hex"')
  const data = readEntry(book.buf, e)
  if (encoding === "hex") {
    const shown = data.subarray(0, 4096)
    const hex = Array.from(shown, (b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ")
    return [`EPUB — file ${name}`, `Bytes: ${data.length}`, `Hex: ${hex}${data.length > shown.length ? " …" : ""}`].join("\n")
  }
  const text = data.toString("utf8")
  return [`EPUB — file ${name}`, `Bytes: ${data.length}`, "", clip(text)].join("\n")
}
function packageXml(book: Epub): string {
  const entry = book.zip.entries.get(book.opfPath)
  if (!entry) throw new SourceError(`EPUB package document not found in archive: ${book.opfPath}`)
  return readEntry(book.buf, entry).toString("utf8")
}

function tocFromBook(book: Epub): { source: string; entries: Array<{ title: string; target: string }> } | null {
  const navItem = [...book.manifest.values()].find((i) => i.properties.split(/\s+/).includes("nav"))
  if (navItem && book.zip.entries.has(navItem.path)) {
    const navXml = readEntry(book.buf, book.zip.entries.get(navItem.path) as ZipEntry).toString("utf8")
    const navDir = navItem.path.includes("/") ? navItem.path.slice(0, navItem.path.lastIndexOf("/") + 1) : ""
    const entries: Array<{ title: string; target: string }> = []
    const re = /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi
    let m: RegExpExecArray | null
    while ((m = re.exec(navXml))) {
      const title = stripXml(m[2])
      if (title) entries.push({ title, target: resolveHref(navDir, m[1]) })
    }
    return { source: `EPUB 3 nav (${navItem.path})`, entries }
  }
  const ncxItem = [...book.manifest.values()].find((i) => i.mediaType === "application/x-dtbncx+xml")
  if (ncxItem && book.zip.entries.has(ncxItem.path)) {
    const ncxXml = readEntry(book.buf, book.zip.entries.get(ncxItem.path) as ZipEntry).toString("utf8")
    const ncxDir = ncxItem.path.includes("/") ? ncxItem.path.slice(0, ncxItem.path.lastIndexOf("/") + 1) : ""
    const entries: Array<{ title: string; target: string }> = []
    const re = /<navLabel\b[^>]*>([\s\S]*?)<\/navLabel>\s*<content\b[^>]*src\s*=\s*["']([^"']+)["']/gi
    let m: RegExpExecArray | null
    while ((m = re.exec(ncxXml))) {
      const title = stripXml(m[1])
      if (title) entries.push({ title, target: resolveHref(ncxDir, m[2]) })
    }
    return { source: `EPUB 2 NCX (${ncxItem.path})`, entries }
  }
  return null
}

export function getManifest(path: string): string {
  const book = openEpub(path)
  const lines = [`EPUB — manifest (${book.manifest.size})`]
  for (const item of book.manifest.values()) {
    lines.push(`- ${item.id}: ${item.href} -> ${item.path} [${item.mediaType || "unknown"}]${item.properties ? ` properties=${item.properties}` : ""}`)
  }
  return lines.join("\n")
}

export function getSpine(path: string): string {
  const book = openEpub(path)
  const opf = packageXml(book)
  const spineBlock = /<spine\b[^>]*>([\s\S]*?)<\/spine>/i.exec(opf)
  if (!spineBlock) throw new SourceError("EPUB package document has no spine")
  const refs: Array<{ id: string; linear: string; path: string; present: boolean }> = []
  const re = /<itemref\b[^>]*>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(spineBlock[1]))) {
    const a = attrs(m[0])
    if (!a.idref) continue
    const item = book.manifest.get(a.idref)
    const itemPath = item ? item.path : "(not in manifest)"
    refs.push({ id: a.idref, linear: a.linear ?? "yes", path: itemPath, present: item ? book.zip.entries.has(item.path) : false })
  }
  const lines = [`EPUB — spine (${refs.length})`]
  refs.forEach((r, i) => {
    lines.push(`${i + 1}. ${r.id} -> ${r.path} (linear: ${r.linear}, file: ${r.present ? "present" : "missing"})`)
  })
  return lines.join("\n")
}

export function getToc(path: string): string {
  const book = openEpub(path)
  const toc = tocFromBook(book)
  if (!toc) return ["EPUB — table of contents", "TOC: none", "No EPUB 3 nav item or EPUB 2 NCX item is declared in the manifest."].join("\n")
  const lines = ["EPUB — table of contents", `Source: ${toc.source}`, `Entries: ${toc.entries.length}`]
  toc.entries.forEach((e, i) => lines.push(`${i + 1}. ${e.title} -> ${e.target}`))
  return lines.join("\n")
}

export function getCover(path: string): string {
  const book = openEpub(path)
  const item =
    [...book.manifest.values()].find((i) => i.properties.split(/\s+/).includes("cover-image")) ??
    [...book.manifest.values()].find((i) => i.id.toLowerCase() === "cover" || /cover/i.test(i.href))
  if (!item) return ["EPUB — cover", "Cover: none"].join("\n")
  const entry = book.zip.entries.get(item.path)
  return [
    "EPUB — cover",
    `Id: ${item.id}`,
    `Path: ${item.path}`,
    `Media type: ${item.mediaType || "unknown"}`,
    `Present: ${entry ? "yes" : "no"}`,
    `Size: ${entry ? entry.size : 0} bytes`,
  ].join("\n")
}

export function getGuide(path: string): string {
  const book = openEpub(path)
  const opf = packageXml(book)
  const guideBlock = /<guide\b[^>]*>([\s\S]*?)<\/guide>/i.exec(opf)
  if (!guideBlock) return ["EPUB — guide", "Guide: none", "The package document has no <guide> section."].join("\n")
  const refs: Array<{ type: string; title: string; href: string; target: string }> = []
  const re = /<reference\b[^>]*>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(guideBlock[1]))) {
    const a = attrs(m[0])
    if (!a.href) continue
    refs.push({ type: a.type ?? "unknown", title: a.title ?? "", href: a.href, target: resolveHref(book.opfDir, a.href) })
  }
  const lines = ["EPUB — guide", `References: ${refs.length}`]
  for (const r of refs) {
    lines.push(`- ${r.type}: ${r.title ? `${r.title} -> ` : ""}${r.target} (href: ${r.href})`)
  }
  return lines.join("\n")
}

export function validateEpub(path: string): string {
  const book = openEpub(path)
  const checks: Array<{ name: string; ok: boolean; detail: string }> = []
  const mime = book.zip.entries.get("mimetype")
  let mimeOk = false
  let mimeDetail = "mimetype entry is missing"
  if (mime) {
    const content = readEntry(book.buf, mime).toString("utf8").trim()
    if (mime.method !== 0) mimeDetail = `mimetype must be stored, found method ${mime.method}`
    else if (content !== "application/epub+zip") mimeDetail = `mimetype content is "${content}"`
    else {
      mimeOk = true
      mimeDetail = "stored, application/epub+zip"
    }
  }
  checks.push({ name: "mimetype", ok: mimeOk, detail: mimeDetail })
  const containerOk = book.zip.entries.has("META-INF/container.xml")
  checks.push({ name: "container.xml", ok: containerOk, detail: containerOk ? "present" : "missing" })
  checks.push({
    name: "package document",
    ok: book.zip.entries.has(book.opfPath),
    detail: book.opfPath,
  })
  checks.push({
    name: "manifest",
    ok: book.manifest.size > 0,
    detail: `${book.manifest.size} item(s)`,
  })
  const opf = packageXml(book)
  const spineBlock = /<spine\b[^>]*>([\s\S]*?)<\/spine>/i.exec(opf)
  const spineCount = spineBlock ? (spineBlock[1].match(/<itemref\b/gi) ?? []).length : 0
  checks.push({ name: "spine", ok: spineCount > 0, detail: `${spineCount} itemref(s)` })
  const missing = [...book.manifest.values()].filter((it) => !book.zip.entries.has(it.path))
  checks.push({
    name: "manifest files",
    ok: missing.length === 0,
    detail: missing.length ? `missing: ${missing.map((i) => i.path).join(", ")}` : "all present",
  })
  const missingCh = book.chapters.filter((ch) => !book.zip.entries.has(ch.path))
  checks.push({
    name: "reading order files",
    ok: missingCh.length === 0,
    detail: missingCh.length ? `missing: ${missingCh.map((ch) => ch.path).join(", ")}` : "all present",
  })
  const hasToc = [...book.manifest.values()].some((i) => i.properties.split(/\s+/).includes("nav") || i.mediaType === "application/x-dtbncx+xml")
  checks.push({ name: "table of contents", ok: hasToc, detail: hasToc ? "nav or NCX item found" : "no nav or NCX item" })
  const failed = checks.filter((c) => !c.ok).length
  const lines = ["EPUB — validation", `File: ${path}`, `Valid: ${failed === 0 ? "yes" : "no"}`]
  for (const c of checks) lines.push(`${c.ok ? "PASS" : "FAIL"} ${c.name}: ${c.detail}`)
  lines.push(`Failed checks: ${failed}`)
  return lines.join("\n")
}

export function checkEncryption(path: string): string {
  const book = openEpub(path)
  const entry = book.zip.entries.get("META-INF/encryption.xml")
  if (!entry) return ["EPUB — encryption", "Encryption: none (no META-INF/encryption.xml)", "DRM: none detected"].join("\n")
  const xml = readEntry(book.buf, entry).toString("utf8")
  const items: string[] = []
  const re = /<(?:[\w-]+:)?EncryptedData\b[\s\S]*?<\/(?:[\w-]+:)?EncryptedData>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(xml))) {
    const block = m[0]
    const alg = /Algorithm\s*=\s*["']([^"']+)["']/i.exec(block)?.[1] ?? "unknown"
    const uri = /URI\s*=\s*["']([^"']+)["']/i.exec(block)?.[1] ?? "(no URI)"
    items.push(`- ${uri} — ${alg}`)
  }
  const lines = ["EPUB — encryption", `Encrypted entries: ${items.length}`, ...items]
  if (items.length === 0) lines.push("Encryption: encryption.xml present but lists no EncryptedData entries")
  return lines.join("\n")
}

export function extractText(path: string): string {
  const book = openEpub(path)
  if (book.chapters.length === 0) throw new SourceError("EPUB spine has no chapters")
  const parts = book.chapters.map((ch) => `--- Chapter ${ch.index}: ${ch.title} ---\n\n${chapterText(book, ch)}`)
  return clip(["EPUB — full text", `Chapters: ${book.chapters.length}`, "", ...parts].join("\n\n"))
}

export function chapterStats(path: string): string {
  const book = openEpub(path)
  const lines = ["EPUB — chapter statistics", `Chapters: ${book.chapters.length}`]
  let totalChars = 0
  let totalWords = 0
  let totalParas = 0
  for (const ch of book.chapters) {
    const text = chapterText(book, ch)
    const words = text.split(/\s+/).filter((w) => w.length > 0).length
    const paragraphs = text.split(/\n+/).filter((p) => p.trim().length > 0).length
    totalChars += text.length
    totalWords += words
    totalParas += paragraphs
    lines.push(`Chapter ${ch.index} (${ch.title}): ${text.length} chars, ${words} words, ${paragraphs} paragraphs`)
  }
  lines.push(`Total: ${totalChars} chars, ${totalWords} words, ${totalParas} paragraphs`)
  return lines.join("\n")
}

export function listLinks(path: string): string {
  const book = openEpub(path)
  const lines = ["EPUB — links"]
  let total = 0
  let external = 0
  let internal = 0
  for (const ch of book.chapters) {
    const entry = book.zip.entries.get(ch.path)
    if (!entry) continue
    const html = readEntry(book.buf, entry).toString("utf8")
    const dir = ch.path.includes("/") ? ch.path.slice(0, ch.path.lastIndexOf("/") + 1) : ""
    const re = /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>/gi
    let m: RegExpExecArray | null
    while ((m = re.exec(html))) {
      const href = htmlDecode(m[1]).trim()
      if (!href) continue
      total++
      const isExternal = /^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("//")
      if (isExternal) external++
      else internal++
      const target = isExternal ? href : resolveHref(dir, href)
      lines.push(`- Chapter ${ch.index} (${ch.title}): ${href} -> ${target} [${isExternal ? "external" : "internal"}]`)
    }
  }
  lines.splice(1, 0, `Links: ${total} (${internal} internal, ${external} external)`)
  if (total === 0) lines.push("No links found in chapters.")
  return lines.join("\n")
}

export function readChapterHtml(path: string, index: number): string {
  const book = openEpub(path)
  const ch = chapterAt(book, index)
  const entry = book.zip.entries.get(ch.path)
  if (!entry) throw new SourceError(`chapter file "${ch.path}" is missing from the archive`)
  const html = readEntry(book.buf, entry).toString("utf8")
  return [`EPUB — chapter ${ch.index} HTML: ${ch.title}`, `File: ${ch.path}`, `Bytes: ${entry.size}`, "", clip(html)].join("\n")
}

export function searchRegex(path: string, pattern: string, limit = 20, ignoreCase = true): string {
  const src = pattern.trim()
  if (!src) throw new SourceError("pattern must not be empty")
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new SourceError("limit must be an integer from 1 to 100")
  let re: RegExp
  try {
    re = new RegExp(src, ignoreCase ? "gi" : "g")
  } catch (e) {
    throw new SourceError(`pattern is not a valid regular expression: ${e instanceof Error ? e.message : String(e)}`)
  }
  const book = openEpub(path)
  const hits: Array<{ ch: Chapter; snippet: string }> = []
  let total = 0
  const chaptersHit = new Set<number>()
  for (const ch of book.chapters) {
    const text = chapterText(book, ch).replace(/\s+/g, " ")
    re.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(text))) {
      if (m[0].length === 0) {
        re.lastIndex++
        continue
      }
      total++
      chaptersHit.add(ch.index)
      if (hits.length < limit) {
        const start = Math.max(0, m.index - 40)
        const end = Math.min(text.length, m.index + m[0].length + 40)
        const snippet = `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`
        hits.push({ ch, snippet })
      }
    }
  }
  const lines = [`EPUB — regex search /${src}/${ignoreCase ? "i" : ""}`, `Matches: ${total} in ${chaptersHit.size} chapter(s)`]
  for (const h of hits) lines.push(`Chapter ${h.ch.index} (${h.ch.title}): ${h.snippet}`)
  if (total > hits.length) lines.push(`… ${total - hits.length} more match(es) not shown (raise limit)`)
  return clip(lines.join("\n"))
}

export function bookSummary(path: string): string {
  const book = openEpub(path)
  let words = 0
  let chars = 0
  for (const ch of book.chapters) {
    const text = chapterText(book, ch)
    chars += text.length
    words += text.split(/\s+/).filter((w) => w.length > 0).length
  }
  let unpacked = 0
  for (const name of book.zip.order) unpacked += (book.zip.entries.get(name) as ZipEntry).size
  return [
    "EPUB — book summary",
    `Title: ${metaLine(book.metadata.title) || "(untitled)"}`,
    `Author: ${metaLine(book.metadata.creator) || "(unknown)"}`,
    `Language: ${metaLine(book.metadata.language) || "(unknown)"}`,
    `EPUB version: ${book.version || "unknown"}`,
    `Package: ${book.opfPath}`,
    `Chapters: ${book.chapters.length}`,
    `Manifest items: ${book.manifest.size}`,
    `Archive files: ${book.zip.order.length}`,
    `Unpacked bytes: ${unpacked}`,
    `Words: ${words}`,
    `Characters: ${chars}`,
  ].join("\n")
}

export function archiveInfo(path: string): string {
  const book = openEpub(path)
  let totalSize = 0
  let totalComp = 0
  let stored = 0
  let deflated = 0
  let other = 0
  let largestName = ""
  let largestSize = -1
  for (const name of book.zip.order) {
    const e = book.zip.entries.get(name) as ZipEntry
    totalSize += e.size
    totalComp += e.compSize
    if (e.method === 0) stored++
    else if (e.method === 8) deflated++
    else other++
    if (e.size > largestSize) {
      largestSize = e.size
      largestName = name
    }
  }
  const ratio = totalSize > 0 ? Math.round((totalComp / totalSize) * 1000) / 10 : 0
  return [
    "EPUB — archive info",
    `Entries: ${book.zip.order.length}`,
    `Uncompressed bytes: ${totalSize}`,
    `Compressed bytes: ${totalComp}`,
    `Compression ratio: ${ratio}%`,
    `Stored: ${stored}, deflate: ${deflated}, other: ${other}`,
    `Largest entry: ${largestName} (${largestSize} bytes)`,
    `First entry: ${book.zip.order[0] ?? "(none)"}`,
  ].join("\n")
}

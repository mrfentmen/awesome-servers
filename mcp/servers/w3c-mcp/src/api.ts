/**
 * W3C technical reports — https://www.w3.org/TR/ (keyless).
 *
 * The TR index page is a static 1 MB HTML file with one `tr-list__item` block per
 * report (about 1,250 reports in ~290 family groups). Each block carries the report
 * URL/shortname, title, maturity level (Standard, Candidate Standard, ...),
 * date, tags and deliverer working groups. Report pages are fetched on demand,
 * stripped of scripts/styles/navigation and returned as clean text.
 */
const TR_INDEX = "https://www.w3.org/TR/"
const UA = "awesome-servers-mcp/1.0 (w3c-mcp)"
const MAX_TEXT = 18000

export class W3cError extends Error {}

export interface Spec {
  shortname: string
  url: string
  title: string
  status: string
  date?: string
  deliverers: string[]
  tags: string[]
  family?: string
}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

async function getText(url: string): Promise<string> {
  const hit = cache.get(url)
  if (typeof hit === "string") return hit
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: "text/html", "user-agent": UA } })
    if (!res.ok) throw new W3cError(`W3C responded HTTP ${res.status}`)
    const text = await res.text()
    if (!text.trim()) throw new W3cError("W3C returned an empty page")
    cache.set(url, text)
    return text
  } catch (e) {
    if (e instanceof W3cError) throw e
    if ((e as Error).name === "AbortError") throw new W3cError("W3C request timed out")
    throw new W3cError(`W3C request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function decodeEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-fA-F]+);/g, (m, h: string) => {
      const n = parseInt(h, 16)
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m
    })
    .replace(/&#(\d+);/g, (m, d: string) => {
      const n = Number(d)
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m
    })
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
}

function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim()
}

async function loadSpecs(): Promise<Spec[]> {
  const hit = cache.get("specs")
  if (Array.isArray(hit)) return hit as Spec[]
  const html = await getText(TR_INDEX)
  const specs: Spec[] = []
  for (const section of html.split(/<section class="family-grouping">/i).slice(1)) {
    const header = /<h2[^>]*>([\s\S]*?)<\/h2>/i.exec(section)
    const family = header ? stripTags(header[1]) : undefined
    for (const chunk of section.split(/<div class="tr-list__item">/i).slice(1)) {
      const link = /<h3[^>]*>\s*<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>\s*<\/h3>/i.exec(chunk)
      if (!link) continue
      const url = link[1].trim()
      const short = /^https:\/\/www\.w3\.org\/TR\/([^/?#]+)\/?$/.exec(url)
      if (!short) continue
      const statusM = /<span class="maturity-level[^"]*">([\s\S]*?)<\/span>/i.exec(chunk)
      const dateM = /<time datetime="([^"]+)"/i.exec(chunk)
      const delBlock = /<dt>\s*Deliverers\s*<\/dt>([\s\S]*?)<\/div>/i.exec(chunk)
      const deliverers = delBlock
        ? [...delBlock[1].matchAll(/<dd[^>]*>([\s\S]*?)<\/dd>/gi)].map((m) => stripTags(m[1])).filter(Boolean)
        : []
      const tagBlock = /<dt>\s*Tags\s*<\/dt>([\s\S]*?)<\/div>/i.exec(chunk)
      const tags = tagBlock
        ? [...tagBlock[1].matchAll(/<dd[^>]*>([\s\S]*?)<\/dd>/gi)].map((m) => stripTags(m[1])).filter(Boolean)
        : []
      specs.push({
        shortname: short[1],
        url,
        title: stripTags(link[2]),
        status: statusM ? stripTags(statusM[1]) : "Unknown status",
        date: dateM?.[1],
        deliverers,
        tags,
        family,
      })
    }
  }
  if (!specs.length) throw new W3cError("W3C returned no technical reports")
  cache.set("specs", specs)
  return specs
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total; use search_spec to find a specific section]`
}

export async function listSpecs(opts: { query?: string; status?: string; limit?: number }): Promise<string> {
  const limit = opts.limit ?? 25
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new W3cError("limit must be an integer between 1 and 100")
  const query = (opts.query ?? "").trim().toLowerCase()
  const status = (opts.status ?? "").trim().toLowerCase()
  if (query.length > 100) throw new W3cError("query must be 100 characters or fewer")
  if (status.length > 60) throw new W3cError("status must be 60 characters or fewer")
  const specs = await loadSpecs()
  const matched = specs.filter((s) => {
    if (query) {
      const hay = [s.shortname, s.title, s.family ?? "", ...s.tags, ...s.deliverers].join(" ").toLowerCase()
      if (!hay.includes(query)) return false
    }
    if (status && !s.status.toLowerCase().includes(status)) return false
    return true
  })
  const what = [query ? `query "${query}"` : "", status ? `status "${status}"` : ""].filter(Boolean).join(" and ")
  if (!matched.length) {
    return `No W3C technical reports match ${what || "the filters"} (${specs.length} reports in the index).`
  }
  const shown = matched.slice(0, limit)
  const lines = [
    `W3C technical reports — ${matched.length} match${matched.length === 1 ? "" : "es"} of ${specs.length}${what ? ` for ${what}` : ""}${matched.length > shown.length ? ` (showing ${shown.length})` : ""}`,
    "",
  ]
  for (const s of shown) {
    const extra = [`${s.status}${s.date ? ` (${s.date})` : ""}`, s.deliverers.join("; ")].filter(Boolean).join(" — ")
    lines.push(`${s.shortname} — ${s.title} — ${extra}`)
  }
  lines.push("", "Use get_spec with a shortname (e.g. WCAG22) to read a report, or search_spec to find text inside it.")
  return cap(lines.join("\n"))
}

interface ResolvedSpec {
  url: string
  title?: string
  status?: string
}

async function resolveSpec(input: string): Promise<ResolvedSpec> {
  const raw = (input ?? "").trim()
  if (!raw) throw new W3cError("spec must not be empty")
  const specs = await loadSpecs()
  if (/^https?:\/\//i.test(raw)) {
    let parsed: URL
    try {
      parsed = new URL(raw)
    } catch {
      throw new W3cError("spec URL is not valid")
    }
    if (parsed.protocol !== "https:" || parsed.hostname !== "www.w3.org" || !parsed.pathname.startsWith("/TR/")) {
      throw new W3cError("spec must be a W3C TR shortname or https://www.w3.org/TR/ URL")
    }
    const seg = parsed.pathname.split("/")[2] ?? ""
    if (!/^[A-Za-z0-9._-]{1,80}$/.test(seg)) {
      throw new W3cError("spec URL must point to https://www.w3.org/TR/<shortname>/")
    }
    const spec = specs.find((s) => s.shortname.toLowerCase() === seg.toLowerCase())
    return spec ? { url: spec.url, title: spec.title, status: spec.status } : { url: parsed.toString() }
  }
  if (!/^[A-Za-z0-9._-]{1,80}$/.test(raw)) {
    throw new W3cError("spec must be a W3C TR shortname or https://www.w3.org/TR/ URL")
  }
  const spec = specs.find((s) => s.shortname.toLowerCase() === raw.toLowerCase())
  if (!spec) throw new W3cError(`unknown W3C spec "${raw}"; use list_specs to find its shortname`)
  return { url: spec.url, title: spec.title, status: spec.status }
}

function htmlToText(html: string): string {
  let s = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
    .replace(/<footer[\s\S]*?<\/footer>/gi, " ")
  s = s.replace(/<(?:br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/dt|\/dd|\/section|\/article|\/table|\/blockquote|\/pre|\/ul|\/ol)[^>]*>/gi, "\n")
  s = decodeEntities(s.replace(/<[^>]+>/g, " "))
  s = s
    .split("\n")
    .map((line) => line.replace(/[ \t\f\v]+/g, " ").trim())
    .join("\n")
  return s.replace(/\n{3,}/g, "\n\n").trim()
}

interface SpecPage {
  url: string
  title: string
  status?: string
  text: string
}

async function loadSpecPage(input: string): Promise<SpecPage> {
  const info = await resolveSpec(input)
  const cleanKey = `clean:${info.url}`
  const hit = cache.get(cleanKey)
  const html = await getText(info.url)
  let title = info.title ?? ""
  if (!title) {
    const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)
    title = m ? stripTags(m[1]) : info.url
  }
  if (typeof hit === "string") return { url: info.url, title, status: info.status, text: hit }
  const clean = htmlToText(html)
  if (!clean) throw new W3cError("W3C returned an empty document")
  cache.set(cleanKey, clean)
  return { url: info.url, title, status: info.status, text: clean }
}

export async function getSpec(opts: { spec: string }): Promise<string> {
  const page = await loadSpecPage(opts.spec)
  const head = [`# ${page.title}`, `URL: ${page.url}`]
  if (page.status) head.push(`Status: ${page.status}`)
  return cap([...head, "", page.text].join("\n"))
}

export async function searchSpec(opts: { spec: string; query: string }): Promise<string> {
  const query = (opts.query ?? "").trim()
  if (!query) throw new W3cError("query must not be empty")
  if (query.length > 100) throw new W3cError("query must be 100 characters or fewer")
  const page = await loadSpecPage(opts.spec)
  const lower = query.toLowerCase()
  const matches: string[] = []
  for (const rawLine of page.text.split(/\n+/)) {
    const line = rawLine.trim()
    if (!line) continue
    const at = line.toLowerCase().indexOf(lower)
    if (at < 0) continue
    let snippet = line
    if (line.length > 320) {
      const start = Math.max(0, at - 120)
      const end = Math.min(line.length, at + query.length + 200)
      snippet = `${start > 0 ? "…" : ""}${line.slice(start, end)}${end < line.length ? "…" : ""}`
    }
    matches.push(snippet)
  }
  if (!matches.length) return `No matches for "${query}" in ${page.title} (${page.url}).`
  const shown = matches.slice(0, 10)
  const lines = [
    `${page.title} — ${matches.length} match${matches.length === 1 ? "" : "es"} for "${query}"${matches.length > shown.length ? ` (showing ${shown.length})` : ""}`,
    "",
  ]
  shown.forEach((m, i) => lines.push(`${i + 1}. ${m}`))
  return cap(lines.join("\n"))
}

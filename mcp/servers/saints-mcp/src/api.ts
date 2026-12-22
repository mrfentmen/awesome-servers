/**
 * Catholic saints — Catholic Online (saint of the day, feast days, biographies)
 * and the Vatican News saints index for name search. Keyless: no signup, no API
 * key, no environment variables.
 *
 * Sources:
 *   https://www.catholic.org/saints/sofd.php
 *   https://www.catholic.org/saints/saint.php?saint_id=N
 *   https://www.catholic.org/saints/f_day/<mon>.php
 *   https://www.vaticannews.va/en/saints.rss.xml
 */
const CATHOLIC = "https://www.catholic.org"
const VATICAN_RSS = "https://www.vaticannews.va/en/saints.rss.xml"
const SOURCE = "Catholic Online"
const VATICAN_SOURCE = "Vatican News"
const MAX_BIO = 12000

export class SaintsError extends Error {}

const cache = new Map<string, string>()

export function resetCache(): void {
  cache.clear()
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]
const MONTH_SLUGS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

interface SaintRef {
  id: number
  name: string
}

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lsquo;/g, "\u2018")
    .replace(/&rsquo;/g, "\u2019")
    .replace(/&ldquo;/g, "\u201c")
    .replace(/&rdquo;/g, "\u201d")
    .replace(/&mdash;/g, "\u2014")
    .replace(/&ndash;/g, "\u2013")
    .replace(/&hellip;/g, "\u2026")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
}

function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim()
}

function cleanText(value: unknown): string {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
}

function localToday(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

function validateMonth(month: number): number {
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new SaintsError("month must be an integer between 1 and 12")
  }
  return month
}

function validateDay(month: number, day: number): number {
  const max = new Date(Date.UTC(2024, month, 0)).getUTCDate()
  if (!Number.isInteger(day) || day < 1 || day > max) {
    throw new SaintsError(`day must be an integer between 1 and ${max} for ${MONTHS[month - 1]}`)
  }
  return day
}

function validateDate(date?: string): { month: number; day: number; iso: string } {
  const value = (date ?? "").trim() || localToday()
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m) throw new SaintsError("date must be YYYY-MM-DD")
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  const check = new Date(Date.UTC(y, mo - 1, d))
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
    throw new SaintsError("date is not a real calendar day")
  }
  return { month: mo, day: d, iso: value }
}

function prettyDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return `${WEEKDAYS[dt.getUTCDay()]}, ${d} ${MONTHS[m - 1]} ${y}`
}

async function fetchText(url: string, source: string, accept = "text/html"): Promise<string> {
  const key = `get|${url}`
  const hit = cache.get(key)
  if (hit) return hit
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "user-agent": "saints-mcp", accept },
    })
    if (!res.ok) throw new SaintsError(`${source} responded HTTP ${res.status}`)
    const text = await res.text()
    cache.set(key, text)
    return text
  } catch (e) {
    if (e instanceof SaintsError) throw e
    if ((e as Error).name === "AbortError") throw new SaintsError(`${source} request timed out`)
    throw new SaintsError(`${source} request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

async function fetchSofd(month: number, day: number): Promise<string> {
  const url = `${CATHOLIC}/saints/sofd.php?month=${MONTHS[month - 1]}&day=${day}`
  return fetchText(url, SOURCE)
}

async function fetchSaint(id: number): Promise<string> {
  return fetchText(`${CATHOLIC}/saints/saint.php?saint_id=${id}`, SOURCE)
}

async function fetchRss(): Promise<string> {
  return fetchText(VATICAN_RSS, VATICAN_SOURCE, "application/rss+xml, application/xml;q=0.9, */*;q=0.5")
}

async function fetchFeastMonth(month: number): Promise<string> {
  return fetchText(`${CATHOLIC}/saints/f_day/${MONTH_SLUGS[month - 1]}.php`, SOURCE)
}

function parseSaintList(html: string): SaintRef[] {
  const out: SaintRef[] = []
  const seen = new Set<number>()
  const re = /href="\/saints\/saint\.php\?saint_id=(\d+)"\s+class="list-group-item"[^>]*>([^<]+)<\/a>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(html))) {
    const id = Number(m[1])
    if (seen.has(id)) continue
    seen.add(id)
    out.push({ id, name: cleanText(decodeEntities(m[2])) })
  }
  return out
}

function parseSofd(html: string): { featured?: SaintRef; saints: SaintRef[]; dateLine: string } {
  const dateMatch = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html)
  const dateLine = dateMatch ? stripTags(dateMatch[1]) : ""
  let featured: SaintRef | undefined
  const start = html.search(/<div id="saintsSofd">/i)
  const featureBlock = start >= 0 ? html.slice(start, html.indexOf("More Saints of the Day", start) > start ? html.indexOf("More Saints of the Day", start) : start + 20000) : ""
  const f = /<h3>\s*<a href="\/saints\/saint\.php\?saint_id=(\d+)">([\s\S]*?)<\/a>\s*<\/h3>/i.exec(featureBlock)
  if (f) featured = { id: Number(f[1]), name: cleanText(stripTags(f[2])) }

  const moreStart = html.indexOf("More Saints of the Day")
  let listHtml = ""
  if (moreStart >= 0) {
    const moreEnd = html.indexOf("Tomorrow", moreStart)
    listHtml = html.slice(moreStart, moreEnd > moreStart ? moreEnd : moreStart + 30000)
  } else {
    listHtml = featureBlock || html
  }
  const saints = parseSaintList(listHtml)
  if (featured && !saints.some((s) => s.id === featured!.id)) saints.unshift(featured)
  if (!featured && saints.length) featured = saints[0]
  return { featured, saints, dateLine }
}

function parseSaintPage(html: string): { name: string; bio: string } {
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html)
  let name = h1 ? stripTags(h1[1]) : ""
  if (!name) {
    const title = /<title>([\s\S]*?)<\/title>/i.exec(html)
    if (title) name = stripTags(title[1]).split(" - ")[0]
  }
  let bio = ""
  const contentRe = /<div id="saintContent"[^>]*>([\s\S]*?)<\/div>/i
  const cm = contentRe.exec(html)
  if (cm) bio = stripTags(cm[1])
  if (!bio) {
    const desc = /<meta name="description"\s+content="([^"]*)"/i.exec(html)
    if (desc) bio = stripTags(desc[1])
  }
  return { name, bio }
}

interface RssSaint {
  name: string
  feast: string
  summary: string
  link: string
}

function parseRss(xml: string): RssSaint[] {
  const out: RssSaint[] = []
  const itemRe = /<item>([\s\S]*?)<\/item>/gi
  let item: RegExpExecArray | null
  while ((item = itemRe.exec(xml))) {
    const block = item[1]
    const titleM = /<title>([\s\S]*?)<\/title>/i.exec(block)
    const linkM = /<link>([\s\S]*?)<\/link>/i.exec(block)
    const descM = /<description>([\s\S]*?)<\/description>/i.exec(block)
    const title = titleM ? cleanText(decodeEntities(titleM[1].replace(/<!\[CDATA\[|\]\]>/g, ""))) : ""
    if (!title) continue
    let name = title
    let feast = ""
    const feastM = /^(.*)\s+-\s+(\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December))$/.exec(title)
    if (feastM) {
      name = cleanText(feastM[1])
      feast = feastM[2]
    }
    const summary = descM ? cleanText(stripTags(descM[1].replace(/<!\[CDATA\[|\]\]>/g, ""))) : ""
    const link = linkM ? linkM[1].trim() : ""
    out.push({ name, feast, summary, link })
  }
  return out
}

export async function saintOfTheDay(opts: { date?: string }): Promise<string> {
  const { month, day, iso } = validateDate(opts.date)
  const html = await fetchSofd(month, day)
  const { featured, saints } = parseSofd(html)
  if (!featured) throw new SaintsError(`${SOURCE} returned no saint of the day for ${MONTHS[month - 1]} ${day}`)
  const page = await fetchSaint(featured.id)
  const parsed = parseSaintPage(page)
  const name = parsed.name || featured.name
  const lines = [
    `Saint of the Day — ${prettyDate(iso)}`,
    name,
    `Link: ${CATHOLIC}/saints/saint.php?saint_id=${featured.id}`,
    "",
  ]
  if (parsed.bio) {
    lines.push(parsed.bio.length > MAX_BIO ? `${parsed.bio.slice(0, MAX_BIO)}…` : parsed.bio)
  } else {
    lines.push("No biography text was found on the Catholic Online page.")
  }
  const others = saints.filter((s) => s.id !== featured.id).map((s) => s.name)
  if (others.length) lines.push("", `Also on this day: ${others.join(" · ")}`)
  return lines.join("\n")
}

export async function saintsOn(opts: { month: number; day: number }): Promise<string> {
  const month = validateMonth(opts.month)
  const day = validateDay(month, opts.day)
  const html = await fetchSofd(month, day)
  const { saints } = parseSofd(html)
  if (!saints.length) return `No saints are listed for ${day} ${MONTHS[month - 1]} on ${SOURCE}.`
  const lines = [`Saints for ${day} ${MONTHS[month - 1]} — ${saints.length}`, ""]
  for (const s of saints) lines.push(`- ${s.name} (id ${s.id})`)
  lines.push("", "Use get_saint with an id for the full biography.")
  return lines.join("\n")
}

export async function getSaint(opts: { saintId: number }): Promise<string> {
  const id = opts.saintId
  if (!Number.isInteger(id) || id < 1 || id > 1000000) {
    throw new SaintsError("saint_id must be an integer between 1 and 1000000")
  }
  const html = await fetchSaint(id)
  const { name, bio } = parseSaintPage(html)
  if (!name && !bio) throw new SaintsError(`No saint page was found for id ${id}`)
  const lines = [name || `Saint ${id}`, `Link: ${CATHOLIC}/saints/saint.php?saint_id=${id}`, ""]
  if (bio) {
    lines.push(bio.length > MAX_BIO ? `${bio.slice(0, MAX_BIO)}…` : bio)
  } else {
    lines.push("No biography text was found on the Catholic Online page.")
  }
  return lines.join("\n")
}

export async function searchSaints(opts: { query: string; limit?: number }): Promise<string> {
  const query = cleanText(opts.query)
  if (query.length < 2) throw new SaintsError("query must be at least 2 characters")
  const limit = opts.limit ?? 10
  if (!Number.isInteger(limit) || limit < 1 || limit > 25) {
    throw new SaintsError("limit must be between 1 and 25")
  }
  const xml = await fetchRss()
  const saints = parseRss(xml)
  if (!saints.length) throw new SaintsError(`${VATICAN_SOURCE} returned no saints`)
  const q = query.toLowerCase()
  const hits: Array<{ saint: RssSaint; score: number }> = []
  for (const saint of saints) {
    const name = saint.name.toLowerCase()
    let score = 0
    if (name === q) score = 4
    else if (name.startsWith(q)) score = 3
    else if (name.includes(q)) score = 2
    else if (saint.summary.toLowerCase().includes(q)) score = 1
    if (score === 0 && saint.feast.toLowerCase().includes(q)) score = 1
    if (score === 0) continue
    hits.push({ saint, score })
  }
  if (!hits.length) return `No saints match "${query}" in the Vatican News saints index (${saints.length} entries).`
  hits.sort((a, b) => b.score - a.score || a.saint.name.localeCompare(b.saint.name))
  const shown = hits.slice(0, limit)
  const lines = [`Saints matching "${query}" — ${hits.length} found`, ""]
  shown.forEach((hit, i) => {
    const s = hit.saint
    lines.push(`${i + 1}. ${s.name}${s.feast ? ` (feast day: ${s.feast})` : ""}`)
    if (s.summary) lines.push(`   ${s.summary}`)
    if (s.link) lines.push(`   ${s.link}`)
  })
  if (hits.length > shown.length) {
    lines.push("", `Showing ${shown.length} of ${hits.length}. Raise limit or use a narrower word.`)
  }
  return lines.join("\n")
}

export async function feastDays(opts: { month: number }): Promise<string> {
  const month = validateMonth(opts.month)
  const html = await fetchFeastMonth(month)
  const parts = html.split(/<a name="\d{4}-\d{2}-\d{2}"><\/a>/i)
  const days: Array<{ day: number; saints: SaintRef[] }> = []
  for (const part of parts) {
    const dayM = /<h2>\s*(\d{1,2})\s*<\/h2>/i.exec(part)
    if (!dayM) continue
    const day = Number(dayM[1])
    if (day < 1 || day > 31) continue
    const saints: SaintRef[] = []
    const seen = new Set<number>()
    const linkRe = /href="\/saints\/saint\.php\?saint_id=(\d+)"[^>]*>([^<]+)<\/a>/gi
    let m: RegExpExecArray | null
    while ((m = linkRe.exec(part))) {
      const id = Number(m[1])
      if (seen.has(id)) continue
      seen.add(id)
      saints.push({ id, name: cleanText(decodeEntities(m[2])) })
    }
    if (saints.length) days.push({ day, saints })
  }
  days.sort((a, b) => a.day - b.day)
  if (!days.length) return `No feast days were found for ${MONTHS[month - 1]} on ${SOURCE}.`
  const total = days.reduce((sum, d) => sum + d.saints.length, 0)
  const lines = [`Feast days in ${MONTHS[month - 1]} — ${days.length} days, ${total} saints`, ""]
  for (const d of days) {
    const names = d.saints.slice(0, 15).map((s) => `${s.name} (${s.id})`)
    const more = d.saints.length > names.length ? ` … +${d.saints.length - names.length} more` : ""
    lines.push(`- ${d.day} ${MONTHS[month - 1]}: ${names.join(", ")}${more}`)
  }
  return lines.join("\n")
}

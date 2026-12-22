/**
 * OpenSSF Scorecard public results API.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Docs: https://api.securityscorecards.dev/
 * Source: https://github.com/ossf/scorecard
 */
const BASE = "https://api.securityscorecards.dev/projects"
const UA = "awesome-servers-mcp/1.0 (openssf-scorecard-mcp)"
const MAX_TEXT = 18000

export class ScorecardError extends Error {}

interface ScorecardCheck {
  name?: string
  score?: number
  reason?: string
  details?: unknown
  documentation?: { url?: string; short?: string }
}

interface ScorecardResult {
  date?: string
  repo?: { name?: string; commit?: string }
  scorecard?: { version?: string; commit?: string }
  score?: number
  checks?: ScorecardCheck[]
}

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

function normalizeRepo(raw: string): string {
  let repo = (raw ?? "").trim()
  if (!repo) throw new ScorecardError("repo must not be empty")
  if (repo.length > 200) throw new ScorecardError("repo must be 200 characters or fewer")
  repo = repo.replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/+$/, "").replace(/\.git$/i, "")
  if (!/^github\.com\//i.test(repo)) {
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) {
      throw new ScorecardError("repo must look like github.com/owner/name or owner/name")
    }
    repo = `github.com/${repo}`
  }
  if (!/^github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/i.test(repo)) {
    throw new ScorecardError("repo must look like github.com/owner/name or owner/name")
  }
  const parts = repo.split("/")
  return `github.com/${parts[1]}/${parts[2]}`.toLowerCase()
}

async function getScorecardRaw(canonical: string): Promise<ScorecardResult> {
  const url = `${BASE}/${canonical}`
  const hit = cache.get(url)
  if (hit !== undefined) return hit as ScorecardResult
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: "application/json", "user-agent": UA } })
    if (!res.ok) {
      if (res.status === 404) throw new ScorecardError(`Scorecard responded HTTP 404: no scorecard result for ${canonical}`)
      throw new ScorecardError(`Scorecard responded HTTP ${res.status}`)
    }
    const data = (await res.json()) as ScorecardResult
    if (!data || typeof data !== "object" || !Array.isArray(data.checks)) {
      throw new ScorecardError("Scorecard returned invalid scorecard data")
    }
    cache.set(url, data)
    return data
  } catch (e) {
    if (e instanceof ScorecardError) throw e
    if ((e as Error).name === "AbortError") throw new ScorecardError("Scorecard request timed out")
    throw new ScorecardError(`Scorecard request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

function normalizeKey(text: string): string {
  return text.toLowerCase().replace(/[\s_-]+/g, "")
}

function fmtDetails(details: unknown): string {
  if (details === null || details === undefined || details === "") return "none"
  if (typeof details === "string") return details.replace(/\s+/g, " ").trim().slice(0, 800)
  if (Array.isArray(details)) {
    return details
      .map((d) => (typeof d === "string" ? d : JSON.stringify(d)))
      .join("; ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 800)
  }
  return JSON.stringify(details).slice(0, 800)
}

function viewerUrl(repo: string): string {
  return `https://securityscorecards.dev/viewer/?uri=${repo}`
}

export async function getScorecard(opts: { repo: string }): Promise<string> {
  const repo = normalizeRepo(opts.repo)
  const sc = await getScorecardRaw(repo)
  const checks = sc.checks ?? []
  const lines = [`# OpenSSF Scorecard — ${repo}`, `Score: ${sc.score ?? "?"} / 10`]
  lines.push(`Date: ${sc.date ?? "unknown"}`)
  if (sc.repo?.commit) lines.push(`Commit: ${sc.repo.commit.slice(0, 12)}`)
  if (sc.scorecard?.version) lines.push(`Scorecard version: ${sc.scorecard.version}`)
  lines.push(`Viewer: ${viewerUrl(repo)}`, "", `Checks (${checks.length}):`)
  for (const c of checks) {
    lines.push(`- ${c.name ?? "?"}: ${c.score ?? "?"}/10${c.reason ? ` — ${c.reason}` : ""}`)
  }
  return cap(lines.join("\n"))
}

export async function getCheck(opts: { repo: string; check: string }): Promise<string> {
  const repo = normalizeRepo(opts.repo)
  const wanted = (opts.check ?? "").trim()
  if (!wanted) throw new ScorecardError("check must not be empty")
  if (wanted.length > 60) throw new ScorecardError("check must be 60 characters or fewer")
  const sc = await getScorecardRaw(repo)
  const checks = sc.checks ?? []
  const key = normalizeKey(wanted)
  const found = checks.find((c) => c.name && normalizeKey(c.name) === key)
  if (!found) {
    const names = checks.map((c) => c.name).filter(Boolean).join(", ")
    throw new ScorecardError(`unknown check "${wanted}" for ${repo}; available checks: ${names || "none"}`)
  }
  const lines = [
    `# ${found.name ?? wanted} — ${repo}`,
    `Score: ${found.score ?? "?"}/10`,
    `Reason: ${found.reason || "n/a"}`,
    `Details: ${fmtDetails(found.details)}`,
  ]
  if (found.documentation?.short) lines.push(`What it checks: ${found.documentation.short}`)
  if (found.documentation?.url) lines.push(`Documentation: ${found.documentation.url}`)
  lines.push("", `Overall score: ${sc.score ?? "?"}/10 (${sc.date ?? "date unknown"})`, `Viewer: ${viewerUrl(repo)}`)
  return cap(lines.join("\n"))
}

export async function compareRepos(opts: { repos: string[] }): Promise<string> {
  if (!Array.isArray(opts.repos) || opts.repos.length < 2 || opts.repos.length > 5) {
    throw new ScorecardError("repos must contain 2 to 5 repository names")
  }
  const canonical = opts.repos.map(normalizeRepo)
  const results = await Promise.all(canonical.map((repo) => getScorecardRaw(repo)))
  const rows = canonical.map((repo, i) => {
    const sc = results[i]
    const checks = sc.checks ?? []
    const below = checks
      .filter((c) => typeof c.score === "number" && c.score < 5)
      .sort((a, b) => (a.score ?? 0) - (b.score ?? 0))
    return { repo, sc, below }
  })
  rows.sort((a, b) => (b.sc.score ?? -Infinity) - (a.sc.score ?? -Infinity))
  const lines = [`OpenSSF Scorecard comparison — ${rows.length} repos`, ""]
  for (const { repo, sc, below } of rows) {
    const weak = below.length
      ? ` — checks below 5/10: ${below.slice(0, 4).map((c) => `${c.name} ${c.score}/10`).join(", ")}${below.length > 4 ? ` (+${below.length - 4} more)` : ""}`
      : ""
    lines.push(`${repo} — ${sc.score ?? "?"}/10 — graded ${sc.date ?? "unknown"}${weak}`)
  }
  lines.push("", "Higher overall score is better. Grades come from OpenSSF Scorecard.")
  return cap(lines.join("\n"))
}

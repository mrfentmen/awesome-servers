/**
 * Zooniverse Panoptes API — public citizen science projects, workflows and subject sets.
 * Keyless: no signup, no API key, no environment variables.
 *
 * Base: https://www.zooniverse.org/api
 * Required headers: Accept: application/vnd.api+json; version=1
 */
const BASE = "https://www.zooniverse.org/api"
const UA = "awesome-servers-mcp/1.0 (zooniverse-mcp)"
const MAX_TEXT = 18000

export class ZooError extends Error {}

type Row = Record<string, unknown>

const cache = new Map<string, unknown>()

export function resetCache(): void {
  cache.clear()
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

async function apiGet<T>(path: string): Promise<T> {
  const url = `${BASE}${path}`
  if (cache.has(url)) return cache.get(url) as T
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        accept: "application/vnd.api+json; version=1",
        "content-type": "application/json",
        "user-agent": UA,
      },
    })
    if (!res.ok) throw new ZooError(`Zooniverse responded HTTP ${res.status}`)
    const raw = await res.text()
    let data: unknown
    try {
      data = JSON.parse(raw)
    } catch {
      throw new ZooError("Zooniverse returned invalid JSON.")
    }
    cache.set(url, data)
    return data as T
  } catch (e) {
    if (e instanceof ZooError) throw e
    if ((e as Error).name === "AbortError") throw new ZooError("Zooniverse request timed out")
    throw new ZooError(`Zooniverse request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function s(v: unknown): string {
  if (typeof v === "string") return v.trim()
  if (typeof v === "number" && Number.isFinite(v)) return String(v)
  return ""
}

function n(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null
}

function clean(v: unknown, max: number): string {
  const t = (typeof v === "string" ? v : "").replace(/\s+/g, " ").trim()
  return t.length > max ? `${t.slice(0, max)}…` : t
}

function dateOnly(v: unknown): string {
  const t = s(v)
  return t ? t.slice(0, 10) : ""
}

function pagination(meta: unknown, key: string): { count: number | null; page: number | null; pageCount: number | null } {
  if (!meta || typeof meta !== "object") return { count: null, page: null, pageCount: null }
  const m = (meta as Record<string, unknown>)[key]
  if (!m || typeof m !== "object") return { count: null, page: null, pageCount: null }
  const o = m as Record<string, unknown>
  return { count: n(o.count), page: n(o.page), pageCount: n(o.page_count) }
}

function pageText(count: number | null, page: number | null, pageCount: number | null): string {
  const parts: string[] = []
  if (count !== null) parts.push(`${count} total`)
  if (page !== null && pageCount !== null) parts.push(`page ${page} of ${pageCount}`)
  return parts.length ? ` (${parts.join(", ")})` : ""
}

function checkPaging(page: number, pageSize: number): void {
  if (!Number.isInteger(page) || page < 1 || page > 100) throw new ZooError("page must be an integer between 1 and 100")
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 20) throw new ZooError("page_size must be an integer between 1 and 20")
}

export async function searchProjects(opts: { query: string; page?: number; page_size?: number }): Promise<string> {
  const query = (opts.query ?? "").trim()
  if (!query) throw new ZooError("query must not be empty")
  if (query.length > 100) throw new ZooError("query must be 100 characters or fewer")
  const page = opts.page ?? 1
  const pageSize = opts.page_size ?? 10
  checkPaging(page, pageSize)
  const params = new URLSearchParams({ search: query, page: String(page), page_size: String(pageSize) })
  const data = await apiGet<{ projects?: Row[]; meta?: unknown }>(`/projects?${params.toString()}`)
  const projects = Array.isArray(data.projects) ? data.projects : []
  const meta = pagination(data.meta, "projects")
  if (!projects.length) return `No Zooniverse projects found matching "${query}".`
  const lines = [`Zooniverse projects matching "${query}"${pageText(meta.count, meta.page, meta.pageCount)}:`, ""]
  for (const p of projects) {
    const name = s(p.display_name) || s(p.title) || "(untitled)"
    const slug = s(p.slug)
    lines.push(`- ${s(p.id)} — ${name}${slug ? ` — slug: ${slug}` : ""}`)
    const stats: string[] = []
    if (n(p.classifications_count) !== null) stats.push(`${p.classifications_count} classifications`)
    if (n(p.subjects_count) !== null) stats.push(`${p.subjects_count} subjects`)
    if (Array.isArray(p.available_languages)) stats.push(`languages: ${p.available_languages.join(", ")}`)
    stats.push(p.live === true ? "live" : "not live")
    lines.push(`  ${stats.join(" | ")}`)
    const desc = clean(p.description, 200)
    if (desc) lines.push(`  ${desc}`)
  }
  lines.push("", "Use get_project with a project id or slug, or list_workflows / list_subject_sets with a project id.")
  return cap(lines.join("\n"))
}

function normalizeProjectKey(raw: string): { kind: "id" | "slug"; value: string } {
  const key = (raw ?? "").trim()
  if (!key) throw new ZooError("project_id must not be empty")
  if (key.length > 120) throw new ZooError("project_id must be 120 characters or fewer")
  if (/^\d+$/.test(key)) return { kind: "id", value: key }
  if (/^[A-Za-z0-9][A-Za-z0-9_-]*\/[A-Za-z0-9][A-Za-z0-9_./-]*$/.test(key)) return { kind: "slug", value: key }
  throw new ZooError("project_id must be a numeric project id (e.g. 1879) or a slug (e.g. zooniverse/galaxy-zoo)")
}

function normalizeNumericId(raw: string, label: string): string {
  const id = (raw ?? "").trim()
  if (!id) throw new ZooError(`${label} must not be empty`)
  if (!/^\d+$/.test(id)) throw new ZooError(`${label} must be a numeric id (e.g. 1879)`)
  return id
}

export async function getProject(opts: { project_id: string }): Promise<string> {
  const key = normalizeProjectKey(opts.project_id)
  const data =
    key.kind === "id"
      ? await apiGet<{ projects?: Row[] }>(`/projects/${key.value}`)
      : await apiGet<{ projects?: Row[] }>(`/projects?slug=${encodeURIComponent(key.value)}`)
  const p = Array.isArray(data.projects) ? data.projects[0] : undefined
  if (!p) return `No Zooniverse project found for "${key.value}".`
  const name = s(p.display_name) || s(p.title) || "(untitled)"
  const lines = [`# ${name} — project ${s(p.id)}`]
  const add = (label: string, value: string) => {
    if (value) lines.push(`${label}: ${value}`)
  }
  add("Slug", s(p.slug))
  add("Live", p.live === true ? "yes" : "no")
  if (n(p.classifications_count) !== null) add("Classifications", String(p.classifications_count))
  if (n(p.classifiers_count) !== null) add("Classifiers", String(p.classifiers_count))
  if (n(p.subjects_count) !== null) {
    const retired = n(p.retired_subjects_count)
    add("Subjects", retired !== null ? `${p.subjects_count} (retired: ${retired})` : String(p.subjects_count))
  }
  if (Array.isArray(p.available_languages) && p.available_languages.length) add("Languages", p.available_languages.join(", "))
  if (Array.isArray(p.tags) && p.tags.length) add("Tags", p.tags.join(", "))
  add("Created", dateOnly(p.created_at))
  add("Updated", dateOnly(p.updated_at))
  add("Launch date", dateOnly(p.launch_date))
  if (s(p.slug)) add("URL", `https://www.zooniverse.org/projects/${s(p.slug)}`)
  const desc = clean(p.description, 300)
  const intro = clean(p.introduction, 400)
  if (desc) lines.push("", `Description: ${desc}`)
  if (intro) lines.push("", `Introduction: ${intro}`)
  lines.push("", `Use list_workflows or list_subject_sets with project_id ${s(p.id)} for more.`)
  return cap(lines.join("\n"))
}

export async function listWorkflows(opts: { project_id: string; page?: number; page_size?: number }): Promise<string> {
  const id = normalizeNumericId(opts.project_id, "project_id")
  const page = opts.page ?? 1
  const pageSize = opts.page_size ?? 10
  checkPaging(page, pageSize)
  const params = new URLSearchParams({ project_ids: id, page: String(page), page_size: String(pageSize) })
  const data = await apiGet<{ workflows?: Row[]; meta?: unknown }>(`/workflows?${params.toString()}`)
  const workflows = Array.isArray(data.workflows) ? data.workflows : []
  const meta = pagination(data.meta, "workflows")
  if (!workflows.length) return `No workflows found for project ${id}.`
  const lines = [`Workflows for project ${id}${pageText(meta.count, meta.page, meta.pageCount)}:`, ""]
  for (const w of workflows) {
    const taskKeys = w.tasks && typeof w.tasks === "object" ? Object.keys(w.tasks as Record<string, unknown>) : []
    const firstTask = s(w.first_task) || taskKeys[0] || "?"
    lines.push(`- ${s(w.id)} — ${s(w.display_name) || "(unnamed)"} — ${w.active === true ? "active" : "inactive"} — first task: ${firstTask} — tasks: ${taskKeys.length}`)
    if (taskKeys.length) lines.push(`  Task keys: ${taskKeys.slice(0, 15).join(", ")}${taskKeys.length > 15 ? `, … (+${taskKeys.length - 15} more)` : ""}`)
    const stats: string[] = []
    stats.push(`Classifications: ${n(w.classifications_count) ?? 0}`)
    stats.push(`Subjects: ${n(w.subjects_count) ?? 0}`)
    if (n(w.retired_set_member_subjects_count) !== null) stats.push(`Retired subjects: ${w.retired_set_member_subjects_count}`)
    stats.push(`Created: ${dateOnly(w.created_at) || "n/a"}`)
    stats.push(`Finished: ${dateOnly(w.finished_at) || "not finished"}`)
    lines.push(`  ${stats.join(" | ")}`)
  }
  lines.push("", "Use list_subject_sets for the subject sets linked to these workflows.")
  return cap(lines.join("\n"))
}

export async function listSubjectSets(opts: { project_id: string; page?: number; page_size?: number }): Promise<string> {
  const id = normalizeNumericId(opts.project_id, "project_id")
  const page = opts.page ?? 1
  const pageSize = opts.page_size ?? 10
  checkPaging(page, pageSize)
  const params = new URLSearchParams({ project_ids: id, page: String(page), page_size: String(pageSize) })
  const data = await apiGet<{ subject_sets?: Row[]; meta?: unknown }>(`/subject_sets?${params.toString()}`)
  const sets = Array.isArray(data.subject_sets) ? data.subject_sets : []
  const meta = pagination(data.meta, "subject_sets")
  if (!sets.length) return `No subject sets found for project ${id}.`
  const lines = [`Subject sets for project ${id}${pageText(meta.count, meta.page, meta.pageCount)}:`, ""]
  for (const st of sets) {
    lines.push(`- ${s(st.id)} — ${s(st.display_name) || "(unnamed)"} — ${n(st.set_member_subjects_count) ?? 0} subjects — created ${dateOnly(st.created_at) || "n/a"}`)
    if (st.metadata && typeof st.metadata === "object" && Object.keys(st.metadata as Record<string, unknown>).length) {
      let metaJson = ""
      try {
        metaJson = JSON.stringify(st.metadata)
      } catch {
        metaJson = ""
      }
      if (metaJson.length > 160) metaJson = `${metaJson.slice(0, 160)}…`
      lines.push(`  Metadata: ${metaJson}`)
    }
  }
  lines.push("", "Source: Zooniverse, https://www.zooniverse.org")
  return cap(lines.join("\n"))
}

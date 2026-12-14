const BASE = "https://data.jsdelivr.com/v1"
const UA = "mrfentmen-jsdelivr-mcp/1.0 (https://github.com/mrfentmen)"
export class JsdelivrError extends Error {}

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    signal: AbortSignal.timeout(30000),
  })
  if (!res.ok) throw new JsdelivrError(`jsDelivr returned HTTP ${res.status}`)
  return (await res.json()) as T
}

export async function packageInfo(args: { name?: string }): Promise<string> {
  const name = (args.name ?? "").trim()
  if (!name) throw new JsdelivrError("Provide an npm package name like lodash")
  const d = await get<any>(`${BASE}/packages/npm/${encodeURIComponent(name)}`)
  if (!d?.versions) throw new JsdelivrError(`Package not found: ${name}`)
  const versions = (d?.versions ?? []) as any[]
  const latestTag = d?.tags?.latest ?? versions[0]?.version ?? ""
  const lines = [
    `Package: ${name}`,
    `Latest: ${latestTag}`,
    `Versions: ${versions.length}`,
  ]
  const recent = versions.slice(0, 12).map((v: any) => v?.version ?? "")
  if (recent.length) lines.push(`Recent: ${recent.join(", ")}`)
  return lines.join("\n")
}

export async function stats(args: { name?: string }): Promise<string> {
  const name = (args.name ?? "").trim()
  if (!name) throw new JsdelivrError("Provide an npm package name")
  const d = await get<any>(`${BASE}/stats/packages/npm/${encodeURIComponent(name)}`)
  if (!d?.hits) throw new JsdelivrError(`No stats for package ${name}`)
  const h = d.hits ?? {}
  const lines = [
    `Package: ${name}`,
    `Total requests: ${h?.total != null ? h.total.toLocaleString() : "n/a"}`,
    `Rank: ${h?.rank != null ? `#${h.rank}` : "n/a"}${h?.typeRank != null ? ` (type #${h.typeRank})` : ""}`,
  ]
  if (d?.versions) lines.push(`Versions tracked: ${d.versions}`)
  return lines.join("\n")
}

// ---- muxC tools:

export async function resolveVersion(args: { package: string; range?: string }): Promise<string> {
  const name = (args.package ?? "").trim()
  if (!name) throw new JsdelivrError("Provide an npm package name like express")
  const specifier = (args.range ?? "").trim() || "latest"
  const d = await get<any>(`${BASE}/packages/npm/${encodeURIComponent(name)}/resolved?specifier=${encodeURIComponent(specifier)}`)
  if (!d?.version) throw new JsdelivrError(`jsDelivr could not resolve "${specifier}" for ${name}`)
  const meta = await get<any>(`${BASE}/packages/npm/${encodeURIComponent(name)}`)
  const tags = (meta?.tags ?? {}) as Record<string, string>
  const tag = Object.entries(tags).find(([, v]) => v === d.version)
  return [
    `${name} ${specifier} resolves to ${d.version}`,
    tag ? `Dist-tag: ${tag[0]} -> ${d.version}` : "Dist-tag: none points at this version",
    `CDN: https://cdn.jsdelivr.net/npm/${name}@${d.version}/`,
  ].join("\n")
}

function countFiles(nodes: Array<{ type?: string; files?: unknown[] }>): number {
  let n = 0
  for (const node of nodes) {
    if (node.type === "file") n++
    else if (Array.isArray(node.files)) n += countFiles(node.files as Array<{ type?: string; files?: unknown[] }>)
  }
  return n
}

export async function versionDetail(args: { package: string; version: string }): Promise<string> {
  const name = (args.package ?? "").trim()
  const version = (args.version ?? "").trim()
  if (!name) throw new JsdelivrError("Provide an npm package name like express")
  if (!version) throw new JsdelivrError("Provide an exact version such as 4.22.3")
  const d = await get<any>(`${BASE}/packages/npm/${encodeURIComponent(name)}@${encodeURIComponent(version)}`)
  const files = (d?.files ?? []) as Array<{ type?: string; name?: string; files?: unknown[] }>
  if (!files.length) throw new JsdelivrError(`${name}@${version} is empty or was not found on jsDelivr`)
  const top = files.map((f) => `${f.name ?? "?"}${f.type === "directory" ? "/" : ""}`)
  return [
    `${d?.name ?? name} ${d?.version ?? version}`,
    `Files: ${countFiles(files)} | Top-level entries: ${files.length}`,
    `Top level: ${top.join(", ")}`,
    `CDN: https://cdn.jsdelivr.net/npm/${name}@${d?.version ?? version}/`,
  ].join("\n")
}

export async function versionList(args: { package: string; limit?: number }): Promise<string> {
  const name = (args.package ?? "").trim()
  if (!name) throw new JsdelivrError("Provide an npm package name like express")
  const limit = bound(args.limit, 20, 200)
  const d = await get<any>(`${BASE}/packages/npm/${encodeURIComponent(name)}`)
  const versions = ((d?.versions ?? []) as Array<{ version?: string }>).map((v) => v?.version ?? "").filter(Boolean)
  if (!versions.length) throw new JsdelivrError(`jsDelivr lists no versions for ${name}`)
  const tags = (d?.tags ?? {}) as Record<string, string>
  const byVersion = new Map<string, string[]>()
  for (const [tag, version] of Object.entries(tags)) {
    const list = byVersion.get(version) ?? []
    list.push(tag)
    byVersion.set(version, list)
  }
  const registry = await get<any>(`https://registry.npmjs.org/${encodeURIComponent(name)}`).catch(() => null)
  const shown = versions.slice(0, limit)
  return [
    `${name}: ${versions.length} version(s) on jsDelivr, newest first, showing ${shown.length}.`,
    `Dist-tags: ${Object.entries(tags).map(([t, v]) => `${t}=${v}`).join(", ") || "none"}`,
    ...shown.map((v, i) => {
      const marked = byVersion.get(v)
      const deprecated = registry?.versions?.[v]?.deprecated
      const notes = [
        marked ? `tag ${marked.join("/")}` : "",
        deprecated ? `DEPRECATED: ${String(deprecated).slice(0, 140)}` : "",
      ].filter(Boolean)
      return `${i + 1}. ${v}${notes.length ? ` — ${notes.join(" | ")}` : ""}`
    }),
    versions.length > shown.length ? `...and ${versions.length - shown.length} older version(s).` : "",
  ].filter(Boolean).join("\n")
}

function bound(value: number | undefined, fallback: number, max: number): number {
  return Math.max(1, Math.min(Math.round(value ?? fallback), max))
}

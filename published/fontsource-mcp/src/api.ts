const BASE = 'https://api.fontsource.org/v1/fonts';

export interface ListArgs {
  search?: string;
  limit?: number;
}

export async function list(args: ListArgs = {}): Promise<string> {
  const res = await fetch(BASE, {
    headers: { 'User-Agent': 'mrfentmen-fontsource-mcp/1.0', Accept: 'application/json' },
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`Fontsource returned ${res.status}`);
  const rows = (await res.json()) as Array<Record<string, unknown>>;
  const q = (args.search ?? '').trim().toLowerCase();
  const limit = Math.max(1, Math.min(args.limit ?? 20, 100));
  const filtered = q
    ? rows.filter((f) => String(f.id ?? f.family ?? '').toLowerCase().includes(q))
    : rows;
  const shown = filtered.slice(0, limit);
  if (!shown.length) return `No fonts match "${q}".`;
  return `Fontsource fonts (${shown.length} shown):\n` +
    shown.map((f, i) => `${i + 1}. ${f.id ?? f.family ?? 'unknown'}`).join('\n');
}

// ---- muxF tools:
const FONTS = 'https://api.fontsource.org/v1/fonts'

interface FontRow {
  id?: string
  family?: string
  subsets?: string[]
  weights?: number[]
  styles?: string[]
  defSubset?: string
  variable?: boolean
  lastModified?: string
  category?: string
  license?: string
  type?: string
  source?: string
  npmVersion?: string
  version?: string
  unicodeRange?: Record<string, string>
  variants?: Record<string, unknown>
}

function bound(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(Math.floor(n), max))
}

async function catalogue(): Promise<FontRow[]> {
  const res = await fetch(FONTS, {
    headers: { 'User-Agent': 'mrfentmen-fontsource-mcp/1.0', Accept: 'application/json' },
    signal: AbortSignal.timeout(25000),
  })
  if (!res.ok) throw new Error(`Fontsource returned ${res.status}`)
  const rows = (await res.json()) as FontRow[]
  if (!Array.isArray(rows) || !rows.length) throw new Error('Fontsource returned no fonts.')
  return rows
}

function or(value: unknown): string {
  return typeof value === 'string' && value.trim() ? value.trim() : 'not reported'
}

function tally<T>(map: Map<T, number>, cap: number): string {
  if (!map.size) return 'not reported'
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))
    .slice(0, cap)
    .map(([k, n]) => `${k} ${n}`)
    .join(', ')
}

/** Which fonts carry a given language or script subset, and which of the catalogue do not. */
export async function subsetFinder(args: { subset?: string; limit?: number }): Promise<string> {
  const subset = (args.subset ?? '').trim().toLowerCase()
  if (!subset) return 'Provide a subset name, for example cyrillic, arabic, greek, vietnamese or devanagari.'
  const limit = bound(args.limit, 1, 60, 20)
  const rows = await catalogue()
  const hits = rows.filter((f) => (f.subsets ?? []).map((s) => s.toLowerCase()).includes(subset))
  const known = new Set<string>()
  for (const f of rows) for (const s of f.subsets ?? []) known.add(s.toLowerCase())
  if (!known.has(subset)) {
    return `"${subset}" is not a subset any Fontsource font names. The catalogue names ${known.size} distinct subsets, including ${[...known].sort().slice(0, 24).join(', ')}.`
  }
  const categories = new Map<string, number>()
  for (const f of hits) categories.set(or(f.category), (categories.get(or(f.category)) ?? 0) + 1)
  const variable = hits.filter((f) => f.variable).length
  const families = hits.filter((f) => f.family !== f.id)
  return [
    `Fonts carrying the "${subset}" subset: ${hits.length} of ${rows.length} (${((hits.length / rows.length) * 100).toFixed(1)}%)`,
    `Not carrying it: ${rows.length - hits.length}`,
    `Variable among them: ${variable} of ${hits.length}`,
    `Categories: ${tally(categories, 8)}`,
    `Fonts with a display name different from their id: ${families.length}`,
    ...hits.slice(0, limit).map((f, i) => `${i + 1}. ${f.id}${f.family && f.family !== f.id ? ` (${f.family})` : ''} | ${or(f.category)} | ${or(f.license)} | variable ${f.variable ? 'yes' : 'no'}`),
    hits.length > limit ? `... and ${hits.length - limit} more font(s).` : '',
    `Install one with: npm add @fontsource/${hits[0]?.id ?? '<font id>'}`,
  ].join('\n')
}

export async function fontCensus(args: { limit?: number }): Promise<string> {
  const cap = bound(args.limit, 1, 20, 8)
  const rows = await catalogue()
  const spread = (pick: (f: FontRow) => string | undefined) => {
    const m = new Map<string, number>()
    for (const f of rows) {
      const key = or(pick(f))
      m.set(key, (m.get(key) ?? 0) + 1)
    }
    return tally(m, cap)
  }
  const total = rows.length
  const variable = rows.filter((f) => f.variable).length
  const italic = rows.filter((f) => (f.styles ?? []).includes("italic")).length
  const weights = rows.map((f) => (f.weights ?? []).length).filter((n) => n > 0)
  const minWeight = weights.length ? Math.min(...weights) : 0
  const maxWeight = weights.length ? Math.max(...weights) : 0
  const distinct = (pick: (f: FontRow) => string[] | undefined) => {
    const s = new Set<string>()
    for (const f of rows) for (const v of pick(f) ?? []) s.add(v)
    return s.size
  }
  return [
    `Fontsource catalogue: ${total} font(s).`,
    `Variable: ${variable} (${((variable / total) * 100).toFixed(1)}%) | with an italic: ${italic}`,
    `Categories: ${spread((f) => f.category)}`,
    `Licences: ${spread((f) => f.license)}`,
    `Source types: ${spread((f) => f.type)}`,
    `Default subsets: ${spread((f) => f.defSubset)}`,
    `Distinct subsets across the catalogue: ${distinct((f) => f.subsets)} | distinct styles: ${distinct((f) => f.styles)}`,
    `Weight files per font: ${minWeight} at the low end, ${maxWeight} at the high end`,
    `Display names that differ from the id: ${rows.filter((f) => f.family && f.family !== f.id).length}`,
  ].join("\n")
}

export async function fontDetails(args: { id: string; limit?: number }): Promise<string> {
  const id = (args.id ?? "").trim().toLowerCase()
  if (!id) throw new Error("Provide a Fontsource font id, for example inter.")
  const limit = bound(args.limit, 1, 12, 6)
  const res = await fetch(`${FONTS}/${encodeURIComponent(id)}`, {
    headers: { "User-Agent": "mrfentmen-fontsource-mcp/1.0", Accept: "application/json" },
    signal: AbortSignal.timeout(25000),
  })
  if (res.status === 404) throw new Error(`Fontsource has no font with id "${id}".`)
  if (!res.ok) throw new Error(`Fontsource returned ${res.status}`)
  const f = (await res.json()) as FontRow
  const ranges = Object.entries(f.unicodeRange ?? {})
  const variants = Object.keys(f.variants ?? {})
  return [
    `${f.id ?? id} — ${f.family ?? "no display name"}`,
    `Category: ${or(f.category)} | Licence: ${or(f.license)} | Source type: ${or(f.type)}`,
    `Upstream source: ${or(f.source)}`,
    `Variable: ${f.variable ? "yes" : "no"} | Weights: ${(f.weights ?? []).join(", ") || "not reported"}`,
    `Styles: ${(f.styles ?? []).join(", ") || "not reported"} | Default subset: ${or(f.defSubset)}`,
    `Subsets: ${(f.subsets ?? []).join(", ") || "not reported"}`,
    `Spec version: ${or(f.version)} | npm version: ${or(f.npmVersion)} | Last modified: ${or(f.lastModified)}`,
    `Variant files: ${variants.length}${variants.length ? ` (${variants.slice(0, limit).join(", ")}${variants.length > limit ? ", ..." : ""})` : ""}`,
    `Unicode ranges: ${ranges.length}`,
    ...ranges.slice(0, limit).map(([subset, range]) => `  ${subset}: ${range}`),
  ].join("\n")
}

/**
 * IAEA LiveChart of Nuclides — nuclear structure and decay data.
 * Keyless: no signup, no API key, no environment variables.
 *
 * API guide: https://www-nds.iaea.org/relnsd/vcharthtml/api_v0_guide.html
 * Data is returned as CSV.
 */
const BASE = "https://nds.iaea.org/relnsd/v1/data"
const UA = "awesome-servers-mcp/1.0 (iaea-livechart-mcp)"
const MAX_TEXT = 18000

export class LiveChartError extends Error {}

type Row = Record<string, string>

const cache = new Map<string, Row[]>()

export function resetCache(): void {
  cache.clear()
}

export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        cell += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ",") {
      row.push(cell)
      cell = ""
    } else if (ch === "\n") {
      row.push(cell)
      cell = ""
      rows.push(row)
      row = []
    } else if (ch !== "\r") {
      cell += ch
    }
  }
  if (cell !== "" || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows
}

export function parseCsv(text: string): Row[] {
  const rows = parseCsvRows(text.replace(/^\uFEFF/, ""))
  if (!rows.length) return []
  const header = rows[0].map((h) => h.trim())
  const out: Row[] = []
  for (const r of rows.slice(1)) {
    if (!r.some((c) => c.trim() !== "")) continue
    const o: Row = {}
    header.forEach((h, i) => {
      o[h] = (r[i] ?? "").trim()
    })
    out.push(o)
  }
  return out
}

function normalizeNuclide(raw: string): string {
  const n = (raw ?? "").trim().toLowerCase()
  if (!n) throw new LiveChartError("nuclide must not be empty")
  if (!/^\d{1,3}[a-z]{1,2}$/.test(n)) {
    throw new LiveChartError("nuclide must look like 60ni, 4he or 235u (mass number then element symbol)")
  }
  return n
}

function normalizeRadTypes(raw: string | undefined): string {
  const value = (raw ?? "g").trim().toLowerCase()
  if (!value) throw new LiveChartError("rad_types must not be empty")
  const parts = value.split(",").map((p) => p.trim())
  const allowed = ["a", "bp", "bm", "g", "e", "x"]
  for (const p of parts) {
    if (!allowed.includes(p)) {
      throw new LiveChartError("rad_types must be a comma-separated list of: a (alpha), bp (beta+), bm (beta-), g (gamma), e (electron), x (X-ray)")
    }
  }
  return parts.join(",")
}

function optNum(raw: string | undefined): number | null {
  if (raw === undefined || raw === "") return null
  const n = Number(raw)
  return Number.isFinite(n) ? n : null
}

async function fetchRows(field: string, nuclide: string, extra?: Record<string, string>): Promise<Row[]> {
  const params = new URLSearchParams({ fields: field, nuclides: nuclide, ...extra })
  const url = `${BASE}?${params.toString()}`
  const hit = cache.get(url)
  if (hit) return hit
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: "text/csv,text/plain,*/*", "user-agent": UA } })
    if (!res.ok) throw new LiveChartError(`IAEA LiveChart responded HTTP ${res.status}`)
    const text = await res.text()
    const header = text.replace(/^\uFEFF/, "").trimStart().split(/\r?\n/, 1)[0] ?? ""
    if (!header.includes(",")) {
      throw new LiveChartError(
        `IAEA LiveChart returned no data for nuclide ${nuclide} (${field}). Check the mass number and element symbol, e.g. 60ni, 4he, 235u.`
      )
    }
    const rows = parseCsv(text)
    if (!rows.length) throw new LiveChartError(`IAEA LiveChart returned no rows for ${nuclide}`)
    cache.set(url, rows)
    return rows
  } catch (e) {
    if (e instanceof LiveChartError) throw e
    if ((e as Error).name === "AbortError") throw new LiveChartError("IAEA LiveChart request timed out")
    throw new LiveChartError(`IAEA LiveChart request failed: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

function cap(text: string): string {
  if (text.length <= MAX_TEXT) return text
  return `${text.slice(0, MAX_TEXT)}\n\n… [truncated: ${text.length} characters total]`
}

function fmtNum(v: number | null): string {
  if (v === null) return "n/a"
  return String(v)
}

function withUnc(value: string, unc: string | undefined): string {
  if (!value) return ""
  const u = unc ? ` ± ${unc}` : ""
  return `${value}${u}`
}

function halfLife(r: Row): string {
  if (!r.half_life) return ""
  const op = r.operator_hl ? `${r.operator_hl} ` : ""
  const unit = r.unit_hl ? ` ${r.unit_hl}` : ""
  return `${op}${r.half_life}${unit}`.trim()
}

function decayModes(r: Row): string {
  const parts: string[] = []
  for (const i of [1, 2, 3]) {
    const mode = r[`decay_${i}`]
    if (!mode) continue
    const pct = r[`decay_${i}_%`]
    parts.push(pct ? `${mode} ${pct}%` : mode)
  }
  return parts.join("; ")
}

function qLine(label: string, value: string | undefined, unc: string | undefined): string {
  if (!value) return ""
  return `${label}: ${withUnc(value, unc)} keV`
}

export async function getGroundState(opts: { nuclide: string }): Promise<string> {
  const id = normalizeNuclide(opts.nuclide)
  const rows = await fetchRows("ground_states", id)
  const r = rows[0]
  const title = `${r.symbol ?? "?"}-${Number(r.z ?? 0) + Number(r.n ?? 0)} (Z=${r.z ?? "?"}, N=${r.n ?? "?"})`
  const lines = [`# ${title} — ground state`]
  const push = (label: string, value: string) => {
    if (value) lines.push(`${label}: ${value}`)
  }
  push("Spin-parity", r.jp || "")
  push("Half-life", halfLife(r))
  if (r.half_life_sec) push("Half-life (seconds)", r.half_life_sec)
  if (r.abundance) push("Abundance", withUnc(r.abundance, r.unc_a) + "%")
  push("Charge radius", r.radius ? withUnc(r.radius, r.unc_r) + " fm" : "")
  push("Decay modes", decayModes(r))
  push("Binding energy / A", r.binding ? withUnc(r.binding, r.unc_ba) + " keV" : "")
  push("Mass excess", r.massexcess ? withUnc(r.massexcess, r.unc_me) + " keV" : "")
  if (r.atomic_mass) {
    const mass = optNum(r.atomic_mass)
    const micro = mass === null ? r.atomic_mass : String(mass)
    push("Atomic mass", `${withUnc(micro, r.unc_am)} micro-u`)
  }
  const qs = [
    qLine("Beta- Q-value", r.qbm, r.unc_qb),
    qLine("Electron capture Q-value", r.qec, r.unc_qec),
    qLine("Alpha Q-value", r.qa, r.unc_qa),
    qLine("Beta-delayed neutron Q-value", r.qbm_n, r.unc_qbmn),
    qLine("Neutron separation energy", r.sn, r.unc_sn),
    qLine("Proton separation energy", r.sp, r.unc_sp),
  ].filter(Boolean)
  if (qs.length) {
    lines.push("", "Q-values and separation energies:")
    for (const q of qs) lines.push(`- ${q}`)
  }
  if (r.magnetic_dipole || r.electric_quadrupole) {
    lines.push("")
    if (r.magnetic_dipole) lines.push(`Magnetic dipole: ${withUnc(r.magnetic_dipole, r.unc_md)} μN`)
    if (r.electric_quadrupole) lines.push(`Electric quadrupole: ${withUnc(r.electric_quadrupole, r.unc_eq)} barn`)
  }
  if (r.discovery) lines.push("", `Year of discovery: ${r.discovery}`)
  lines.push("", "Source: IAEA LiveChart of Nuclides, https://nds.iaea.org/relnsd/vcharthtml/VChartHTML.html")
  return cap(lines.join("\n"))
}

export async function getLevels(opts: { nuclide: string; limit?: number }): Promise<string> {
  const id = normalizeNuclide(opts.nuclide)
  const limit = opts.limit ?? 15
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new LiveChartError("limit must be an integer between 1 and 100")
  const rows = await fetchRows("levels", id)
  const shown = rows.slice(0, limit)
  const lines = [
    `# ${id.toUpperCase()} — energy levels (${rows.length} total${rows.length > shown.length ? `, showing first ${shown.length}` : ""})`,
    "",
  ]
  for (const r of shown) {
    const idx = r.idx ?? "?"
    const energy = r.energy ? withUnc(r.energy, r.unc_e) + " keV" : "n/a"
    const jp = r.jp || "?"
    const hl = halfLife(r)
    const dec = decayModes(r)
    let line = `- #${idx} — ${energy} — ${jp}`
    if (hl) line += ` — half-life ${hl}`
    if (dec) line += ` — decays ${dec}`
    lines.push(line)
  }
  lines.push("", "Energies are in keV above the ground state. Source: IAEA LiveChart / ENSDF.")
  return cap(lines.join("\n"))
}

export async function getGammas(opts: { nuclide: string; limit?: number }): Promise<string> {
  const id = normalizeNuclide(opts.nuclide)
  const limit = opts.limit ?? 20
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new LiveChartError("limit must be an integer between 1 and 100")
  const rows = await fetchRows("gammas", id)
  const sorted = [...rows].sort((a, b) => (optNum(a.energy) ?? 0) - (optNum(b.energy) ?? 0))
  const shown = sorted.slice(0, limit)
  const lines = [
    `# ${id.toUpperCase()} — gamma transitions (${rows.length} total${rows.length > shown.length ? `, showing first ${shown.length}` : ""})`,
    "",
  ]
  for (const r of shown) {
    const energy = r.energy ? withUnc(r.energy, r.unc_en) + " keV" : "n/a"
    const inten = r.relative_intensity ? withUnc(r.relative_intensity, r.unc_ri) : "n/a"
    const mult = r.multipolarity || "?"
    const mix = r.mixing_ratio ? ` (mixing ${withUnc(r.mixing_ratio, r.unc_mr)})` : ""
    const from = `${r.start_level_jp || "?"} @ ${r.start_level_energy || "?"} keV`
    const to = `${r.end_level_jp || "?"} @ ${r.end_level_energy || "?"} keV`
    const conv = r.tot_conv_coeff ? ` — α ${r.tot_conv_coeff}` : ""
    lines.push(`- ${energy} — intensity ${inten} — ${mult}${mix} — ${from} -> ${to}${conv}`)
  }
  lines.push("", "Gamma energy in keV; intensity relative to 100 for the strongest line in the set. Source: IAEA LiveChart / ENSDF.")
  return cap(lines.join("\n"))
}

const RAD_NAMES: Record<string, string> = {
  a: "alpha",
  bp: "beta+",
  bm: "beta-",
  g: "gamma",
  e: "electron",
  x: "X-ray",
}

export async function getDecayRadiation(opts: { nuclide: string; rad_types?: string; limit?: number }): Promise<string> {
  const id = normalizeNuclide(opts.nuclide)
  const radTypes = normalizeRadTypes(opts.rad_types)
  const limit = opts.limit ?? 20
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new LiveChartError("limit must be an integer between 1 and 100")
  const rows = await fetchRows("decay_rads", id, { rad_types: radTypes })
  const sorted = [...rows].sort((a, b) => (optNum(a.energy) ?? 0) - (optNum(b.energy) ?? 0))
  const shown = sorted.slice(0, limit)
  const label = radTypes
    .split(",")
    .map((t) => RAD_NAMES[t] ?? t)
    .join(" + ")
  const lines = [
    `# ${id.toUpperCase()} — decay radiation (${label}) — ${rows.length} lines${rows.length > shown.length ? `, showing first ${shown.length}` : ""}`,
    "",
  ]
  for (const r of shown) {
    const energy = r.energy ? withUnc(r.energy, r.unc_en) + " keV" : "n/a"
    const inten = r.intensity ? withUnc(r.intensity, r.unc_i) + "%" : "n/a"
    const dec = r.decay ? `${r.decay}${r["decay_%"] ? ` (${r["decay_%"]}%)` : ""}` : "?"
    const mult = r.multipolarity ? ` — ${r.multipolarity}` : ""
    const q = r.q ? ` — Q ${r.q} keV` : ""
    lines.push(`- ${energy} — intensity ${inten} — ${dec}${mult}${q}`)
  }
  lines.push("", "Energy in keV; intensity per 100 decays of the parent. Source: IAEA LiveChart / ENSDF.")
  return cap(lines.join("\n"))
}

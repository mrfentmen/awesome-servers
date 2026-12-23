import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import {
  getDecayRadiation,
  getGammas,
  getGroundState,
  getLevels,
  parseCsvRows,
  resetCache,
} from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

function csv(header, rows) {
  const cols = header.split(",")
  return [header, ...rows.map((r) => cols.map((c) => (r[c] ?? "")).join(","))].join("\n")
}

const GS_HEADER =
  "z,n,symbol,radius,unc_r,abundance,unc_a,energy_shift,energy,unc_e,ripl_shift,jp,half_life,operator_hl,unc_hl,unit_hl,half_life_sec,unc_hls,decay_1,decay_1_%,unc_1,decay_2,decay_2_%,unc_2,decay_3,decay_3_%,unc_3,isospin,magnetic_dipole,unc_md,electric_quadrupole,unc_eq,qbm,unc_qb,qbm_n,unc_qbmn,qa,unc_qa,qec,unc_qec,sn,unc_sn,sp,unc_sp,binding,unc_ba,atomic_mass,unc_am,massexcess,unc_me,discovery"

const GS = csv(GS_HEADER, [
  {
    z: "28",
    n: "32",
    symbol: "Ni",
    radius: "3.8118",
    unc_r: "0.0016",
    abundance: "26.2231",
    unc_a: "0.0150",
    jp: "0+",
    half_life: "STABLE",
    isospin: "0",
    qbm: "-6127.981",
    unc_qb: "1.5735",
    qbm_n: "-16186.1070",
    unc_qbmn: "0.4004",
    qa: "-6290.9959",
    unc_qa: "0.2580",
    qec: "-2822.806",
    unc_qec: "0.536",
    sn: "11387.7284",
    unc_sn: "0.0498",
    sp: "9532.3764",
    unc_sp: "0.2003",
    binding: "8780.7769",
    unc_ba: "0.0059",
    atomic_mass: "59930785.129",
    unc_am: "0.378",
    massexcess: "-64473.0",
    unc_me: "3.0",
    discovery: "1915",
  },
])

const CO_GS = csv(GS_HEADER, [
  {
    z: "27",
    n: "33",
    symbol: "Co",
    jp: "5+",
    half_life: "1925.28",
    unit_hl: "d",
    half_life_sec: "166344192",
    decay_1: "B-",
    "decay_1_%": "100",
    decay_2: "IT",
    "decay_2_%": "0.25",
    magnetic_dipole: "4.7",
  },
])

const LEVELS_HEADER =
  "z,n,symbol,idx,energy_shift,energy,unc_e,ripl_shift,jp,jp_order,half_life,operator_hl,unc_hl,unit_hl,half_life_sec,unc_hls,decay_1,decay_1_%,unc_1,decay_2,decay_2_%,unc_2,decay_3,decay_3_%,unc_3,isospin,magnetic_dipole,unc_mn,electric_quadrupole,unc_eq"

const LEVELS = csv(LEVELS_HEADER, [
  { z: "2", n: "2", symbol: "He", idx: "0", energy: "0", jp: "0+", jp_order: "1", half_life: "STABLE" },
  { z: "2", n: "2", symbol: "He", idx: "1", energy: "20210", jp: "0+", jp_order: "2", half_life: "0.50", unit_hl: "MeV", half_life_sec: "9.124754301427714e-22", decay_1: "P", "decay_1_%": "100" },
  { z: "2", n: "2", symbol: "He", idx: "2", energy: "21010", jp: "0-", half_life: "0.84", unit_hl: "MeV", decay_1: "P", "decay_1_%": "76", decay_2: "N", "decay_2_%": "24", unc_e: "5" },
])

const GAMMAS_HEADER =
  "z,n,symbol,start_level_idx,start_level_energy,unc_sle,start_level_jp,end_level_idx,end_level_energy,unc_ele,end_level_jp,gamma_idx,energy,unc_en,relative_intensity,unc_ri,multipolarity,mixing_ratio,unc_mr,tot_conv_coeff"

const GAMMAS = csv(GAMMAS_HEADER, [
  { z: "28", n: "32", symbol: "Ni", start_level_jp: "2+", start_level_energy: "1332.514", end_level_jp: "0+", end_level_energy: "0", gamma_idx: "0", energy: "1332.501", unc_en: "0.005", relative_intensity: "100", multipolarity: "E2", tot_conv_coeff: "0.0001625" },
  { z: "28", n: "32", symbol: "Ni", start_level_jp: "2+", start_level_energy: "2158.632", end_level_jp: "2+", end_level_energy: "1332.514", gamma_idx: "0", energy: "826.06", unc_en: "0.03", relative_intensity: "100", unc_ri: "2.4", multipolarity: "M1+E2", mixing_ratio: "0.9", unc_mr: "0.3", tot_conv_coeff: "0.000337" },
])

const DECAY_HEADER =
  "energy,unc_en,intensity,unc_i,start_level_hl,start_level_energy,end_level_hl,end_level_energy,multipolarity,mixing_ratio,unc_mr,conversion_coeff,unc_cc,p_z,p_n,p_symbol,p_energy_shift,p_energy,unc_pe,jp,half_life,operator_hl,unc_hl,unit_hl,half_life_sec,unc_hls,decay,decay_%,unc_d,q,unc_q"

const DECAY = csv(DECAY_HEADER, [
  { energy: "347.14", unc_en: "0.07", intensity: "0.0075", unc_i: "0.0004", multipolarity: "[E2]", conversion_coeff: "0.00557", jp: "5+", half_life: "1925.28", unit_hl: "d", decay: "B-", "decay_%": "100", q: "2822.81" },
  { energy: "58.603", unc_en: "0.007", intensity: "2.07", unc_i: "0.03", multipolarity: "M3+(E4)", mixing_ratio: "0.02", conversion_coeff: "47.3", jp: "2+", half_life: "10.467", unit_hl: "m", decay: "IT", "decay_%": "99.75" },
])

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = new URL(String(rawUrl))
    const fields = u.searchParams.get("fields")
    const nuclide = u.searchParams.get("nuclides")
    if (fields === "ground_states" && nuclide === "60ni") return new Response(GS, { status: 200 })
    if (fields === "ground_states" && nuclide === "60co") return new Response(CO_GS, { status: 200 })
    if (fields === "levels" && nuclide === "4he") return new Response(LEVELS, { status: 200 })
    if (fields === "gammas" && nuclide === "60ni") return new Response(GAMMAS, { status: 200 })
    if (fields === "decay_rads" && nuclide === "60co" && u.searchParams.get("rad_types") === "g") return new Response(DECAY, { status: 200 })
    if (nuclide === "zz" || nuclide === "999xx") return new Response("0", { status: 200 })
    return new Response("1", { status: 404 })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("parseCsvRows handles quotes, commas and newlines", () => {
  const rows = parseCsvRows('a,b,c\n1,"x,y",3\n"line1\nline2",5,6\n')
  assert.deepEqual(rows[0], ["a", "b", "c"])
  assert.deepEqual(rows[1], ["1", "x,y", "3"])
  assert.deepEqual(rows[2], ["line1\nline2", "5", "6"])
})

test("get_ground_state formats nuclide properties and Q-values", async () => {
  const out = await getGroundState({ nuclide: "60Ni" })
  assert.match(out, /^# Ni-60 \(Z=28, N=32\) — ground state$/m)
  assert.match(out, /^Spin-parity: 0\+$/m)
  assert.match(out, /^Half-life: STABLE$/m)
  assert.match(out, /^Abundance: 26\.2231 ± 0\.0150%$/m)
  assert.match(out, /^Charge radius: 3\.8118 ± 0\.0016 fm$/m)
  assert.match(out, /^Binding energy \/ A: 8780\.7769 ± 0\.0059 keV$/m)
  assert.match(out, /^Mass excess: -64473\.0 ± 3\.0 keV$/m)
  assert.match(out, /^Atomic mass: 59930785\.129 ± 0\.378 micro-u$/m)
  assert.match(out, /^- Beta- Q-value: -6127\.981 ± 1\.5735 keV$/m)
  assert.match(out, /^- Electron capture Q-value: -2822\.806 ± 0\.536 keV$/m)
  assert.match(out, /^Year of discovery: 1915$/m)

  const co = await getGroundState({ nuclide: "60co" })
  assert.match(co, /^Half-life: 1925\.28 d$/m)
  assert.match(co, /^Decay modes: B- 100%; IT 0\.25%$/m)
  assert.match(co, /^Magnetic dipole: 4\.7 μN$/m)
  await assert.rejects(() => getGroundState({ nuclide: "999xx" }), /returned no data for nuclide 999xx/)
  await assert.rejects(() => getGroundState({ nuclide: "zz" }), /nuclide must look like 60ni/)
  await assert.rejects(() => getGroundState({ nuclide: "bad!" }), /nuclide must look like 60ni/)
  await assert.rejects(() => getGroundState({ nuclide: "" }), /must not be empty/)
})

test("get_levels, get_gammas and get_decay_radiation format and limit rows", async () => {
  const lv = await getLevels({ nuclide: "4he", limit: 2 })
  assert.match(lv, /^# 4HE — energy levels \(3 total, showing first 2\)$/m)
  assert.match(lv, /^- #0 — 0 keV — 0\+ — half-life STABLE$/m)
  assert.match(lv, /^- #1 — 20210 keV — 0\+ — half-life 0\.50 MeV — decays P 100%$/m)
  assert.doesNotMatch(lv, /#2 —/)
  const lvAll = await getLevels({ nuclide: "4he" })
  assert.match(lvAll, /^- #2 — 21010 ± 5 keV — 0- — half-life 0\.84 MeV — decays P 76%; N 24%$/m)

  const gm = await getGammas({ nuclide: "60ni", limit: 1 })
  assert.match(gm, /^# 60NI — gamma transitions \(2 total, showing first 1\)$/m)
  assert.match(gm, /^- 826\.06 ± 0\.03 keV — intensity 100 ± 2\.4 — M1\+E2 \(mixing 0\.9 ± 0\.3\) — 2\+ @ 2158\.632 keV -> 2\+ @ 1332\.514 keV — α 0\.000337$/m)
  assert.doesNotMatch(gm, /1332\.501/)

  const dr = await getDecayRadiation({ nuclide: "60co", rad_types: "g", limit: 1 })
  assert.match(dr, /^# 60CO — decay radiation \(gamma\) — 2 lines, showing first 1$/m)
  assert.match(dr, /^- 58\.603 ± 0\.007 keV — intensity 2\.07 ± 0\.03% — IT \(99\.75%\) — M3\+\(E4\)$/m)

  await assert.rejects(() => getDecayRadiation({ nuclide: "60co", rad_types: "q" }), /rad_types must be a comma-separated list/)
  await assert.rejects(() => getLevels({ nuclide: "4he", limit: 0 }), /limit must be an integer between 1 and 100/)
  await assert.rejects(() => getGammas({ nuclide: "4he" }), /responded HTTP 404/)
})

test("caching and HTTP errors are clear", async () => {
  await getGroundState({ nuclide: "60ni" })
  await getGroundState({ nuclide: "60ni" })
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("down", { status: 503 })
  await assert.rejects(() => getGroundState({ nuclide: "60ni" }), /IAEA LiveChart responded HTTP 503/)
  resetCache()
  globalThis.fetch = async () => {
    throw new Error("network down")
  }
  await assert.rejects(() => getGroundState({ nuclide: "60ni" }), /IAEA LiveChart request failed: network down/)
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

test("server boots and registers its 4 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 4)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["get_ground_state", "get_levels", "get_gammas", "get_decay_radiation"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

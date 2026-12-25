/**
 * nmea-mcp — offline toolkit (NMEA 0183 protocol). No network, no API key, no environment variables.
 *
 * Everything runs locally in the Node.js process.
 */
export class SourceError extends Error {}


function checksumOf(body: string): string {
  let xor = 0
  for (let i = 0; i < body.length; i++) {
    const code = body.charCodeAt(i)
    if (code > 0x7f) throw new SourceError("NMEA sentences must be ASCII")
    xor ^= code
  }
  return xor.toString(16).toUpperCase().padStart(2, "0")
}

function cleanSentence(input: string): string {
  return input.trim()
}

export function nmeaChecksum(input: string): string {
  let s = cleanSentence(input)
  if (!s) throw new SourceError("sentence must not be empty")
  if (s.startsWith("$")) s = s.slice(1)
  const star = s.indexOf("*")
  const had = star >= 0 ? s.slice(star + 1) : ""
  const body = star >= 0 ? s.slice(0, star) : s
  if (!body) throw new SourceError("sentence body must not be empty")
  const cs = checksumOf(body)
  const lines = ["NMEA — checksum", `Body: ${body}`, `Checksum: ${cs}`, `Sentence: $${body}*${cs}`]
  if (had) lines.push(`Old checksum: ${had} (${had.toUpperCase() === cs ? "matches" : "does not match"})`)
  return lines.join("\n")
}

export function buildSentence(type: string, fields: string[], talker = "GP"): string {
  const t = type.trim().toUpperCase().replace(/^\$/, "")
  const tk = talker.trim().toUpperCase()
  if (!/^[A-Z0-9]{3}$/.test(t)) throw new SourceError("type must be a 3-character NMEA sentence type such as GGA or RMC")
  if (!/^[A-Z]{2}$/.test(tk)) throw new SourceError("talker must be two letters such as GP, GN or GL")
  if (!Array.isArray(fields)) throw new SourceError("fields must be an array of strings")
  for (const f of fields) if (typeof f !== "string" || /[$,*]/.test(f)) throw new SourceError("fields must be strings without $, comma or *")
  const body = [tk + t, ...fields].join(",")
  const cs = checksumOf(body)
  return ["NMEA — built sentence", `Talker: ${tk}`, `Type: ${t}`, `Sentence: $${body}*${cs}`, `Checksum: ${cs}`].join("\n")
}

function parseCoordinateValue(value: string, hemisphere: string, isLat: boolean): number {
  const v = value.trim()
  const h = hemisphere.trim().toUpperCase()
  if (!/^\d+(\.\d+)?$/.test(v)) throw new SourceError(`coordinate "${value}" is not a number in ddmm.mmmm form`)
  const dot = v.indexOf(".")
  const degLen = (dot < 0 ? v.length : dot) - 2
  if (degLen < 1) throw new SourceError(`coordinate "${value}" needs at least 3 digits before the minutes part`)
  const deg = Number(v.slice(0, degLen))
  const minutes = Number(v.slice(degLen))
  if (!(minutes >= 0 && minutes < 60)) throw new SourceError(`minutes in "${value}" must be below 60`)
  const allowed = isLat ? ["N", "S"] : ["E", "W"]
  if (!allowed.includes(h)) throw new SourceError(`hemisphere must be ${allowed.join(" or ")}`)
  const decimal = deg + minutes / 60
  return h === "S" || h === "W" ? -decimal : decimal
}

function fmtDeg(n: number): string {
  return String(Number(n.toFixed(6)))
}

export function nmeaToDecimal(value: string, hemisphere: string): string {
  const h = hemisphere.trim().toUpperCase()
  if (h !== "N" && h !== "S" && h !== "E" && h !== "W") throw new SourceError("hemisphere must be N, S, E or W")
  const decimal = parseCoordinateValue(value, h, h === "N" || h === "S")
  return [`NMEA — decimal degrees`, `Input: ${value} ${h}`, `Decimal degrees: ${fmtDeg(decimal)}`].join("\n")
}

export function decimalToNmea(decimal: number, isLat: boolean): string {
  if (!Number.isFinite(decimal)) throw new SourceError("decimal must be a finite number")
  const limit = isLat ? 90 : 180
  if (decimal < -limit || decimal > limit) throw new SourceError(`${isLat ? "latitude" : "longitude"} must be between -${limit} and ${limit}`)
  const hemi = isLat ? (decimal < 0 ? "S" : "N") : decimal < 0 ? "W" : "E"
  const abs = Math.abs(decimal)
  const deg = Math.floor(abs)
  const minutes = (abs - deg) * 60
  const degWidth = isLat ? 2 : 3
  const value = `${String(deg).padStart(degWidth, "0")}${minutes.toFixed(4).padStart(7, "0")}`
  return [
    "NMEA — NMEA coordinate",
    `Decimal degrees: ${decimal}`,
    `Value: ${value}`,
    `Hemisphere: ${hemi}`,
    `Field: ${value},${hemi}`,
  ].join("\n")
}

const FIX_QUALITY: Record<string, string> = {
  "0": "Invalid",
  "1": "GPS",
  "2": "DGPS",
  "3": "PPS",
  "4": "RTK",
  "5": "Float RTK",
  "6": "Estimated",
  "7": "Manual",
  "8": "Simulation",
}

function timeText(v: string): string {
  const m = /^(\d{2})(\d{2})(\d{2})(\.\d+)?$/.exec(v)
  return m ? `${m[1]}:${m[2]}:${m[3]}${m[4] ?? ""} UTC` : v
}

function dateText(v: string): string {
  const m = /^(\d{2})(\d{2})(\d{2})$/.exec(v)
  if (!m) return v
  const yy = Number(m[3])
  const century = yy >= 80 ? "19" : "20"
  return `${century}${m[3]}-${m[2]}-${m[1]}`
}

type Parsed = { type: string; lines: string[]; lat?: number; lon?: number }

function readSentence(input: string): Parsed {
  const s = cleanSentence(input)
  if (!s) throw new SourceError("sentence must not be empty")
  if (!s.startsWith("$")) throw new SourceError("sentence must start with $")
  const star = s.indexOf("*")
  const body = star >= 0 ? s.slice(1, star) : s.slice(1)
  const expected = checksumOf(body)
  const lines: string[] = []
  if (star >= 0) {
    const got = s.slice(star + 1).trim().toUpperCase()
    lines.push(`Checksum: ${got === expected ? `ok (${expected})` : `BAD (got ${got || "(empty)"}, expected ${expected})`}`)
  } else {
    lines.push(`Checksum: missing (expected ${expected})`)
  }
  const parts = body.split(",")
  const header = parts[0].toUpperCase()
  if (header.length < 3) throw new SourceError(`sentence header "${parts[0]}" is too short`)
  const type = header.slice(-3)
  const talker = header.slice(0, -3) || "??"
  const f = parts.slice(1)
  const out = [`Type: ${type} (talker ${talker})`, ...lines]
  const result: Parsed = { type, lines: out }

  const need = (count: number): void => {
    if (f.length < count) throw new SourceError(`${type} sentence needs at least ${count} fields, got ${f.length}`)
  }

  if (type === "GGA") {
    need(9)
    const lat = parseCoordinateValue(f[1], f[2], true)
    const lon = parseCoordinateValue(f[3], f[4], false)
    result.lat = lat
    result.lon = lon
    out.push(`Time: ${f[0] ? timeText(f[0]) : "unknown"}`)
    out.push(`Latitude: ${fmtDeg(lat)} (${f[2].toUpperCase()})`)
    out.push(`Longitude: ${fmtDeg(lon)} (${f[4].toUpperCase()})`)
    out.push(`Fix: ${FIX_QUALITY[f[5]] ?? f[5] ?? "unknown"} (${f[5] || "?"})`)
    out.push(`Satellites: ${/^\d+$/.test(f[6]) ? Number(f[6]) : f[6] || "?"}`)
    out.push(`HDOP: ${f[7] || "?"}`)
    out.push(`Altitude: ${f[8] || "?"} ${f[9] || "M"}`)
    if (f[10]) out.push(`Geoid separation: ${f[10]} ${f[11] || "M"}`)
  } else if (type === "RMC") {
    need(9)
    const lat = parseCoordinateValue(f[2], f[3], true)
    const lon = parseCoordinateValue(f[4], f[5], false)
    result.lat = lat
    result.lon = lon
    out.push(`Time: ${f[0] ? timeText(f[0]) : "unknown"}`)
    out.push(`Status: ${f[1] === "A" ? "active (A)" : f[1] === "V" ? "void (V)" : f[1] || "?"}`)
    out.push(`Latitude: ${fmtDeg(lat)} (${f[3].toUpperCase()})`)
    out.push(`Longitude: ${fmtDeg(lon)} (${f[5].toUpperCase()})`)
    const knots = Number(f[6])
    if (Number.isFinite(knots) && f[6] !== "") out.push(`Speed: ${knots} kn (${Number((knots * 1.852).toFixed(2))} km/h)`)
    if (f[7]) out.push(`Course: ${f[7]}° true`)
    if (f[8]) out.push(`Date: ${dateText(f[8])}`)
    if (f[9]) out.push(`Magnetic variation: ${f[9]} ${f[10] || ""}`.trim())
  } else if (type === "VTG") {
    need(4)
    if (f[0]) out.push(`Course: ${f[0]}° true`)
    if (f[2]) out.push(`Course magnetic: ${f[2]}°`)
    if (f[4]) out.push(`Speed: ${f[4]} kn`)
    if (f[6]) out.push(`Speed: ${f[6]} km/h`)
  } else if (type === "GLL") {
    need(5)
    const lat = parseCoordinateValue(f[0], f[1], true)
    const lon = parseCoordinateValue(f[2], f[3], false)
    result.lat = lat
    result.lon = lon
    out.push(`Latitude: ${fmtDeg(lat)} (${f[1].toUpperCase()})`)
    out.push(`Longitude: ${fmtDeg(lon)} (${f[3].toUpperCase()})`)
    if (f[4]) out.push(`Time: ${timeText(f[4])}`)
    out.push(`Status: ${f[5] === "A" ? "active (A)" : f[5] === "V" ? "void (V)" : f[5] || "unknown"}`)
  } else if (type === "GSA") {
    need(2)
    out.push(`Mode: ${f[0] === "M" ? "manual (M)" : f[0] === "A" ? "automatic (A)" : f[0] || "?"}`)
    out.push(`Fix type: ${f[1] === "1" ? "no fix" : f[1] === "2" ? "2D" : f[1] === "3" ? "3D" : f[1] || "?"} (${f[1] || "?"})`)
    const prns = f.slice(2, 14).filter((x) => x !== "")
    if (prns.length) out.push(`Satellites (PRN): ${prns.join(", ")}`)
    if (f[14]) out.push(`PDOP: ${f[14]}`)
    if (f[15]) out.push(`HDOP: ${f[15]}`)
    if (f[16]) out.push(`VDOP: ${f[16]}`)
  } else if (type === "GSV") {
    need(3)
    out.push(`Messages: ${f[0]} of ${f[1]}`, `Satellites in view: ${f[2]}`)
    const sats: string[] = []
    for (let i = 3; i + 3 < f.length; i += 4) {
      if (!f[i]) continue
      const parts = [`PRN ${f[i]}`]
      if (f[i + 1]) parts.push(`elev ${f[i + 1]}°`)
      if (f[i + 2]) parts.push(`az ${f[i + 2]}°`)
      if (f[i + 3]) parts.push(`SNR ${f[i + 3]} dB`)
      sats.push(parts.join(", "))
    }
    out.push(`Satellites: ${sats.length ? sats.join("; ") : "none"}`)
  } else if (type === "ZDA") {
    need(4)
    out.push(`Time: ${f[0] ? timeText(f[0]) : "unknown"}`)
    out.push(`Date: ${f[3]}-${String(f[2]).padStart(2, "0")}-${String(f[1]).padStart(2, "0")}`)
    if (f[4]) out.push(`Local zone: UTC${f[4].startsWith("-") ? "" : "+"}${f[4]}:${f[5] || "00"}`)
  } else {
    out.push(`Fields: ${f.join(",")}`)
  }
  return result
}

export function parseSentence(sentence: string): string {
  const p = readSentence(sentence)
  return ["NMEA — parsed sentence", ...p.lines].join("\n")
}

export function parseLog(text: string): string {
  if (!text || !text.trim()) throw new SourceError("log must not be empty")
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  let valid = 0
  const invalid: string[] = []
  const counts: Record<string, number> = {}
  let firstPos = ""
  let lastPos = ""
  for (const line of lines) {
    try {
      const p = readSentence(line)
      valid++
      counts[p.type] = (counts[p.type] ?? 0) + 1
      if (p.lat !== undefined && p.lon !== undefined) {
        const pos = `${fmtDeg(p.lat)}, ${fmtDeg(p.lon)}`
        if (!firstPos) firstPos = pos
        lastPos = pos
      }
    } catch (e) {
      invalid.push(e instanceof Error ? e.message : String(e))
    }
  }
  if (valid === 0) throw new SourceError(`no valid NMEA sentences found (${invalid.length} rejected): ${invalid[0] ?? "unknown error"}`)
  const typeText = Object.entries(counts).map(([k, v]) => `${k} x${v}`).join(", ")
  const out = ["NMEA — log summary", `Sentences: ${lines.length} (valid ${valid}, invalid ${invalid.length})`, `Types: ${typeText}`]
  if (firstPos) out.push(`First position: ${firstPos}`, `Last position: ${lastPos}`)
  if (invalid.length) out.push(`First error: ${invalid[0]}`)
  return out.join("\n")
}
const COMPASS_POINTS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]

function parseNmeaFields(input: string): { talker: string; type: string; f: string[]; checkLine: string } {
  const s = cleanSentence(input)
  if (!s) throw new SourceError("sentence must not be empty")
  if (!s.startsWith("$")) throw new SourceError("sentence must start with $")
  const star = s.indexOf("*")
  const body = star >= 0 ? s.slice(1, star) : s.slice(1)
  const expected = checksumOf(body)
  let checkLine: string
  if (star >= 0) {
    const got = s.slice(star + 1).trim().toUpperCase()
    checkLine = `Checksum: ${got === expected ? `ok (${expected})` : `BAD (got ${got || "(empty)"}, expected ${expected})`}`
  } else {
    checkLine = `Checksum: missing (expected ${expected})`
  }
  const parts = body.split(",")
  const header = parts[0].toUpperCase()
  if (!/^[A-Z]{2}[A-Z0-9]{3}$/.test(header)) throw new SourceError(`invalid NMEA sentence header "${parts[0]}"`)
  return { talker: header.slice(0, 2), type: header.slice(2), f: parts.slice(1), checkLine }
}

function makeSentence(type: string, fields: string[], talker = "GP"): { sentence: string; checksum: string } {
  const t = type.trim().toUpperCase()
  const tk = talker.trim().toUpperCase()
  if (!/^[A-Z0-9]{3}$/.test(t)) throw new SourceError("type must be a 3-character NMEA sentence type such as GGA or RMC")
  if (!/^[A-Z]{2}$/.test(tk)) throw new SourceError("talker must be two letters such as GP, GN or GL")
  for (const f of fields) if (typeof f !== "string" || /[$,*]/.test(f)) throw new SourceError("fields must be strings without $, comma or *")
  const body = [tk + t, ...fields].join(",")
  const cs = checksumOf(body)
  return { sentence: `$${body}*${cs}`, checksum: cs }
}

function nmeaField(decimal: number, isLat: boolean): [string, string] {
  if (!Number.isFinite(decimal)) throw new SourceError("coordinate must be a finite number")
  const limit = isLat ? 90 : 180
  if (decimal < -limit || decimal > limit) throw new SourceError(`${isLat ? "latitude" : "longitude"} must be between -${limit} and ${limit}`)
  const hemi = isLat ? (decimal < 0 ? "S" : "N") : decimal < 0 ? "W" : "E"
  const abs = Math.abs(decimal)
  const deg = Math.floor(abs)
  const minutes = (abs - deg) * 60
  const width = isLat ? 2 : 3
  return [`${String(deg).padStart(width, "0")}${minutes.toFixed(4).padStart(7, "0")}`, hemi]
}

function compassName(deg: number): string {
  const norm = ((deg % 360) + 360) % 360
  return COMPASS_POINTS[Math.round(norm / 22.5) % 16]
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180
  const dLat = (lat2 - lat1) * rad
  const dLon = (lon2 - lon1) * rad
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function initialBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180
  const y = Math.sin((lon2 - lon1) * rad) * Math.cos(lat2 * rad)
  const x = Math.cos(lat1 * rad) * Math.sin(lat2 * rad) - Math.sin(lat1 * rad) * Math.cos(lat2 * rad) * Math.cos((lon2 - lon1) * rad)
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360
}

function roundTo(n: number, digits: number): string {
  return String(Number(n.toFixed(digits)))
}

export function sentenceFieldsText(sentence: string): string {
  const p = parseNmeaFields(sentence)
  const lines = ["NMEA — sentence fields", p.checkLine, `Talker: ${p.talker}`, `Type: ${p.type}`, `Fields: ${p.f.length}`]
  p.f.forEach((v, i) => lines.push(`  ${i + 1}: ${v}`))
  return lines.join("\n")
}

export function decodeWind(sentence: string): string {
  const p = parseNmeaFields(sentence)
  const lines = ["NMEA — wind", p.checkLine, `Talker: ${p.talker}`, `Type: ${p.type}`]
  const f = p.f
  if (p.type === "MWV") {
    if (f.length < 4) throw new SourceError("MWV needs at least 4 fields: angle, reference, speed, unit")
    const angle = Number(f[0])
    const speed = Number(f[2])
    if (!Number.isFinite(angle)) throw new SourceError("wind angle is not a number")
    if (!Number.isFinite(speed)) throw new SourceError("wind speed is not a number")
    const unit = f[3].toUpperCase()
    if (!["K", "M", "N", "S"].includes(unit)) throw new SourceError("wind speed unit must be K, M, N or S")
    const mps = unit === "K" ? speed / 3.6 : unit === "N" ? speed * 0.514444 : unit === "S" ? speed * 0.44704 : speed
    const unitName: Record<string, string> = { K: "km/h", M: "m/s", N: "knots", S: "mph" }
    lines.push(`Angle: ${angle}°`)
    lines.push(`Reference: ${f[1] === "T" ? "true (T)" : f[1] === "R" ? "relative (R)" : f[1] || "unknown"}`)
    lines.push(`Speed: ${speed} ${unitName[unit]}`)
    lines.push(`Speed (m/s): ${fmtDeg(mps)}`, `Speed (knots): ${fmtDeg(mps / 0.514444)}`, `Speed (km/h): ${fmtDeg(mps * 3.6)}`)
    if (f[4]) lines.push(`Status: ${f[4] === "A" ? "valid (A)" : f[4] === "V" ? "void (V)" : f[4]}`)
  } else if (p.type === "MWD") {
    if (f.length < 4) throw new SourceError("MWD needs at least 4 fields: direction true, direction magnetic, speed knots, speed m/s")
    lines.push(`Direction true: ${f[0]}°`, `Direction magnetic: ${f[1]}°`, `Speed: ${f[2]} knots (${f[3]} m/s)`)
  } else {
    throw new SourceError("sentence must be MWV or MWD")
  }
  return lines.join("\n")
}

export function decodeDepth(sentence: string): string {
  const p = parseNmeaFields(sentence)
  const lines = ["NMEA — depth", p.checkLine, `Talker: ${p.talker}`, `Type: ${p.type}`]
  if (p.type === "DPT") {
    if (p.f.length < 3) throw new SourceError("DPT needs at least 3 fields: depth, offset, max range")
    lines.push(`Depth: ${p.f[0]} m`, `Offset: ${p.f[1]} m`, `Max range: ${p.f[2]} m`)
  } else if (p.type === "DBT") {
    if (p.f.length < 4) throw new SourceError("DBT needs at least 4 fields: feet, meters, fathoms, unit")
    lines.push(`Depth: ${p.f[1]} m`, `Depth: ${p.f[0]} ft`, `Depth: ${p.f[2]} fathoms`)
  } else {
    throw new SourceError("sentence must be DBT or DPT")
  }
  return lines.join("\n")
}

export function decodeHeading(sentence: string): string {
  const p = parseNmeaFields(sentence)
  const lines = ["NMEA — heading", p.checkLine, `Talker: ${p.talker}`, `Type: ${p.type}`]
  if (p.type === "HDG") {
    if (p.f.length < 5) throw new SourceError("HDG needs 5 fields: heading, deviation, deviation direction, variation, variation direction")
    lines.push(`Heading: ${p.f[0]}° true`, `Deviation: ${p.f[1]} ${p.f[2] || ""}`.trim(), `Variation: ${p.f[3]} ${p.f[4] || ""}`.trim())
  } else if (p.type === "HDT") {
    if (p.f.length < 1) throw new SourceError("HDT needs a heading field")
    lines.push(`Heading: ${p.f[0]}° true`)
  } else if (p.type === "HDM") {
    if (p.f.length < 1) throw new SourceError("HDM needs a heading field")
    lines.push(`Heading: ${p.f[0]}° magnetic`)
  } else {
    throw new SourceError("sentence must be HDG, HDM or HDT")
  }
  return lines.join("\n")
}

export function decodeWaterTemperature(sentence: string): string {
  const p = parseNmeaFields(sentence)
  if (p.type !== "MTW") throw new SourceError("sentence must be MTW")
  if (p.f.length < 2) throw new SourceError("MTW needs temperature and unit fields")
  const t = Number(p.f[0])
  if (!Number.isFinite(t)) throw new SourceError("temperature is not a number")
  const unit = p.f[1].toUpperCase()
  if (unit !== "C" && unit !== "F") throw new SourceError("MTW unit must be C or F")
  const c = unit === "F" ? ((t - 32) * 5) / 9 : t
  return [
    "NMEA — water temperature",
    p.checkLine,
    `Talker: ${p.talker}`,
    `Temperature: ${p.f[0]} °${unit}`,
    `Celsius: ${fmtDeg(c)}`,
    `Fahrenheit: ${fmtDeg((c * 9) / 5 + 32)}`,
  ].join("\n")
}

export function nmeaTimeToIso(time: string, date: string): string {
  const tm = /^(\d{2})(\d{2})(\d{2})(\.\d+)?$/.exec(time.trim())
  if (!tm) throw new SourceError("time must be hhmmss or hhmmss.ss")
  const dm = /^(\d{2})(\d{2})(\d{2})$/.exec(date.trim())
  if (!dm) throw new SourceError("date must be ddmmyy")
  const hh = Number(tm[1])
  const mm = Number(tm[2])
  const ss = Number(tm[3])
  if (hh > 23 || mm > 59 || ss > 60) throw new SourceError("time is out of range")
  const day = Number(dm[1])
  const month = Number(dm[2])
  const yy = Number(dm[3])
  const year = yy >= 80 ? 1900 + yy : 2000 + yy
  if (month < 1 || month > 12 || day < 1 || day > 31) throw new SourceError("date is out of range")
  const check = new Date(Date.UTC(year, month - 1, day))
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) throw new SourceError("date does not exist")
  const frac = tm[4] ?? ""
  const millis = frac ? Math.round(Number(frac) * 1000) : 0
  const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T${tm[1]}:${tm[2]}:${tm[3]}${frac ? `.${String(millis).padStart(3, "0")}` : ""}Z`
  return ["NMEA — time and date", `Time: ${time}`, `Date: ${date}`, `ISO 8601 (UTC): ${iso}`].join("\n")
}

export function convertCoordinates(coords: string[]): string {
  if (!Array.isArray(coords) || coords.length === 0) throw new SourceError("coordinates must be a non-empty array")
  const lines = ["NMEA — coordinate batch"]
  coords.forEach((raw, i) => {
    const parts = raw.trim().split(/[\s,]+/).filter(Boolean)
    if (parts.length !== 2) throw new SourceError(`coordinate ${i + 1} must be value,hemisphere (for example 4807.038,N)`)
    const h = parts[1].toUpperCase()
    if (!["N", "S", "E", "W"].includes(h)) throw new SourceError(`coordinate ${i + 1} hemisphere must be N, S, E or W`)
    const decimal = parseCoordinateValue(parts[0], h, h === "N" || h === "S")
    lines.push(`${i + 1}. ${raw.trim()} -> ${fmtDeg(decimal)}`)
  })
  return lines.join("\n")
}

export function formatDms(decimal: number, isLat: boolean): string {
  if (!Number.isFinite(decimal)) throw new SourceError("decimal must be a finite number")
  const limit = isLat ? 90 : 180
  if (decimal < -limit || decimal > limit) throw new SourceError(`${isLat ? "latitude" : "longitude"} must be between -${limit} and ${limit}`)
  const hemi = isLat ? (decimal < 0 ? "S" : "N") : decimal < 0 ? "W" : "E"
  const abs = Math.abs(decimal)
  let deg = Math.floor(abs)
  const minFull = (abs - deg) * 60
  let min = Math.floor(minFull)
  let sec = Number(((minFull - min) * 60).toFixed(2))
  if (sec >= 60) {
    sec -= 60
    min += 1
  }
  if (min >= 60) {
    min -= 60
    deg += 1
  }
  return [
    "NMEA — degrees, minutes, seconds",
    `Decimal degrees: ${decimal}`,
    `DMS: ${deg}° ${min}′ ${sec}″ ${hemi}`,
    `Hemisphere: ${hemi}`,
  ].join("\n")
}

export function dmsToDecimal(degrees: number, minutes: number, seconds: number, hemisphere: string): string {
  const h = hemisphere.trim().toUpperCase()
  if (!["N", "S", "E", "W"].includes(h)) throw new SourceError("hemisphere must be N, S, E or W")
  const isLat = h === "N" || h === "S"
  const limit = isLat ? 90 : 180
  if (!Number.isFinite(degrees) || degrees < 0 || degrees > limit) throw new SourceError(`degrees must be between 0 and ${limit}`)
  if (!Number.isFinite(minutes) || minutes < 0 || minutes >= 60) throw new SourceError("minutes must be at least 0 and below 60")
  if (!Number.isFinite(seconds) || seconds < 0 || seconds >= 60) throw new SourceError("seconds must be at least 0 and below 60")
  const mag = degrees + minutes / 60 + seconds / 3600
  if (mag > limit) throw new SourceError(`${isLat ? "latitude" : "longitude"} must not exceed ${limit} degrees`)
  const decimal = h === "S" || h === "W" ? -mag : mag
  return ["NMEA — decimal degrees", `DMS: ${degrees}° ${minutes}′ ${seconds}″ ${h}`, `Decimal degrees: ${fmtDeg(decimal)}`].join("\n")
}

export function distanceBearing(lat1: number, lon1: number, lat2: number, lon2: number): string {
  for (const [v, label] of [[lat1, "lat1"], [lon1, "lon1"], [lat2, "lat2"], [lon2, "lon2"]] as Array<[number, string]>) {
    if (!Number.isFinite(v)) throw new SourceError(`${label} must be a finite number`)
  }
  if (Math.abs(lat1) > 90 || Math.abs(lat2) > 90) throw new SourceError("latitude must be between -90 and 90")
  if (Math.abs(lon1) > 180 || Math.abs(lon2) > 180) throw new SourceError("longitude must be between -180 and 180")
  const km = haversineKm(lat1, lon1, lat2, lon2)
  const bearing = initialBearing(lat1, lon1, lat2, lon2)
  return [
    "NMEA — distance and bearing",
    `From: ${lat1}, ${lon1}`,
    `To: ${lat2}, ${lon2}`,
    `Distance: ${roundTo(km, 2)} km (${roundTo(km / 1.852, 2)} nm)`,
    `Initial bearing: ${roundTo(bearing, 1)}° (${compassName(bearing)})`,
  ].join("\n")
}

export function routeSummary(waypoints: Array<{ lat: number; lon: number }>): string {
  if (!Array.isArray(waypoints) || waypoints.length < 2) throw new SourceError("waypoints must contain at least 2 points")
  if (waypoints.length > 500) throw new SourceError("waypoints must contain at most 500 points")
  let totalKm = 0
  let totalNm = 0
  const lines = ["NMEA — route summary", `Waypoints: ${waypoints.length}`]
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i]
    const b = waypoints[i + 1]
    if (!Number.isFinite(a.lat) || !Number.isFinite(a.lon) || !Number.isFinite(b.lat) || !Number.isFinite(b.lon)) throw new SourceError(`waypoint ${i + 1} or ${i + 2} has a non-finite coordinate`)
    if (Math.abs(a.lat) > 90 || Math.abs(b.lat) > 90) throw new SourceError("latitude must be between -90 and 90")
    if (Math.abs(a.lon) > 180 || Math.abs(b.lon) > 180) throw new SourceError("longitude must be between -180 and 180")
    const km = haversineKm(a.lat, a.lon, b.lat, b.lon)
    const nm = km / 1.852
    const bearing = initialBearing(a.lat, a.lon, b.lat, b.lon)
    totalKm += km
    totalNm += nm
    lines.push(`Leg ${i + 1}: ${a.lat}, ${a.lon} -> ${b.lat}, ${b.lon} — ${roundTo(km, 2)} km (${roundTo(nm, 2)} nm), bearing ${roundTo(bearing, 1)}°`)
  }
  lines.push(`Total distance: ${roundTo(totalKm, 2)} km (${roundTo(totalNm, 2)} nm)`)
  return lines.join("\n")
}

export function buildGga(time: string, lat: number, lon: number, quality = 1, satellites = 8, hdop = 1, altitude = 0, geoidSep = 0, talker = "GP"): string {
  if (!/^\d{6}(\.\d+)?$/.test(time)) throw new SourceError("time must be hhmmss or hhmmss.ss")
  if (!Number.isInteger(quality) || quality < 0 || quality > 8) throw new SourceError("quality must be an integer from 0 to 8")
  if (!Number.isInteger(satellites) || satellites < 0 || satellites > 99) throw new SourceError("satellites must be an integer from 0 to 99")
  if (!Number.isFinite(hdop) || hdop < 0) throw new SourceError("hdop must be a non-negative number")
  if (!Number.isFinite(altitude)) throw new SourceError("altitude must be a finite number")
  if (!Number.isFinite(geoidSep)) throw new SourceError("geoid_separation must be a finite number")
  const [latV, latH] = nmeaField(lat, true)
  const [lonV, lonH] = nmeaField(lon, false)
  const fields = [time, latV, latH, lonV, lonH, String(quality), String(satellites).padStart(2, "0"), hdop.toFixed(1), altitude.toFixed(1), "M", geoidSep.toFixed(1), "M", "", ""]
  const s = makeSentence("GGA", fields, talker)
  return [
    "NMEA — GGA sentence",
    `Fix quality: ${quality} (${FIX_QUALITY[String(quality)] ?? "unknown"})`,
    `Position: ${lat}, ${lon}`,
    `Satellites: ${satellites}, HDOP: ${hdop.toFixed(1)}`,
    `Altitude: ${altitude.toFixed(1)} m, geoid separation: ${geoidSep.toFixed(1)} m`,
    `Sentence: ${s.sentence}`,
    `Checksum: ${s.checksum}`,
  ].join("\n")
}

export function buildRmc(time: string, date: string, lat: number, lon: number, speedKnots = 0, course = 0, status = "A", mode = "A", talker = "GP"): string {
  if (!/^\d{6}(\.\d+)?$/.test(time)) throw new SourceError("time must be hhmmss or hhmmss.ss")
  if (!/^\d{6}$/.test(date)) throw new SourceError("date must be ddmmyy")
  if (!Number.isFinite(speedKnots) || speedKnots < 0) throw new SourceError("speed_knots must be a non-negative number")
  if (!Number.isFinite(course) || course < 0 || course > 360) throw new SourceError("course must be between 0 and 360")
  if (status !== "A" && status !== "V") throw new SourceError('status must be "A" or "V"')
  if (!["A", "D", "E", "M", "S", "N"].includes(mode)) throw new SourceError('mode must be one of "A", "D", "E", "M", "S", "N"')
  const [latV, latH] = nmeaField(lat, true)
  const [lonV, lonH] = nmeaField(lon, false)
  const fields = [time, status, latV, latH, lonV, lonH, speedKnots.toFixed(1), course.toFixed(1), date, "", "", mode, ""]
  const s = makeSentence("RMC", fields, talker)
  return [
    "NMEA — RMC sentence",
    `Date: ${dateText(date)}`,
    `Position: ${lat}, ${lon}`,
    `Status: ${status === "A" ? "active (A)" : "void (V)"}`,
    `Speed: ${speedKnots.toFixed(1)} knots, course: ${course.toFixed(1)}°`,
    `Sentence: ${s.sentence}`,
    `Checksum: ${s.checksum}`,
  ].join("\n")
}

export function compassBearing(bearing: number): string {
  if (!Number.isFinite(bearing)) throw new SourceError("bearing must be a finite number")
  const norm = ((bearing % 360) + 360) % 360
  const index = Math.round(norm / 22.5) % 16
  const center = index * 22.5
  return [
    "NMEA — compass point",
    `Bearing: ${roundTo(bearing, 1)}°`,
    `Normalized: ${roundTo(norm, 1)}°`,
    `Compass point: ${COMPASS_POINTS[index]}`,
    `Sector: ${roundTo((center - 11.25 + 360) % 360, 1)}° to ${roundTo((center + 11.25) % 360, 1)}°`,
  ].join("\n")
}

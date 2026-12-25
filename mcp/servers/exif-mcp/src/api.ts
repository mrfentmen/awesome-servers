/**
 * exif-mcp — offline toolkit (EXIF/XMP/IPTC metadata). No network, no API key, no environment variables.
 *
 * Everything runs locally in the Node.js process.
 */
export class SourceError extends Error {}


import { readFileSync, statSync } from "node:fs"
import { inflateSync as zlibInflate } from "node:zlib"

const MAX_FILE_BYTES = 100 * 1024 * 1024
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

function loadFile(path: string): Buffer {
  if (typeof path !== "string" || !path.trim()) throw new SourceError("path must not be empty")
  let st
  try {
    st = statSync(path)
  } catch {
    throw new SourceError(`file not found: ${path}`)
  }
  if (!st.isFile()) throw new SourceError(`not a file: ${path}`)
  if (st.size > MAX_FILE_BYTES) throw new SourceError(`file is too large (${st.size} bytes, limit ${MAX_FILE_BYTES})`)
  try {
    return readFileSync(path)
  } catch (e) {
    throw new SourceError(`cannot read ${path}: ${e instanceof Error ? e.message : String(e)}`)
  }
}

type Seg = { marker: number; start: number; dataStart: number; dataEnd: number }

function jpegSegments(buf: Buffer): Seg[] {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) throw new SourceError("not a JPEG file (missing SOI marker)")
  const out: Seg[] = [{ marker: 0xd8, start: 0, dataStart: 2, dataEnd: 2 }]
  let pos = 2
  while (pos + 2 <= buf.length) {
    if (buf[pos] !== 0xff) throw new SourceError(`JPEG marker prefix missing at offset ${pos}`)
    while (pos + 2 < buf.length && buf[pos + 1] === 0xff) pos++
    const marker = buf[pos + 1]
    const start = pos
    pos += 2
    if (marker === 0xd9) {
      out.push({ marker, start, dataStart: pos, dataEnd: pos })
      break
    }
    if (marker === 0xda) {
      if (pos + 2 > buf.length) break
      const len = buf.readUInt16BE(pos)
      out.push({ marker, start, dataStart: pos + len, dataEnd: pos + len })
      break
    }
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      out.push({ marker, start, dataStart: pos, dataEnd: pos })
      continue
    }
    if (pos + 2 > buf.length) throw new SourceError("JPEG segment length is truncated")
    const len = buf.readUInt16BE(pos)
    if (len < 2 || pos + len > buf.length) throw new SourceError(`JPEG segment 0xFF${marker.toString(16).toUpperCase()} has an invalid length`)
    out.push({ marker, start, dataStart: pos + 2, dataEnd: pos + len })
    pos += len
  }
  return out
}

function findExif(buf: Buffer): { tiff: Buffer; container: string } {
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xd8) {
    for (const seg of jpegSegments(buf)) {
      if (seg.marker !== 0xe1) continue
      const data = buf.subarray(seg.dataStart, seg.dataEnd)
      if (data.length > 6 && data.toString("latin1", 0, 6) === "Exif\u0000\u0000") return { tiff: data.subarray(6), container: "JPEG" }
    }
    throw new SourceError("no EXIF data found in this JPEG (no APP1 Exif segment)")
  }
  if (buf.length >= 4 && ((buf[0] === 0x49 && buf[1] === 0x49 && buf[2] === 0x2a && buf[3] === 0) || (buf[0] === 0x4d && buf[1] === 0x4d && buf[2] === 0 && buf[3] === 0x2a))) {
    return { tiff: buf, container: "TIFF" }
  }
  if (buf.length >= 8 && buf.subarray(0, 8).equals(PNG_SIG)) {
    let pos = 8
    while (pos + 8 <= buf.length) {
      const len = buf.readUInt32BE(pos)
      const type = buf.toString("ascii", pos + 4, pos + 8)
      const start = pos + 8
      if (start + len + 4 > buf.length) throw new SourceError("PNG chunk is truncated")
      if (type === "eXIf") return { tiff: buf.subarray(start, start + len), container: "PNG" }
      if (type === "IEND") break
      pos = start + len + 4
    }
    throw new SourceError("no EXIF data found in this PNG (no eXIf chunk)")
  }
  if (buf.length >= 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    let pos = 12
    while (pos + 8 <= buf.length) {
      const fourcc = buf.toString("ascii", pos, pos + 4)
      const size = buf.readUInt32LE(pos + 4)
      const start = pos + 8
      if (start + size > buf.length) throw new SourceError("WebP chunk is truncated")
      if (fourcc === "EXIF") {
        let data = buf.subarray(start, start + size)
        if (data.length > 6 && data.toString("latin1", 0, 6) === "Exif\u0000\u0000") data = data.subarray(6)
        return { tiff: data, container: "WebP" }
      }
      pos = start + size + (size % 2)
    }
    throw new SourceError("no EXIF data found in this WebP (no EXIF chunk)")
  }
  throw new SourceError("no EXIF data found (JPEG, TIFF, PNG and WebP are supported)")
}

const TAG_NAMES: Record<number, string> = {
  0x0100: "ImageWidth",
  0x0101: "ImageLength",
  0x010e: "ImageDescription",
  0x010f: "Make",
  0x0110: "Model",
  0x0112: "Orientation",
  0x011a: "XResolution",
  0x011b: "YResolution",
  0x0128: "ResolutionUnit",
  0x0131: "Software",
  0x0132: "DateTime",
  0x013b: "Artist",
  0x0213: "YCbCrPositioning",
  0x8298: "Copyright",
  0x829a: "ExposureTime",
  0x829d: "FNumber",
  0x8822: "ExposureProgram",
  0x8827: "ISOSpeedRatings",
  0x9000: "ExifVersion",
  0x9003: "DateTimeOriginal",
  0x9004: "DateTimeDigitized",
  0x9201: "ShutterSpeedValue",
  0x9202: "ApertureValue",
  0x9204: "ExposureBiasValue",
  0x9207: "MeteringMode",
  0x9209: "Flash",
  0x920a: "FocalLength",
  0x9286: "UserComment",
  0xa001: "ColorSpace",
  0xa002: "PixelXDimension",
  0xa003: "PixelYDimension",
  0xa405: "FocalLengthIn35mmFilm",
  0xa406: "SceneCaptureType",
  0xa431: "BodySerialNumber",
  0xa432: "LensSpecification",
  0xa433: "LensMake",
  0xa434: "LensModel",
}

const GPS_NAMES: Record<number, string> = {
  0x0000: "GPSVersionID",
  0x0001: "GPSLatitudeRef",
  0x0002: "GPSLatitude",
  0x0003: "GPSLongitudeRef",
  0x0004: "GPSLongitude",
  0x0005: "GPSAltitudeRef",
  0x0006: "GPSAltitude",
  0x0007: "GPSTimeStamp",
  0x0008: "GPSSatellites",
  0x0010: "GPSImgDirectionRef",
  0x0011: "GPSImgDirection",
  0x0012: "GPSMapDatum",
  0x001d: "GPSDateStamp",
}

type Entry = { tag: number; type: number; count: number; values: unknown }
type TiffData = { le: boolean; ifd0: Entry[]; exif: Entry[]; gps: Entry[] }

function readTiff(tiff: Buffer): TiffData {
  if (tiff.length < 8) throw new SourceError("TIFF header is truncated")
  let le: boolean
  if (tiff[0] === 0x49 && tiff[1] === 0x49) le = true
  else if (tiff[0] === 0x4d && tiff[1] === 0x4d) le = false
  else throw new SourceError("invalid TIFF byte-order marker")
  const u16 = (o: number): number => {
    if (o + 2 > tiff.length) throw new SourceError("TIFF data is truncated")
    return le ? tiff.readUInt16LE(o) : tiff.readUInt16BE(o)
  }
  const u32 = (o: number): number => {
    if (o + 4 > tiff.length) throw new SourceError("TIFF data is truncated")
    return le ? tiff.readUInt32LE(o) : tiff.readUInt32BE(o)
  }
  if (u16(2) !== 42) throw new SourceError("invalid TIFF magic number")
  const sizes: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8 }
  const readIfd = (offset: number): Entry[] => {
    if (offset === 0) return []
    const n = u16(offset)
    if (n > 1000) throw new SourceError("TIFF IFD has too many entries")
    const out: Entry[] = []
    for (let i = 0; i < n; i++) {
      const base = offset + 2 + i * 12
      const tag = u16(base)
      const type = u16(base + 2)
      const count = u32(base + 4)
      const size = sizes[type]
      if (!size) continue
      const total = size * count
      if (total > tiff.length) throw new SourceError(`TIFF tag 0x${tag.toString(16)} has an oversized value`)
      const dataOff = total <= 4 ? base + 8 : u32(base + 8)
      if (dataOff + total > tiff.length) throw new SourceError(`TIFF tag 0x${tag.toString(16)} points outside the file`)
      let values: unknown
      if (type === 2) {
        values = tiff.toString("latin1", dataOff, dataOff + total).replace(/\0+$/, "")
      } else if (type === 1 || type === 3 || type === 4) {
        const arr: number[] = []
        for (let k = 0; k < count; k++) {
          if (type === 1) arr.push(tiff[dataOff + k])
          else if (type === 3) arr.push(le ? tiff.readUInt16LE(dataOff + k * 2) : tiff.readUInt16BE(dataOff + k * 2))
          else arr.push(le ? tiff.readUInt32LE(dataOff + k * 4) : tiff.readUInt32BE(dataOff + k * 4))
        }
        values = arr
      } else if (type === 5 || type === 10) {
        const arr: number[][] = []
        for (let k = 0; k < count; k++) {
          const o = dataOff + k * 8
          if (type === 5) {
            arr.push([le ? tiff.readUInt32LE(o) : tiff.readUInt32BE(o), le ? tiff.readUInt32LE(o + 4) : tiff.readUInt32BE(o + 4)])
          } else {
            arr.push([le ? tiff.readInt32LE(o) : tiff.readInt32BE(o), le ? tiff.readInt32LE(o + 4) : tiff.readInt32BE(o + 4)])
          }
        }
        values = arr
      } else if (type === 7) {
        values = Array.from(tiff.subarray(dataOff, dataOff + total))
      } else if (type === 8) {
        const arr: number[] = []
        for (let k = 0; k < count; k++) arr.push(le ? tiff.readInt16LE(dataOff + k * 2) : tiff.readInt16BE(dataOff + k * 2))
        values = arr
      } else if (type === 9) {
        const arr: number[] = []
        for (let k = 0; k < count; k++) arr.push(le ? tiff.readInt32LE(dataOff + k * 4) : tiff.readInt32BE(dataOff + k * 4))
        values = arr
      } else if (type === 11) {
        const arr: number[] = []
        for (let k = 0; k < count; k++) arr.push(le ? tiff.readFloatLE(dataOff + k * 4) : tiff.readFloatBE(dataOff + k * 4))
        values = arr
      } else if (type === 12) {
        const arr: number[] = []
        for (let k = 0; k < count; k++) arr.push(le ? tiff.readDoubleLE(dataOff + k * 8) : tiff.readDoubleBE(dataOff + k * 8))
        values = arr
      } else {
        values = Array.from(tiff.subarray(dataOff, dataOff + total))
      }
      out.push({ tag, type, count, values })
    }
    return out
  }
  const ifd0 = readIfd(u32(4))
  const pointer = (tag: number): number | undefined => {
    const e = ifd0.find((x) => x.tag === tag)
    if (!e || !Array.isArray(e.values)) return undefined
    const first = (e.values as unknown[])[0]
    return typeof first === "number" ? first : undefined
  }
  const exifOff = pointer(0x8769)
  const gpsOff = pointer(0x8825)
  return { le, ifd0, exif: exifOff !== undefined ? readIfd(exifOff) : [], gps: gpsOff !== undefined ? readIfd(gpsOff) : [] }
}

function trimNum(n: number): string {
  if (!Number.isFinite(n)) return String(n)
  return String(Number(n.toFixed(6)))
}

function fmtEntry(entry: Entry, isGps: boolean): string {
  const v = entry.values
  if (typeof v === "string") return v
  if (!Array.isArray(v)) return String(v)
  if (v.length === 0) return "(empty)"
  if (Array.isArray(v[0])) {
    const rats = v as number[][]
    const ratio = (r: number[]): string => (r[1] === 0 ? `${r[0]}/0` : r[1] === 1 ? String(r[0]) : trimNum(r[0] / r[1]))
    if (entry.tag === 0x829a) return `${rats[0][0]}/${rats[0][1]} s`
    if (entry.tag === 0x829d) return `f/${ratio(rats[0])}`
    if (entry.tag === 0x920a) return `${ratio(rats[0])} mm`
    if (isGps && entry.tag === 0x0006) return `${ratio(rats[0])} m`
    if (isGps && (entry.tag === 0x0002 || entry.tag === 0x0004)) {
      const parts = rats.slice(0, 3).map(([n, d]) => (d === 0 ? 0 : n / d))
      const dec = parts[0] + (parts[1] ?? 0) / 60 + (parts[2] ?? 0) / 3600
      return `${parts.map(trimNum).join(", ")} (${trimNum(dec)})`
    }
    if (entry.tag === 0x0007) return rats.map(([n, d]) => String(d === 0 ? 0 : Math.floor(n / d)).padStart(2, "0")).join(":")
    return rats.slice(0, 4).map(ratio).join(", ")
  }
  if (entry.tag === 0x9000) return (v as number[]).map((x) => String.fromCharCode(x)).join("")
  return (v as unknown[]).map((x) => (typeof x === "number" ? trimNum(x) : String(x))).join(", ")
}

function sectionLines(title: string, entries: Entry[], names: Record<number, string>, isGps = false): string[] {
  if (entries.length === 0) return []
  const lines = [`${title}:`]
  for (const e of entries) {
    if (e.tag === 0x8769 || e.tag === 0x8825 || e.tag === 0xa005) continue
    const name = names[e.tag] ?? `Tag 0x${e.tag.toString(16).padStart(4, "0")}`
    lines.push(`  ${name}: ${fmtEntry(e, isGps)}`)
  }
  if (lines.length === 1) return []
  return lines
}

function loadExif(path: string): { container: string; data: TiffData } {
  const { tiff, container } = findExif(loadFile(path))
  return { container, data: readTiff(tiff) }
}

export function readExif(path: string): string {
  const { container, data } = loadExif(path)
  if (data.ifd0.length === 0 && data.exif.length === 0 && data.gps.length === 0) throw new SourceError("no EXIF data found in this image")
  const lines = [`EXIF — ${path} (${container})`, `Byte order: ${data.le ? "little-endian (II)" : "big-endian (MM)"}`]
  lines.push(...sectionLines("IFD0", data.ifd0, TAG_NAMES))
  lines.push(...sectionLines("Exif", data.exif, TAG_NAMES))
  lines.push(...sectionLines("GPS", data.gps, GPS_NAMES, true))
  return lines.join("\n")
}

function gpsValue(gps: Entry[], refTag: number, valTag: number, negative: string): { decimal: number; ref: string } | undefined {
  const val = gps.find((e) => e.tag === valTag)
  if (!val || !Array.isArray(val.values)) return undefined
  const rats = val.values as number[][]
  if (rats.length < 3 || !Array.isArray(rats[0])) return undefined
  const [d, m, s] = rats.slice(0, 3).map(([n, den]) => (den === 0 ? 0 : n / den))
  const refEntry = gps.find((e) => e.tag === refTag)
  const ref = typeof refEntry?.values === "string" ? refEntry.values.trim().toUpperCase() : ""
  let decimal = d + m / 60 + s / 3600
  if (ref === negative) decimal = -decimal
  return { decimal, ref: ref || (decimal < 0 ? negative : negative === "W" ? "E" : "N") }
}

export function gpsPosition(path: string): string {
  const { data } = loadExif(path)
  const lat = gpsValue(data.gps, 0x0001, 0x0002, "S")
  const lon = gpsValue(data.gps, 0x0003, 0x0004, "W")
  if (!lat || !lon) throw new SourceError("no GPS data in this image")
  const lines = ["EXIF — GPS position", `Latitude: ${trimNum(lat.decimal)} (${lat.ref})`, `Longitude: ${trimNum(lon.decimal)} (${lon.ref})`]
  const altVal = data.gps.find((e) => e.tag === 0x0006)
  if (altVal && Array.isArray(altVal.values)) {
    const pair = (altVal.values as number[][])[0]
    if (Array.isArray(pair) && pair[1] !== 0) {
      const altRef = data.gps.find((e) => e.tag === 0x0005)
      const below = altRef && Array.isArray(altRef.values) && (altRef.values as number[])[0] === 1
      lines.push(`Altitude: ${trimNum(pair[0] / pair[1])} m (${below ? "below sea level" : "above sea level"})`)
    }
  }
  const date = data.gps.find((e) => e.tag === 0x001d)
  if (typeof date?.values === "string") lines.push(`Date: ${date.values}`)
  const time = data.gps.find((e) => e.tag === 0x0007)
  if (time && Array.isArray(time.values)) {
    const parts = (time.values as number[][]).map(([n, d]) => (d === 0 ? 0 : n / d))
    if (parts.length >= 3) lines.push(`Time: ${parts.slice(0, 3).map((x) => String(Math.floor(x)).padStart(2, "0")).join(":")} UTC`)
  }
  return lines.join("\n")
}

function findEntry(entries: Entry[], tag: number): Entry | undefined {
  return entries.find((e) => e.tag === tag)
}

export function cameraSummary(path: string): string {
  const { data } = loadExif(path)
  if (data.ifd0.length === 0 && data.exif.length === 0) throw new SourceError("no EXIF data found in this image")
  const make = findEntry(data.ifd0, 0x010f)?.values
  const model = findEntry(data.ifd0, 0x0110)?.values
  const camera = [typeof make === "string" ? make : "", typeof model === "string" ? model : ""].filter(Boolean).join(" ")
  const lines = ["EXIF — camera summary", `File: ${path}`]
  if (camera) lines.push(`Camera: ${camera}`)
  const lens = findEntry(data.exif, 0xa434)
  if (lens && typeof lens.values === "string") lines.push(`Lens: ${lens.values}`)
  const taken = findEntry(data.exif, 0x9003) ?? findEntry(data.ifd0, 0x0132)
  if (taken && typeof taken.values === "string") lines.push(`Taken: ${taken.values}`)
  const exp = findEntry(data.exif, 0x829a)
  const fnum = findEntry(data.exif, 0x829d)
  const iso = findEntry(data.exif, 0x8827)
  const exposureParts: string[] = []
  if (exp) exposureParts.push(fmtEntry(exp, false))
  if (fnum) exposureParts.push(`at ${fmtEntry(fnum, false)}`)
  if (iso && Array.isArray(iso.values)) exposureParts.push(`ISO ${(iso.values as number[]).join(", ")}`)
  if (exposureParts.length) lines.push(`Exposure: ${exposureParts.join(" ")}`)
  const focal = findEntry(data.exif, 0x920a)
  if (focal) lines.push(`Focal length: ${fmtEntry(focal, false)}`)
  const w = findEntry(data.exif, 0xa002) ?? findEntry(data.ifd0, 0x0100)
  const h = findEntry(data.exif, 0xa003) ?? findEntry(data.ifd0, 0x0101)
  if (w && h && Array.isArray(w.values) && Array.isArray(h.values)) lines.push(`Image size: ${(w.values as number[])[0]} x ${(h.values as number[])[0]}`)
  const orient = findEntry(data.ifd0, 0x0112)
  if (orient && Array.isArray(orient.values)) lines.push(`Orientation: ${(orient.values as number[])[0]}`)
  const lat = gpsValue(data.gps, 0x0001, 0x0002, "S")
  const lon = gpsValue(data.gps, 0x0003, 0x0004, "W")
  if (lat && lon) lines.push(`GPS: ${trimNum(lat.decimal)}, ${trimNum(lon.decimal)}`)
  return lines.join("\n")
}

function pngChunks(buf: Buffer): Array<{ type: string; data: Buffer }> {
  const out: Array<{ type: string; data: Buffer }> = []
  let pos = 8
  while (pos + 8 <= buf.length) {
    const len = buf.readUInt32BE(pos)
    const type = buf.toString("ascii", pos + 4, pos + 8)
    const start = pos + 8
    if (start + len + 4 > buf.length) break
    out.push({ type, data: buf.subarray(start, start + len) })
    if (type === "IEND") break
    pos = start + len + 4
  }
  return out
}

function findXmp(buf: Buffer): string | undefined {
  const head = "http://ns.adobe.com/xap/1.0/\u0000"
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xd8) {
    for (const seg of jpegSegments(buf)) {
      if (seg.marker !== 0xe1) continue
      const data = buf.subarray(seg.dataStart, seg.dataEnd)
      if (data.length > head.length && data.toString("latin1", 0, head.length) === head) return data.toString("utf8", head.length)
    }
    return undefined
  }
  if (buf.length >= 8 && buf.subarray(0, 8).equals(PNG_SIG)) {
    for (const chunk of pngChunks(buf)) {
      if (chunk.type !== "iTXt") continue
      const d = chunk.data
      let z = d.indexOf(0)
      if (z < 0) continue
      const keyword = d.toString("latin1", 0, z)
      if (keyword !== "XML:com.adobe.xmp") continue
      let p = z + 1
      if (p + 2 > d.length) continue
      const compFlag = d[p]
      p += 2
      z = d.indexOf(0, p)
      if (z < 0) continue
      p = z + 1
      z = d.indexOf(0, p)
      if (z < 0) continue
      p = z + 1
      const body = d.subarray(p)
      if (compFlag === 1) {
        try {
          return new TextDecoder().decode(zlibInflate(body))
        } catch {
          return undefined
        }
      }
      return body.toString("utf8")
    }
    return undefined
  }
  if (buf.length >= 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    let pos = 12
    while (pos + 8 <= buf.length) {
      const fourcc = buf.toString("ascii", pos, pos + 4)
      const size = buf.readUInt32LE(pos + 4)
      const start = pos + 8
      if (start + size > buf.length) break
      if (fourcc === "XMP ") return buf.toString("utf8", start, start + size)
      pos = start + size + (size % 2)
    }
  }
  return undefined
}

function htmlDecode(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (m, e: string) => {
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

function xmpValues(xml: string, name: string): string[] {
  const out: string[] = []
  const elemRe = new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)<\\/${name}>`, "g")
  let m: RegExpExecArray | null
  while ((m = elemRe.exec(xml))) {
    const inner = m[1]
    const lis = [...inner.matchAll(/<rdf:li\b[^>]*>([\s\S]*?)<\/rdf:li>/g)].map((x) => stripXml(x[1]))
    if (lis.length) out.push(...lis)
    else {
      const t = stripXml(inner)
      if (t) out.push(t)
    }
  }
  const attrRe = new RegExp(`${name}\\s*=\\s*"([^"]*)"`, "g")
  while ((m = attrRe.exec(xml))) out.push(htmlDecode(m[1]).trim())
  return out.filter(Boolean)
}

export function readXmp(path: string): string {
  const buf = loadFile(path)
  const xml = findXmp(buf)
  if (!xml) throw new SourceError("no XMP packet found in this image")
  const fields: Array<[string, string]> = [
    ["dc:title", "Title"],
    ["dc:creator", "Creator"],
    ["dc:description", "Description"],
    ["dc:subject", "Subjects"],
    ["xmp:CreatorTool", "CreatorTool"],
    ["xmp:CreateDate", "CreateDate"],
    ["xmp:ModifyDate", "ModifyDate"],
    ["xmp:Rating", "Rating"],
  ]
  const lines = ["EXIF — XMP metadata", `File: ${path}`]
  for (const [name, label] of fields) {
    const vals = xmpValues(xml, name)
    if (vals.length) lines.push(`${label}: ${vals.join("; ")}`)
  }
  if (lines.length === 2) throw new SourceError("XMP packet found but none of the common fields are present")
  return lines.join("\n")
}

const IPTC_NAMES: Record<string, string> = {
  "2:0": "RecordVersion",
  "2:5": "ObjectName",
  "2:10": "Urgency",
  "2:15": "Category",
  "2:20": "SupplementalCategories",
  "2:25": "Keywords",
  "2:40": "SpecialInstructions",
  "2:55": "DateCreated",
  "2:60": "TimeCreated",
  "2:80": "Byline",
  "2:85": "BylineTitle",
  "2:90": "City",
  "2:92": "SubLocation",
  "2:95": "ProvinceState",
  "2:101": "CountryName",
  "2:103": "OriginalTransmissionReference",
  "2:105": "Headline",
  "2:110": "Credit",
  "2:115": "Source",
  "2:116": "CopyrightNotice",
  "2:118": "Contact",
  "2:120": "CaptionAbstract",
  "2:122": "WriterEditor",
}

function findIptcBlock(buf: Buffer): Buffer | undefined {
  if (buf.length < 2 || buf[0] !== 0xff || buf[1] !== 0xd8) return undefined
  const head = "Photoshop 3.0\u0000"
  for (const seg of jpegSegments(buf)) {
    if (seg.marker !== 0xed) continue
    const data = buf.subarray(seg.dataStart, seg.dataEnd)
    if (data.length <= head.length || data.toString("latin1", 0, head.length) !== head) continue
    let pos = head.length
    while (pos + 12 <= data.length) {
      if (data.toString("latin1", pos, pos + 4) !== "8BIM") break
      const id = data.readUInt16BE(pos + 4)
      const nameLen = data[pos + 6]
      // Pascal string: length byte + name bytes, padded to an even total
      let p = pos + 6
      const nameTotal = 1 + nameLen
      p += nameTotal + (nameTotal % 2)
      if (p + 4 > data.length) break
      const size = data.readUInt32BE(p)
      p += 4
      if (p + size > data.length) break
      if (id === 0x0404) return data.subarray(p, p + size)
      pos = p + size + (size % 2)
    }
  }
  return undefined
}

export function readIptc(path: string): string {
  const buf = loadFile(path)
  const block = findIptcBlock(buf)
  if (!block) throw new SourceError("no IPTC data found in this JPEG (no APP13 Photoshop 0x0404 block)")
  const values = new Map<string, string[]>()
  let pos = 0
  while (pos + 5 <= block.length) {
    if (block[pos] !== 0x1c) {
      pos++
      continue
    }
    const record = block[pos + 1]
    const dataset = block[pos + 2]
    let len = block.readUInt16BE(pos + 3)
    pos += 5
    if (len & 0x8000) {
      const n = len & 0x7fff
      if (n > 4 || pos + n > block.length) break
      let ext = 0
      for (let k = 0; k < n; k++) ext = (ext << 8) | block[pos + k]
      pos += n
      len = ext
    }
    if (pos + len > block.length) break
    const raw = block.subarray(pos, pos + len)
    pos += len
    const key = `${record}:${dataset}`
    const text = raw.toString("utf8").replace(/\0+$/, "")
    const list = values.get(key) ?? []
    list.push(text)
    values.set(key, list)
  }
  const lines = ["EXIF — IPTC metadata", `File: ${path}`]
  for (const [key, list] of values) {
    if (key === "1:90") continue
    const label = IPTC_NAMES[key] ?? `Dataset ${key}`
    lines.push(`${label}: ${list.join("; ")}`)
  }
  if (lines.length === 2) throw new SourceError("IPTC block found but it has no datasets")
  return lines.join("\n")
}

const MARKER_NAMES: Record<number, string> = {
  0xd8: "SOI",
  0xd9: "EOI",
  0xda: "SOS",
  0xdb: "DQT",
  0xdd: "DRI",
  0xfe: "COM",
  0xe0: "APP0",
  0xe1: "APP1",
  0xe2: "APP2",
  0xed: "APP13",
  0xee: "APP14",
  0xc4: "DHT",
  0xc0: "SOF0",
  0xc1: "SOF1",
  0xc2: "SOF2",
}

function markerName(m: number): string {
  return MARKER_NAMES[m] ?? (m >= 0xe0 && m <= 0xef ? `APP${m - 0xe0}` : m >= 0xc0 && m <= 0xcf ? `0xFF${m.toString(16).toUpperCase()}` : `0xFF${m.toString(16).toUpperCase()}`)
}

export function listSegments(path: string): string {
  const buf = loadFile(path)
  const segs = jpegSegments(buf)
  const lines = [`JPEG — segments (${path})`, `File size: ${buf.length} bytes`]
  for (const seg of segs) {
    const m = seg.marker
    const name = markerName(m)
    const data = buf.subarray(seg.dataStart, seg.dataEnd)
    let detail = ""
    if (m === 0xe0 && data.length >= 5 && data.toString("latin1", 0, 5) === "JFIF\u0000") detail = " JFIF"
    else if (m === 0xe1 && data.length > 6 && data.toString("latin1", 0, 6) === "Exif\u0000\u0000") detail = " Exif"
    else if (m === 0xe1 && data.toString("latin1", 0, 28) === "http://ns.adobe.com/xap/1.0/") detail = " XMP"
    else if (m === 0xe2 && data.toString("latin1", 0, 11) === "ICC_PROFILE") detail = " ICC"
    else if (m === 0xed && data.toString("latin1", 0, 14) === "Photoshop 3.0\u0000") detail = " Photoshop"
    if (m >= 0xc0 && m <= 0xc3 || m === 0xc5 || m === 0xc6 || m === 0xc7) {
      if (data.length >= 6) {
        const precision = data[0]
        const height = data.readUInt16BE(1)
        const width = data.readUInt16BE(3)
        const comps = data[5]
        lines.push(`- ${name}${detail} — ${width} x ${height}, ${precision}-bit, ${comps} components, ${data.length} bytes`)
        continue
      }
    }
    if (m === 0xda) {
      lines.push(`- ${name} — scan header ${data.length} bytes, compressed image data starts after it`)
      continue
    }
    const lenText = data.length ? ` — ${data.length} bytes` : ""
    lines.push(`- ${name}${detail}${lenText}`)
  }
  return lines.join("\n")
}
const MAX_TEXT = 18000

function clipText(s: string, max = MAX_TEXT): string {
  return s.length > max ? `${s.slice(0, max - 40)}\n… (truncated, ${s.length} chars total)` : s
}

function jsonValue(entry: Entry): unknown {
  const v = entry.values
  if (Array.isArray(v) && v.length > 0 && Array.isArray(v[0])) {
    const nums = (v as number[][]).map(([n, d]) => (d === 0 ? n : Math.round((n / d) * 1e6) / 1e6))
    return nums.length === 1 ? nums[0] : nums
  }
  if (Array.isArray(v) && v.length === 1) return v[0]
  return v
}

function entriesToObject(entries: Entry[], names: Record<number, string>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const e of entries) {
    if (e.tag === 0x8769 || e.tag === 0x8825 || e.tag === 0xa005) continue
    out[names[e.tag] ?? `0x${e.tag.toString(16).padStart(4, "0")}`] = jsonValue(e)
  }
  return out
}

function normalizeExifDate(s: string): string {
  const m = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(s.trim())
  if (!m) return s.trim()
  return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}`
}

export function dumpExifTags(path: string): string {
  const { container, data } = loadExif(path)
  const total = data.ifd0.length + data.exif.length + data.gps.length
  if (total === 0) throw new SourceError("no EXIF data found in this image")
  const lines = [`EXIF — tag dump (${container})`, `File: ${path}`, `Entries: ${total}`]
  const dump = (section: string, entries: Entry[], names: Record<number, string>, isGps = false) => {
    for (const e of entries) {
      if (e.tag === 0x8769 || e.tag === 0x8825 || e.tag === 0xa005) continue
      const name = names[e.tag] ?? `Tag 0x${e.tag.toString(16).padStart(4, "0")}`
      lines.push(`${section} 0x${e.tag.toString(16).padStart(4, "0")} ${name} (type ${e.type}, count ${e.count}): ${fmtEntry(e, isGps)}`)
    }
  }
  dump("IFD0", data.ifd0, TAG_NAMES)
  dump("Exif", data.exif, TAG_NAMES)
  dump("GPS", data.gps, GPS_NAMES, true)
  return lines.join("\n")
}

export function exifJson(path: string): string {
  const { container, data } = loadExif(path)
  if (data.ifd0.length + data.exif.length + data.gps.length === 0) throw new SourceError("no EXIF data found in this image")
  const obj = {
    container,
    byteOrder: data.le ? "II" : "MM",
    ifd0: entriesToObject(data.ifd0, TAG_NAMES),
    exif: entriesToObject(data.exif, TAG_NAMES),
    gps: entriesToObject(data.gps, GPS_NAMES),
  }
  return clipText(["EXIF — JSON", JSON.stringify(obj, null, 2)].join("\n"))
}

export function exifDates(path: string): string {
  const { data } = loadExif(path)
  const lines = ["EXIF — dates", `File: ${path}`]
  const dateRows: Array<[string, Entry | undefined]> = [
    ["DateTime", findEntry(data.ifd0, 0x0132)],
    ["DateTimeOriginal", findEntry(data.exif, 0x9003)],
    ["DateTimeDigitized", findEntry(data.exif, 0x9004)],
  ]
  for (const [label, entry] of dateRows) {
    if (entry && typeof entry.values === "string") {
      lines.push(`${label}: ${entry.values} (ISO: ${normalizeExifDate(entry.values)})`)
    }
  }
  const gpsDate = findEntry(data.gps, 0x001d)
  if (gpsDate && typeof gpsDate.values === "string") {
    const gpsTime = findEntry(data.gps, 0x0007)
    let timeText = ""
    if (gpsTime && Array.isArray(gpsTime.values)) {
      const parts = (gpsTime.values as number[][]).map(([n, d]) => (d === 0 ? 0 : n / d))
      if (parts.length >= 3) timeText = `T${parts.slice(0, 3).map((x) => String(Math.floor(x)).padStart(2, "0")).join(":")}Z`
    }
    const iso = normalizeExifDate(gpsDate.values).replace(/:/g, "-") + timeText
    lines.push(`GPSDateStamp: ${gpsDate.values}${timeText ? ` (ISO: ${iso})` : ""}`)
  }
  if (lines.length === 2) lines.push("Dates: none")
  return lines.join("\n")
}

function dmsFromGps(gps: Entry[], refTag: number, valTag: number, negRef: string): string | undefined {
  const val = gps.find((e) => e.tag === valTag)
  if (!val || !Array.isArray(val.values)) return undefined
  const rats = val.values as number[][]
  if (rats.length < 3 || !Array.isArray(rats[0])) return undefined
  const [d, m, s] = rats.slice(0, 3).map(([n, den]) => (den === 0 ? 0 : n / den))
  const refEntry = gps.find((e) => e.tag === refTag)
  const ref = typeof refEntry?.values === "string" ? refEntry.values.trim().toUpperCase() : ""
  const negative = ref === negRef || (ref === "" && d < 0)
  const totalSec = Math.abs(d) * 3600 + Math.abs(m) * 60 + Math.abs(s)
  const deg = Math.floor(totalSec / 3600)
  const min = Math.floor((totalSec - deg * 3600) / 60)
  const sec = totalSec - deg * 3600 - min * 60
  const decimal = (negative ? -1 : 1) * (Math.abs(d) + Math.abs(m) / 60 + Math.abs(s) / 3600)
  const hemi = ref || (negative ? negRef : negRef === "W" ? "E" : "N")
  return `${deg}° ${min}' ${trimNum(sec)}" ${hemi} (${trimNum(decimal)})`
}

export function gpsDms(path: string): string {
  const { data } = loadExif(path)
  const lat = dmsFromGps(data.gps, 0x0001, 0x0002, "S")
  const lon = dmsFromGps(data.gps, 0x0003, 0x0004, "W")
  if (!lat || !lon) throw new SourceError("no GPS data in this image")
  const lines = ["EXIF — GPS DMS", `File: ${path}`, `Latitude: ${lat}`, `Longitude: ${lon}`]
  const alt = data.gps.find((e) => e.tag === 0x0006)
  if (alt && Array.isArray(alt.values)) {
    const pair = (alt.values as number[][])[0]
    if (Array.isArray(pair) && pair[1] !== 0) lines.push(`Altitude: ${trimNum(pair[0] / pair[1])} m`)
  }
  return lines.join("\n")
}

function imageDimensions(buf: Buffer): { format: string; width?: number; height?: number; detail: string } {
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xd8) {
    for (const seg of jpegSegments(buf)) {
      const m = seg.marker
      if ((m >= 0xc0 && m <= 0xc3) || m === 0xc5 || m === 0xc6 || m === 0xc7 || m === 0xc9 || m === 0xca || m === 0xcb || m === 0xcd || m === 0xce || m === 0xcf) {
        const data = buf.subarray(seg.dataStart, seg.dataEnd)
        if (data.length >= 6) {
          return {
            format: "JPEG",
            width: data.readUInt16BE(3),
            height: data.readUInt16BE(1),
            detail: `${data[0]}-bit, ${data[5]} component(s), ${markerName(m)}`,
          }
        }
      }
    }
    return { format: "JPEG", detail: "dimensions not found in a SOF segment" }
  }
  if (buf.length >= 8 && buf.subarray(0, 8).equals(PNG_SIG)) {
    for (const chunk of pngChunks(buf)) {
      if (chunk.type === "IHDR" && chunk.data.length >= 13) {
        const d = chunk.data
        return {
          format: "PNG",
          width: d.readUInt32BE(0),
          height: d.readUInt32BE(4),
          detail: `${d[8]}-bit, color type ${d[9]}, interlace ${d[12]}`,
        }
      }
    }
    return { format: "PNG", detail: "IHDR chunk not found" }
  }
  if (buf.length >= 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    let pos = 12
    while (pos + 8 <= buf.length) {
      const fourcc = buf.toString("ascii", pos, pos + 4)
      const size = buf.readUInt32LE(pos + 4)
      const start = pos + 8
      if (start + size > buf.length) break
      if (fourcc === "VP8X" && size >= 10) {
        const d = buf.subarray(start, start + size)
        const width = (d[4] | (d[5] << 8) | (d[6] << 16)) + 1
        const height = (d[7] | (d[8] << 8) | (d[9] << 16)) + 1
        return { format: "WebP", width, height, detail: `extended (VP8X), flags 0x${d[0].toString(16).padStart(2, "0")}` }
      }
      if (fourcc === "VP8 " && size >= 10) {
        const d = buf.subarray(start, start + size)
        if (d.length >= 10 && d[3] === 0x9d && d[4] === 0x01 && d[5] === 0x2a) {
          return { format: "WebP", width: d.readUInt16LE(6) & 0x3fff, height: d.readUInt16LE(8) & 0x3fff, detail: "lossy (VP8)" }
        }
      }
      if (fourcc === "VP8L" && size >= 5) {
        const d = buf.subarray(start, start + size)
        if (d[0] === 0x2f) {
          const bits = d.readUInt32LE(1)
          return { format: "WebP", width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1, detail: "lossless (VP8L)" }
        }
      }
      pos = start + size + (size % 2)
    }
    return { format: "WebP", detail: "dimensions not found in a VP8X, VP8 or VP8L chunk" }
  }
  if (buf.length >= 4 && ((buf[0] === 0x49 && buf[1] === 0x49 && buf[2] === 0x2a && buf[3] === 0) || (buf[0] === 0x4d && buf[1] === 0x4d && buf[2] === 0 && buf[3] === 0x2a))) {
    const data = readTiff(buf)
    const w = findEntry(data.ifd0, 0x0100)
    const h = findEntry(data.ifd0, 0x0101)
    if (w && h && Array.isArray(w.values) && Array.isArray(h.values)) {
      return {
        format: "TIFF",
        width: Number((w.values as number[])[0]),
        height: Number((h.values as number[])[0]),
        detail: data.le ? "little-endian" : "big-endian",
      }
    }
    return { format: "TIFF", detail: "ImageWidth/ImageLength tags not found" }
  }
  throw new SourceError("unsupported image format (JPEG, PNG, WebP and TIFF are supported)")
}

export function imageInfo(path: string): string {
  const buf = loadFile(path)
  const info = imageDimensions(buf)
  const lines = ["Image — info", `File: ${path}`, `Format: ${info.format}`, `Bytes: ${buf.length}`]
  if (info.width !== undefined && info.height !== undefined) {
    lines.push(`Dimensions: ${info.width} x ${info.height}`, `Pixels: ${info.width * info.height}`)
  } else {
    lines.push("Dimensions: unknown")
  }
  lines.push(`Detail: ${info.detail}`)
  return lines.join("\n")
}

const ORIENTATIONS: Record<number, { name: string; rotation: number; mirrored: boolean; note: string }> = {
  1: { name: "Normal", rotation: 0, mirrored: false, note: "no transform needed" },
  2: { name: "Mirrored horizontal", rotation: 0, mirrored: true, note: "flip left-right" },
  3: { name: "Rotated 180", rotation: 180, mirrored: false, note: "rotate 180 degrees" },
  4: { name: "Mirrored vertical", rotation: 0, mirrored: true, note: "flip top-bottom" },
  5: { name: "Mirrored horizontal, rotated 270 CW", rotation: 270, mirrored: true, note: "transpose" },
  6: { name: "Rotated 90 CW", rotation: 90, mirrored: false, note: "rotate 90 degrees clockwise" },
  7: { name: "Mirrored horizontal, rotated 90 CW", rotation: 90, mirrored: true, note: "transverse" },
  8: { name: "Rotated 270 CW", rotation: 270, mirrored: false, note: "rotate 90 degrees counter-clockwise" },
}

export function orientationInfo(path: string, orientation?: number): string {
  let value = orientation
  if (value === undefined) {
    const { data } = loadExif(path)
    const entry = findEntry(data.ifd0, 0x0112)
    if (!entry || !Array.isArray(entry.values) || (entry.values as number[]).length === 0) {
      return ["EXIF — orientation", `File: ${path}`, "Orientation tag: missing", "Assumed: 1 (Normal)"].join("\n")
    }
    value = (entry.values as number[])[0]
  }
  if (!Number.isInteger(value) || value < 1 || value > 8) throw new SourceError("orientation must be an integer from 1 to 8")
  const info = ORIENTATIONS[value]
  return [
    "EXIF — orientation",
    `File: ${path}`,
    `Orientation: ${value}`,
    `Meaning: ${info.name}`,
    `Rotation: ${info.rotation} degrees`,
    `Mirrored: ${info.mirrored ? "yes" : "no"}`,
    `Action: ${info.note}`,
  ].join("\n")
}

function xmlAttrs(tag: string): Array<[string, string]> {
  const out: Array<[string, string]> = []
  const re = /([A-Za-z][\w-]*:[\w.-]+)\s*=\s*"([^"]*)"/g
  let m: RegExpExecArray | null
  while ((m = re.exec(tag))) out.push([m[1], m[2]])
  return out
}

const XMP_SKIP_ATTRS = new Set(["rdf:about", "rdf:resource", "rdf:parseType", "xml:lang", "xml:space"])

export function listXmpFields(path: string): string {
  const buf = loadFile(path)
  const xml = findXmp(buf)
  if (!xml) throw new SourceError("no XMP packet found in this image")
  const fields: Array<[string, string]> = []
  const seen = new Set<string>()
  const push = (key: string, value: string) => {
    const v = value.trim()
    if (!v || seen.has(key)) return
    seen.add(key)
    fields.push([key, v])
  }
  const names: string[] = []
  const nameSeen = new Set<string>()
  const openRe = /<([A-Za-z][\w-]*:[\w.-]+)\b[^>]*>/g
  let m: RegExpExecArray | null
  while ((m = openRe.exec(xml))) {
    if (!nameSeen.has(m[1])) {
      nameSeen.add(m[1])
      names.push(m[1])
    }
    for (const [key, raw] of xmlAttrs(m[0])) {
      if (key.startsWith("xmlns") || XMP_SKIP_ATTRS.has(key)) continue
      push(key, htmlDecode(raw))
    }
  }
  for (const name of names) {
    if (name.startsWith("rdf:") || name.startsWith("x:") || name.startsWith("xml")) continue
    const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    const elemRe = new RegExp(`<${esc}\\b[^>]*>([\\s\\S]*?)<\\/${esc}>`, "g")
    let e: RegExpExecArray | null
    while ((e = elemRe.exec(xml))) {
      const inner = e[1]
      if (inner.includes("<")) {
        const lis = [...inner.matchAll(/<rdf:li\b[^>]*>([\s\S]*?)<\/rdf:li>/g)].map((x) => stripXml(x[1])).filter(Boolean)
        if (lis.length) push(name, lis.join("; "))
        continue
      }
      push(name, stripXml(inner))
    }
  }
  const lines = [`EXIF — XMP fields (${fields.length})`, `File: ${path}`]
  for (const [key, value] of fields) lines.push(`${key}: ${value}`)
  return clipText(lines.join("\n"))
}

export function readXmpRaw(path: string): string {
  const buf = loadFile(path)
  const xml = findXmp(buf)
  if (!xml) throw new SourceError("no XMP packet found in this image")
  return clipText(["EXIF — raw XMP", `File: ${path}`, "", xml].join("\n"))
}

function iptcText(raw: Buffer): string {
  let out = ""
  for (const b of raw) {
    if (b === 0) continue
    if (b === 9 || b === 10 || b === 13 || (b >= 32 && b < 127)) out += String.fromCharCode(b)
    else out += `\\x${b.toString(16).padStart(2, "0")}`
  }
  return out
}

export function listIptcDatasets(path: string): string {
  const buf = loadFile(path)
  const block = findIptcBlock(buf)
  if (!block) throw new SourceError("no IPTC data found in this JPEG (no APP13 Photoshop 0x0404 block)")
  const rows: Array<{ key: string; text: string }> = []
  let pos = 0
  while (pos + 5 <= block.length) {
    if (block[pos] !== 0x1c) {
      pos++
      continue
    }
    const record = block[pos + 1]
    const dataset = block[pos + 2]
    let len = block.readUInt16BE(pos + 3)
    pos += 5
    if (len & 0x8000) {
      const n = len & 0x7fff
      if (n > 4 || pos + n > block.length) break
      let ext = 0
      for (let k = 0; k < n; k++) ext = (ext << 8) | block[pos + k]
      pos += n
      len = ext
    }
    if (pos + len > block.length) break
    const raw = block.subarray(pos, pos + len)
    pos += len
    rows.push({ key: `${record}:${dataset}`, text: iptcText(raw) })
  }
  const lines = ["EXIF — IPTC datasets", `File: ${path}`, `Datasets: ${rows.length}`]
  for (const row of rows) {
    const label = IPTC_NAMES[row.key] ?? `Dataset ${row.key}`
    lines.push(`${row.key} (${label}): ${row.text}`)
  }
  return lines.join("\n")
}

export function listPngChunks(path: string): string {
  const buf = loadFile(path)
  if (buf.length < 8 || !buf.subarray(0, 8).equals(PNG_SIG)) throw new SourceError("not a PNG file (bad signature)")
  const chunks = pngChunks(buf)
  const lines = ["PNG — chunks", `File: ${path}`, `Chunks: ${chunks.length}`]
  for (const c of chunks) {
    let detail = ""
    if (c.type === "IHDR" && c.data.length >= 13) {
      detail = ` — ${c.data.readUInt32BE(0)} x ${c.data.readUInt32BE(4)}, ${c.data[8]}-bit, color type ${c.data[9]}`
    } else if (c.type === "tEXt" || c.type === "iTXt") {
      const z = c.data.indexOf(0)
      if (z > 0) detail = ` — keyword ${c.data.toString("latin1", 0, z)}`
    } else if (c.type === "eXIf") {
      detail = " — EXIF payload"
    }
    lines.push(`- ${c.type}: ${c.data.length} bytes${detail}`)
  }
  return lines.join("\n")
}

export function listWebpChunks(path: string): string {
  const buf = loadFile(path)
  if (buf.length < 12 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") {
    throw new SourceError("not a WebP file (missing RIFF/WEBP header)")
  }
  const declared = buf.readUInt32LE(4)
  const chunkLines: string[] = []
  let pos = 12
  let count = 0
  while (pos + 8 <= buf.length) {
    const fourcc = buf.toString("ascii", pos, pos + 4)
    const size = buf.readUInt32LE(pos + 4)
    const start = pos + 8
    if (start + size > buf.length) throw new SourceError(`WebP chunk ${fourcc.trim() || "(padding)"} is truncated`)
    count++
    let detail = ""
    if (fourcc === "VP8X" && size >= 10) {
      const d = buf.subarray(start, start + size)
      const width = (d[4] | (d[5] << 8) | (d[6] << 16)) + 1
      const height = (d[7] | (d[8] << 8) | (d[9] << 16)) + 1
      detail = ` — canvas ${width} x ${height}, flags 0x${d[0].toString(16).padStart(2, "0")}`
    } else if (fourcc === "EXIF") {
      detail = " — EXIF payload"
    } else if (fourcc === "XMP ") {
      detail = " — XMP payload"
    } else if (fourcc === "ICCP") {
      detail = " — ICC profile"
    }
    chunkLines.push(`- ${fourcc.trim() || "(padding)"}: ${size} bytes${detail}`)
    pos = start + size + (size % 2)
  }
  return ["WebP — chunks", `File: ${path}`, `Declared size: ${declared} bytes`, `Chunks: ${count}`, ...chunkLines].join("\n")
}

export function readJpegComment(path: string): string {
  const buf = loadFile(path)
  if (buf.length < 2 || buf[0] !== 0xff || buf[1] !== 0xd8) throw new SourceError("not a JPEG file (missing SOI marker)")
  const comments: string[] = []
  for (const seg of jpegSegments(buf)) {
    if (seg.marker !== 0xfe) continue
    comments.push(buf.subarray(seg.dataStart, seg.dataEnd).toString("utf8").replace(/\0+$/, ""))
  }
  const lines = ["JPEG — comments", `File: ${path}`, `Comments: ${comments.length}`]
  comments.forEach((c, i) => lines.push(`${i + 1}. ${c}`))
  if (comments.length === 0) lines.push("No COM segments found.")
  return lines.join("\n")
}

export function iccProfileSummary(path: string): string {
  const buf = loadFile(path)
  if (buf.length < 2 || buf[0] !== 0xff || buf[1] !== 0xd8) throw new SourceError("ICC profiles can only be read from JPEG files")
  const head = "ICC_PROFILE\0"
  const parts: Array<{ seq: number; total: number; data: Buffer }> = []
  for (const seg of jpegSegments(buf)) {
    if (seg.marker !== 0xe2) continue
    const data = buf.subarray(seg.dataStart, seg.dataEnd)
    if (data.length > head.length + 2 && data.toString("latin1", 0, head.length) === head) {
      parts.push({ seq: data[head.length], total: data[head.length + 1], data: data.subarray(head.length + 2) })
    }
  }
  if (parts.length === 0) return ["EXIF — ICC profile", `File: ${path}`, "ICC profile: none"].join("\n")
  parts.sort((a, b) => a.seq - b.seq)
  const declared = parts[0].total
  if (declared !== parts.length) throw new SourceError(`ICC profile is incomplete: ${parts.length} of ${declared} chunk(s) present`)
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].seq !== i + 1) throw new SourceError("ICC profile chunks are out of sequence")
  }
  const prof = Buffer.concat(parts.map((p) => p.data))
  if (prof.length < 132) throw new SourceError("ICC profile is too short to hold a header and tag table")
  const sig = (off: number, len = 4): string => prof.toString("latin1", off, off + len)
  const version = `${prof[8]}.${prof[9] >> 4}.${prof[9] & 0x0f}`
  const lines = [
    "EXIF — ICC profile",
    `File: ${path}`,
    `Chunks: ${parts.length}`,
    `Bytes: ${prof.length}`,
    `Declared size: ${prof.readUInt32BE(0)}`,
    `Version: ${version}`,
    `Class: ${sig(12).trim() || "(unknown)"}`,
    `Color space: ${sig(16).trim() || "(unknown)"}`,
    `PCS: ${sig(20).trim() || "(unknown)"}`,
    `CMM: ${sig(4).trim() || "(unknown)"}`,
  ]
  const tagCount = prof.readUInt32BE(128)
  let description = ""
  for (let i = 0; i < tagCount; i++) {
    const base = 132 + i * 12
    if (base + 12 > prof.length) break
    if (sig(base) !== "desc") continue
    const off = prof.readUInt32BE(base + 4)
    const size = prof.readUInt32BE(base + 8)
    if (off + size > prof.length || size < 12) continue
    const type = sig(off)
    if (type === "desc") {
      const count = prof.readUInt32BE(off + 8)
      if (count > 0 && count <= size - 12) description = prof.toString("latin1", off + 12, off + 12 + count).replace(/\0+$/, "")
    } else if (type === "mluc") {
      const recCount = prof.readUInt32BE(off + 8)
      if (recCount > 0 && size >= 28) {
        const len = prof.readUInt32BE(off + 20)
        const strOff = prof.readUInt32BE(off + 24)
        if (len > 0 && len % 2 === 0 && off + strOff + len <= prof.length) {
          const slice = Buffer.from(prof.subarray(off + strOff, off + strOff + len))
          description = slice.swap16().toString("utf16le")
        }
      }
    }
  }
  if (description) lines.push(`Description: ${description}`)
  return lines.join("\n")
}

export function metadataInventory(path: string): string {
  const buf = loadFile(path)
  const info = imageDimensions(buf)
  const lines = ["EXIF — metadata inventory", `File: ${path}`, `Format: ${info.format}`, `Bytes: ${buf.length}`]
  let exifLine = "EXIF: no"
  try {
    const { tiff } = findExif(buf)
    const t = readTiff(tiff)
    exifLine = `EXIF: yes (IFD0 ${t.ifd0.length} entries, Exif ${t.exif.length}, GPS ${t.gps.length})`
  } catch {
    exifLine = "EXIF: no"
  }
  lines.push(exifLine)
  lines.push(`XMP: ${findXmp(buf) !== undefined ? "yes" : "no"}`)
  lines.push(`IPTC: ${findIptcBlock(buf) !== undefined ? "yes" : "no"}`)
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xd8) {
    const segs = jpegSegments(buf)
    let comments = 0
    let iccChunks = 0
    const head = "ICC_PROFILE\0"
    for (const seg of segs) {
      if (seg.marker === 0xfe) comments++
      if (seg.marker === 0xe2) {
        const data = buf.subarray(seg.dataStart, seg.dataEnd)
        if (data.length > head.length && data.toString("latin1", 0, head.length) === head) iccChunks++
      }
    }
    lines.push(`ICC profile: ${iccChunks > 0 ? `yes (${iccChunks} chunk(s))` : "no"}`)
    lines.push(`JPEG comments: ${comments}`)
    lines.push(`JPEG segments: ${segs.length}`)
  } else if (info.format === "PNG") {
    const chunks = pngChunks(buf)
    const hasIcc = chunks.some((c) => c.type === "iCCP")
    lines.push(`ICC profile: ${hasIcc ? "yes (iCCP chunk)" : "no"}`)
    lines.push(`PNG chunks: ${chunks.length}`)
  } else {
    lines.push("ICC profile: no")
  }
  return lines.join("\n")
}

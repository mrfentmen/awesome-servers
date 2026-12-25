/**
 * protobuf-wire-mcp — offline toolkit (Protobuf wire format). No network, no API key, no environment variables.
 *
 * Everything runs locally in the Node.js process.
 */
export class SourceError extends Error {}


const HEX_RE = /^[0-9a-fA-F]*$/
const U64_MAX = (1n << 64n) - 1n
const I64_MIN = -(1n << 63n)
const I64_MAX = (1n << 63n) - 1n

function toHex(bytes: number[]): string {
  return bytes.map((b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ")
}

function parseHex(input: string, label: string): number[] {
  const cleaned = input.replace(/0x/gi, "").replace(/[\s,:_-]/g, "")
  if (!cleaned) throw new SourceError(`${label} must not be empty`)
  if (cleaned.length % 2 !== 0) throw new SourceError(`${label} must have an even number of hex digits`)
  if (!HEX_RE.test(cleaned)) throw new SourceError(`${label} contains non-hex characters`)
  const out: number[] = []
  for (let i = 0; i < cleaned.length; i += 2) out.push(parseInt(cleaned.slice(i, i + 2), 16))
  return out
}

function fmtBig(n: bigint): string {
  return n <= BigInt(Number.MAX_SAFE_INTEGER) && n >= -BigInt(Number.MAX_SAFE_INTEGER) ? String(n) : n.toString()
}

function encodeVarintBig(n: bigint): number[] {
  if (n < 0n || n > U64_MAX) throw new SourceError("varint value must be in 0..18446744073709551615")
  const out: number[] = []
  let v = n
  do {
    let b = Number(v & 0x7fn)
    v >>= 7n
    if (v > 0n) b |= 0x80
    out.push(b)
  } while (v > 0n)
  return out
}

function readVarint(b: number[], pos: number): { value: bigint; next: number } {
  let result = 0n
  let shift = 0n
  for (let i = 0; i < 10; i++) {
    if (pos >= b.length) throw new SourceError("varint is truncated")
    const byte = b[pos++]
    if (i === 9 && byte > 1) throw new SourceError("varint is longer than 10 bytes")
    result |= BigInt(byte & 0x7f) << shift
    if ((byte & 0x80) === 0) return { value: result, next: pos }
    shift += 7n
  }
  throw new SourceError("varint is longer than 10 bytes")
}

function parseUint(text: string, min: bigint, max: bigint, label: string): bigint {
  if (!/^\d+$/.test(text)) throw new SourceError(`${label} must be a non-negative integer in decimal`)
  const n = BigInt(text)
  if (n < min || n > max) throw new SourceError(`${label} must be in ${min}..${max}`)
  return n
}

function parseSigned(text: string, label: string): bigint {
  if (!/^-?\d+$/.test(text)) throw new SourceError(`${label} must be an integer in decimal`)
  const n = BigInt(text)
  if (n < I64_MIN || n > I64_MAX) throw new SourceError(`${label} must fit a signed 64-bit integer`)
  return n
}

const WIRE_NAMES: Record<number, string> = { 0: "varint", 1: "fixed64", 2: "length-delimited", 3: "start group", 4: "end group", 5: "fixed32" }

function printableText(bytes: number[]): string | undefined {
  if (bytes.length === 0) return undefined
  const text = Buffer.from(bytes).toString("utf8")
  if (text.includes("\ufffd")) return undefined
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 0
    if (c !== 9 && c !== 10 && c !== 13 && (c < 32 || c === 127)) return undefined
  }
  return text
}

function decodeFields(
  b: number[],
  start: number,
  end: number,
  indent: string,
  depth: number
): { lines: string[]; next: number; count: number; endedGroup?: bigint } {
  if (depth > 32) throw new SourceError("message nesting is deeper than 32 levels")
  let pos = start
  const lines: string[] = []
  let count = 0
  while (pos < end) {
    const key = readVarint(b, pos)
    pos = key.next
    const field = key.value >> 3n
    const wt = Number(key.value & 7n)
    if (field <= 0n) throw new SourceError("field number 0 is invalid")
    if (field > 536870911n) throw new SourceError(`field number ${field} is larger than 536870911`)
    if (wt === 4) {
      if (depth === 0) throw new SourceError("unexpected end-group tag")
      return { lines, next: pos, count, endedGroup: field }
    }
    count++
    if (wt === 0) {
      const v = readVarint(b, pos)
      pos = v.next
      lines.push(`${indent}field ${field} (varint): ${fmtBig(v.value)}`)
    } else if (wt === 1) {
      if (pos + 8 > end) throw new SourceError(`field ${field} (fixed64) is truncated`)
      const slice = b.slice(pos, pos + 8)
      pos += 8
      const dv = new DataView(new Uint8Array(slice).buffer)
      lines.push(`${indent}field ${field} (fixed64): 0x${slice.map((x) => x.toString(16).padStart(2, "0")).join("")} (${fmtBig(dv.getBigUint64(0, true))})`)
    } else if (wt === 5) {
      if (pos + 4 > end) throw new SourceError(`field ${field} (fixed32) is truncated`)
      const slice = b.slice(pos, pos + 4)
      pos += 4
      const dv = new DataView(new Uint8Array(slice).buffer)
      lines.push(`${indent}field ${field} (fixed32): 0x${slice.map((x) => x.toString(16).padStart(2, "0")).join("")} (${dv.getUint32(0, true)})`)
    } else if (wt === 2) {
      const lv = readVarint(b, pos)
      pos = lv.next
      if (lv.value > BigInt(end - pos)) throw new SourceError(`field ${field} (length-delimited) is truncated: needs ${lv.value} bytes, ${end - pos} remain`)
      const payload = b.slice(pos, pos + Number(lv.value))
      pos += payload.length
      if (payload.length === 0) {
        lines.push(`${indent}field ${field} (bytes): (empty)`)
        continue
      }
      const text = printableText(payload)
      if (text !== undefined) {
        lines.push(`${indent}field ${field} (string): ${JSON.stringify(text)}`)
        continue
      }
      let nested: { lines: string[]; next: number; count: number; endedGroup?: bigint } | undefined
      try {
        const sub = decodeFields(payload, 0, payload.length, `${indent}  `, depth + 1)
        if (sub.next === payload.length && sub.count > 0 && sub.endedGroup === undefined) nested = sub
      } catch {
        nested = undefined
      }
      if (nested) {
        lines.push(`${indent}field ${field} (message):`, ...nested.lines)
      } else {
        lines.push(`${indent}field ${field} (bytes): ${toHex(payload)}`)
      }
    } else if (wt === 3) {
      lines.push(`${indent}field ${field} (start group):`)
      const sub = decodeFields(b, pos, end, `${indent}  `, depth + 1)
      if (sub.endedGroup === undefined) throw new SourceError(`group field ${field} has no end tag`)
      if (sub.endedGroup !== field) throw new SourceError(`group field ${field} is closed by end tag for field ${sub.endedGroup}`)
      lines.push(...sub.lines, `${indent}field ${field} (end group)`)
      pos = sub.next
      count += sub.count
    } else {
      throw new SourceError(`wire type ${wt} is invalid for field ${field}`)
    }
  }
  return { lines, next: pos, count }
}

export function decodeWire(input: string): string {
  const b = parseHex(input, "hex")
  const result = decodeFields(b, 0, b.length, "", 0)
  return ["Protobuf wire — decoded", `Fields: ${result.count}`, ...result.lines].join("\n")
}

export function encodeField(fieldNumber: number, wireType: string, value: string, encoding = "text"): string {
  if (!Number.isInteger(fieldNumber) || fieldNumber < 1 || fieldNumber > 536870911) throw new SourceError("field_number must be an integer from 1 to 536870911")
  if (fieldNumber >= 19000 && fieldNumber <= 19999) throw new SourceError("field numbers 19000..19999 are reserved for the Protobuf implementation")
  const keys: Record<string, number> = { varint: 0, fixed64: 1, length_delimited: 2, fixed32: 5 }
  const wt = keys[wireType]
  if (wt === undefined) throw new SourceError("wire_type must be one of: varint, fixed64, length_delimited, fixed32")
  if (encoding !== "text" && encoding !== "hex") throw new SourceError('encoding must be "text" or "hex"')
  const key = [...encodeVarintBig(BigInt(fieldNumber * 8 + wt))]
  let body: number[] = []
  if (wt === 0) {
    body = encodeVarintBig(parseUint(value.trim(), 0n, U64_MAX, "value"))
  } else if (wt === 1) {
    const raw = value.trim().toLowerCase().startsWith("0x") ? parseHex(value, "value") : undefined
    if (raw) {
      if (raw.length !== 8) throw new SourceError("fixed64 hex value must be exactly 8 bytes")
      body = raw
    } else {
      const n = parseUint(value.trim(), 0n, U64_MAX, "value")
      for (let i = 0; i < 8; i++) body.push(Number((n >> BigInt(i * 8)) & 0xffn))
    }
  } else if (wt === 5) {
    const raw = value.trim().toLowerCase().startsWith("0x") ? parseHex(value, "value") : undefined
    if (raw) {
      if (raw.length !== 4) throw new SourceError("fixed32 hex value must be exactly 4 bytes")
      body = raw
    } else {
      const n = parseUint(value.trim(), 0n, 0xffffffffn, "value")
      for (let i = 0; i < 4; i++) body.push(Number((n >> BigInt(i * 8)) & 0xffn))
    }
  } else {
    const payload = encoding === "hex" ? parseHex(value, "value") : Array.from(Buffer.from(value, "utf8"))
    body = [...encodeVarintBig(BigInt(payload.length)), ...payload]
  }
  const bytes = [...key, ...body]
  return ["Protobuf wire — encoded field", `Field: ${fieldNumber}`, `Wire type: ${WIRE_NAMES[wt]} (${wt})`, `Hex: ${toHex(bytes)}`].join("\n")
}

export function encodeVarint(value: string): string {
  const n = parseUint(value.trim(), 0n, U64_MAX, "value")
  const bytes = encodeVarintBig(n)
  return ["Protobuf — varint", `Value: ${n.toString()}`, `Bytes: ${bytes.length}`, `Hex: ${toHex(bytes)}`].join("\n")
}

export function decodeVarint(input: string): string {
  const b = parseHex(input, "hex")
  const r = readVarint(b, 0)
  const lines = ["Protobuf — varint", `Value: ${r.value.toString()}`, `Bytes used: ${r.next} of ${b.length}`]
  if (r.value > I64_MAX) lines.push(`As signed int64: ${(r.value - (1n << 64n)).toString()}`)
  if (r.next < b.length) lines.push(`Warning: ${b.length - r.next} trailing byte(s) after the varint`)
  return lines.join("\n")
}

export function zigzagEncode(value: string): string {
  const n = parseSigned(value.trim(), "value")
  const zz = n >= 0n ? n << 1n : ((-n) << 1n) - 1n
  const bytes = encodeVarintBig(zz)
  return ["Protobuf — zigzag encode", `Signed: ${n.toString()}`, `Zigzag: ${zz.toString()}`, `Hex: ${toHex(bytes)}`].join("\n")
}

export function zigzagDecode(value: string): string {
  const zz = parseUint(value.trim(), 0n, U64_MAX, "value")
  const signed = (zz >> 1n) ^ -(zz & 1n)
  return ["Protobuf — zigzag decode", `Zigzag: ${zz.toString()}`, `Signed: ${signed.toString()}`].join("\n")
}
const WIRE_INFO: Record<number, { name: string; usedBy: string }> = {
  0: { name: "varint", usedBy: "int32, int64, uint32, uint64, sint32, sint64, bool, enum" },
  1: { name: "fixed64", usedBy: "fixed64, sfixed64, double" },
  2: { name: "length-delimited", usedBy: "string, bytes, embedded messages, packed repeated fields" },
  3: { name: "start group", usedBy: "deprecated group start (proto2)" },
  4: { name: "end group", usedBy: "deprecated group end (proto2)" },
  5: { name: "fixed32", usedBy: "fixed32, sfixed32, float" },
}

function checkFieldNumber(fieldNumber: number): void {
  if (!Number.isInteger(fieldNumber) || fieldNumber < 1 || fieldNumber > 536870911) {
    throw new SourceError("field_number must be an integer from 1 to 536870911")
  }
}

function splitValues(values: string, label: string): string[] {
  const items = values.split(/[\s,]+/).filter((s) => s.length > 0)
  if (items.length === 0) throw new SourceError(`${label} must contain at least one value`)
  return items
}

function fixedUnsigned(text: string, width: number, label: string): bigint {
  const bits = BigInt(width * 8)
  if (text.startsWith("-")) {
    const n = parseSigned(text, label)
    if (n < -(1n << (bits - 1n))) throw new SourceError(`${label} is out of range for ${width * 8}-bit fixed`)
    return n + (1n << bits)
  }
  return parseUint(text, 0n, (1n << bits) - 1n, label)
}

function parseJsonFields(json: string): unknown {
  try {
    return JSON.parse(json)
  } catch (e) {
    throw new SourceError(`fields is not valid JSON: ${e instanceof Error ? e.message : String(e)}`)
  }
}

function decodeBase64Bytes(text: string, label: string): number[] {
  const cleaned = text.replace(/\s+/g, "")
  if (!cleaned) throw new SourceError(`${label} must not be empty`)
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned) || cleaned.length % 4 !== 0) throw new SourceError(`${label} is not valid base64`)
  return Array.from(Buffer.from(cleaned, "base64"))
}

function parseFloatText(text: string, label: string): number {
  const t = text.trim()
  if (t === "NaN") return NaN
  if (t === "Infinity" || t === "+Infinity" || t === "inf") return Infinity
  if (t === "-Infinity" || t === "-inf") return -Infinity
  if (!/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(t)) throw new SourceError(`${label} must be a number, NaN, Infinity or -Infinity`)
  return Number(t)
}

export function wireTypeInfo(wireType?: number): string {
  if (wireType !== undefined) {
    if (!Number.isInteger(wireType) || wireType < 0 || wireType > 5) throw new SourceError("wire_type must be an integer from 0 to 5")
    const info = WIRE_INFO[wireType]
    return ["Protobuf — wire type", `Wire type: ${wireType}`, `Name: ${info.name}`, `Used by: ${info.usedBy}`].join("\n")
  }
  const lines = ["Protobuf — wire types"]
  for (let i = 0; i <= 5; i++) lines.push(`${i}: ${WIRE_INFO[i].name} — ${WIRE_INFO[i].usedBy}`)
  return lines.join("\n")
}

export function encodePacked(fieldNumber: number, wireType: string, values: string): string {
  checkFieldNumber(fieldNumber)
  const items = splitValues(values, "values")
  const payload: number[] = []
  let wt: number
  if (wireType === "varint") {
    wt = 0
    for (const item of items) payload.push(...encodeVarintBig(parseUint(item, 0n, U64_MAX, "value")))
  } else if (wireType === "fixed64") {
    wt = 1
    for (const item of items) {
      const u = fixedUnsigned(item, 8, "value")
      for (let i = 0; i < 8; i++) payload.push(Number((u >> BigInt(i * 8)) & 0xffn))
    }
  } else if (wireType === "fixed32") {
    wt = 5
    for (const item of items) {
      const u = fixedUnsigned(item, 4, "value")
      for (let i = 0; i < 4; i++) payload.push(Number((u >> BigInt(i * 8)) & 0xffn))
    }
  } else {
    throw new SourceError('wire_type must be "varint", "fixed64" or "fixed32"')
  }
  const key = encodeVarintBig(BigInt(fieldNumber) * 8n + 2n)
  const bytes = [...key, ...encodeVarintBig(BigInt(payload.length)), ...payload]
  return [
    "Protobuf wire — packed field",
    `Field: ${fieldNumber}`,
    `Wire type: ${wireType}`,
    `Values: ${items.length}`,
    `Hex: ${toHex(bytes)}`,
  ].join("\n")
}

export function decodePacked(wireType: string, data: string): string {
  const b = parseHex(data, "data")
  const lines = ["Protobuf wire — packed values", `Wire type: ${wireType}`]
  const vals: string[] = []
  if (wireType === "varint") {
    let pos = 0
    while (pos < b.length) {
      const r = readVarint(b, pos)
      vals.push(r.value.toString())
      pos = r.next
    }
  } else if (wireType === "fixed64" || wireType === "fixed32") {
    const width = wireType === "fixed64" ? 8 : 4
    if (b.length % width !== 0) throw new SourceError(`${wireType} payload must be a multiple of ${width} bytes`)
    for (let i = 0; i < b.length; i += width) {
      let v = 0n
      for (let j = width - 1; j >= 0; j--) v = (v << 8n) | BigInt(b[i + j])
      vals.push(v.toString())
    }
  } else {
    throw new SourceError('wire_type must be "varint", "fixed64" or "fixed32"')
  }
  lines.push(`Values: ${vals.length}`)
  vals.forEach((v, i) => lines.push(`[${i + 1}] ${v}`))
  return lines.join("\n")
}

export function encodeMessage(fieldsJson: string): string {
  const parsed = parseJsonFields(fieldsJson)
  if (!Array.isArray(parsed)) throw new SourceError("fields must be a JSON array of {field, wire, value} objects")
  if (parsed.length === 0) throw new SourceError("fields must contain at least one field")
  const out: number[] = []
  parsed.forEach((raw, idx) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new SourceError(`fields[${idx}] must be an object`)
    const item = raw as Record<string, unknown>
    const fieldNumber = item.field
    if (typeof fieldNumber !== "number" || !Number.isInteger(fieldNumber)) throw new SourceError(`fields[${idx}].field must be an integer`)
    checkFieldNumber(fieldNumber)
    const wire = item.wire
    if (typeof wire !== "number" || !Number.isInteger(wire)) throw new SourceError(`fields[${idx}].wire must be an integer`)
    const value = item.value
    if (item.encoding !== undefined && item.encoding !== "hex" && item.encoding !== "utf8") throw new SourceError(`fields[${idx}].encoding must be "utf8" or "hex"`)
    const encoding = item.encoding === "hex" ? "hex" : "utf8"
    out.push(...encodeVarintBig(BigInt(fieldNumber) * 8n + BigInt(wire)))
    if (wire === 0) {
      if (typeof value !== "string" && typeof value !== "number") throw new SourceError(`fields[${idx}].value must be a decimal string or number for varint`)
      out.push(...encodeVarintBig(parseUint(String(value), 0n, U64_MAX, `fields[${idx}].value`)))
    } else if (wire === 1 || wire === 5) {
      const width = wire === 1 ? 8 : 4
      if (typeof value !== "string") throw new SourceError(`fields[${idx}].value must be a decimal or 0x hex string for fixed${width * 8}`)
      const t = value.trim()
      if (t.toLowerCase().startsWith("0x")) {
        const rawBytes = parseHex(t, `fields[${idx}].value`)
        if (rawBytes.length !== width) throw new SourceError(`fields[${idx}].value hex must be exactly ${width} bytes`)
        out.push(...rawBytes)
      } else {
        const u = fixedUnsigned(t, width, `fields[${idx}].value`)
        for (let i = 0; i < width; i++) out.push(Number((u >> BigInt(i * 8)) & 0xffn))
      }
    } else if (wire === 2) {
      if (typeof value !== "string") throw new SourceError(`fields[${idx}].value must be a string for length-delimited`)
      const payload = encoding === "hex" ? parseHex(value, `fields[${idx}].value`) : Array.from(Buffer.from(value, "utf8"))
      out.push(...encodeVarintBig(BigInt(payload.length)), ...payload)
    } else {
      throw new SourceError(`fields[${idx}].wire must be 0, 1, 2 or 5`)
    }
  })
  return ["Protobuf wire — encoded message", `Fields: ${parsed.length}`, `Bytes: ${out.length}`, `Hex: ${toHex(out)}`].join("\n")
}

export function encodeDelimited(hex: string): string {
  const b = parseHex(hex, "hex")
  const out = [...encodeVarintBig(BigInt(b.length)), ...b]
  return ["Protobuf — length-delimited message", `Message bytes: ${b.length}`, `Hex: ${toHex(out)}`].join("\n")
}

export function decodeDelimited(hex: string): string {
  const b = parseHex(hex, "hex")
  const lines = ["Protobuf — length-delimited messages"]
  let pos = 0
  let count = 0
  while (pos < b.length) {
    const len = readVarint(b, pos)
    pos = len.next
    if (len.value > BigInt(b.length - pos)) throw new SourceError(`record ${count + 1} is truncated: needs ${len.value} bytes, ${b.length - pos} remain`)
    const payload = b.slice(pos, pos + Number(len.value))
    pos += payload.length
    count++
    lines.push(`Record ${count}: ${payload.length} byte(s) — ${payload.length ? toHex(payload) : "(empty)"}`)
  }
  if (count === 0) throw new SourceError("hex must contain at least one length-delimited record")
  lines.splice(1, 0, `Records: ${count}`)
  return lines.join("\n")
}

export function frameGrpc(messageHex: string, compressed = false): string {
  const b = parseHex(messageHex, "message_hex")
  if (b.length > 0xffffffff) throw new SourceError("message is too large for a gRPC frame")
  const frame = [
    compressed ? 1 : 0,
    (b.length >>> 24) & 0xff,
    (b.length >>> 16) & 0xff,
    (b.length >>> 8) & 0xff,
    b.length & 0xff,
    ...b,
  ]
  return [
    "gRPC — frame",
    `Compressed: ${compressed ? "yes (1)" : "no (0)"}`,
    `Message bytes: ${b.length}`,
    `Hex: ${toHex(frame)}`,
  ].join("\n")
}

export function parseGrpcFrames(data: string): string {
  const b = parseHex(data, "data")
  if (b.length < 5) throw new SourceError("gRPC frame data needs at least a 5-byte header")
  const lines = ["gRPC — frames"]
  let pos = 0
  let count = 0
  while (pos < b.length) {
    if (pos + 5 > b.length) throw new SourceError("gRPC frame header is truncated")
    const flag = b[pos]
    if (flag > 1) throw new SourceError(`gRPC frame ${count + 1} has invalid compression flag ${flag}`)
    const len = ((b[pos + 1] << 24) | (b[pos + 2] << 16) | (b[pos + 3] << 8) | b[pos + 4]) >>> 0
    pos += 5
    if (len > b.length - pos) throw new SourceError(`gRPC frame ${count + 1} payload is truncated: needs ${len} bytes, ${b.length - pos} remain`)
    const payload = b.slice(pos, pos + len)
    pos += len
    count++
    lines.push(`Frame ${count}: flag=${flag} (${flag === 1 ? "compressed" : "uncompressed"}), length=${len}, hex=${payload.length ? toHex(payload) : "(empty)"}`)
  }
  lines.splice(1, 0, `Frames: ${count}`)
  return lines.join("\n")
}

export function hexToBase64(hex: string): string {
  const b = parseHex(hex, "hex")
  return ["Base64 — from hex", `Bytes: ${b.length}`, `Base64: ${Buffer.from(b).toString("base64")}`].join("\n")
}

export function base64ToHex(base64: string): string {
  const b = decodeBase64Bytes(base64, "base64")
  return ["Hex — from base64", `Bytes: ${b.length}`, `Hex: ${toHex(b)}`].join("\n")
}

export function encodeIeee754(value: string, precision = "double"): string {
  if (precision !== "single" && precision !== "double") throw new SourceError('precision must be "single" or "double"')
  const n = parseFloatText(value, "value")
  const dv = new DataView(new ArrayBuffer(precision === "single" ? 4 : 8))
  if (precision === "single") dv.setFloat32(0, n, true)
  else dv.setFloat64(0, n, true)
  const bytes = Array.from(new Uint8Array(dv.buffer))
  return [
    "IEEE 754 — encoded",
    `Value: ${value}`,
    `Precision: ${precision} (${bytes.length * 8}-bit)`,
    `Hex (little-endian): ${toHex(bytes)}`,
  ].join("\n")
}

export function decodeIeee754(hex: string, precision = "double"): string {
  if (precision !== "single" && precision !== "double") throw new SourceError('precision must be "single" or "double"')
  const b = parseHex(hex, "hex")
  const width = precision === "single" ? 4 : 8
  if (b.length !== width) throw new SourceError(`${precision} value must be exactly ${width} bytes`)
  const dv = new DataView(new Uint8Array(b).buffer)
  const n = precision === "single" ? dv.getFloat32(0, true) : dv.getFloat64(0, true)
  const text = Number.isNaN(n) ? "NaN" : Object.is(n, -0) ? "-0" : String(n)
  return ["IEEE 754 — decoded", `Precision: ${precision} (${width * 8}-bit)`, `Value: ${text}`].join("\n")
}

export function decodeVarintList(hex: string): string {
  const b = parseHex(hex, "hex")
  const lines = ["Protobuf — varint list"]
  let pos = 0
  let count = 0
  while (pos < b.length) {
    const start = pos
    const r = readVarint(b, pos)
    pos = r.next
    count++
    lines.push(`[${count}] ${r.value.toString()} at byte ${start} (${pos - start} bytes)`)
  }
  lines.splice(1, 0, `Items: ${count}`)
  return lines.join("\n")
}

export function encodeGroup(fieldNumber: number, innerHex = ""): string {
  checkFieldNumber(fieldNumber)
  const inner = innerHex.trim() ? parseHex(innerHex, "inner_hex") : []
  const startKey = encodeVarintBig(BigInt(fieldNumber) * 8n + 3n)
  const endKey = encodeVarintBig(BigInt(fieldNumber) * 8n + 4n)
  const out = [...startKey, ...inner, ...endKey]
  return ["Protobuf wire — group", `Field: ${fieldNumber}`, `Inner bytes: ${inner.length}`, `Hex: ${toHex(out)}`].join("\n")
}

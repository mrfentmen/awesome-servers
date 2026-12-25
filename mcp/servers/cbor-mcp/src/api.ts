/**
 * cbor-mcp — offline toolkit (CBOR and MessagePack formats). No network, no API key, no environment variables.
 *
 * Everything runs locally in the Node.js process.
 */
export class SourceError extends Error {}


const HEX_RE = /^[0-9a-fA-F]*$/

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

class BytesVal {
  constructor(readonly bytes: number[]) {}
}
class TagVal {
  constructor(readonly tag: number | bigint, readonly value: unknown) {}
}
class ExtVal {
  constructor(readonly type: number, readonly bytes: number[]) {}
}

function plain(v: unknown): unknown {
  if (v instanceof BytesVal) return { $bytes: toHex(v.bytes).replace(/ /g, "").toLowerCase() }
  if (v instanceof TagVal) return { $tag: typeof v.tag === "bigint" ? String(v.tag) : v.tag, value: plain(v.value) }
  if (v instanceof ExtVal) return { $ext: { type: v.type, hex: toHex(v.bytes).replace(/ /g, "").toLowerCase() } }
  if (typeof v === "bigint") return v <= BigInt(Number.MAX_SAFE_INTEGER) && v >= -BigInt(Number.MAX_SAFE_INTEGER) ? Number(v) : String(v)
  if (Array.isArray(v)) return v.map(plain)
  if (v && typeof v === "object") {
    const out: Record<string, unknown> = {}
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) out[k] = plain(val)
    return out
  }
  return v
}

function kindOf(v: unknown): string {
  if (v === null) return "null"
  if (v instanceof BytesVal) return "bytes"
  if (v instanceof TagVal) return "tag"
  if (v instanceof ExtVal) return "ext"
  if (Array.isArray(v)) return "array"
  if (typeof v === "object") return "map"
  if (typeof v === "number") return Number.isInteger(v) ? "integer" : "float"
  if (typeof v === "bigint") return "integer"
  return typeof v
}

function decodeValue(v: unknown): string {
  return ["JSON:", JSON.stringify(plain(v), null, 2)].join("\n")
}

// ---------- CBOR ----------
function cborHead(major: number, n: number | bigint, out: number[]): void {
  const m = major << 5
  if (typeof n === "bigint" || n > 0xffffffff) {
    const big = typeof n === "bigint" ? n : BigInt(n)
    if (big < 0n || big > 0xffffffffffffffffn) throw new SourceError("CBOR integer argument is out of range")
    out.push(m | 27)
    for (let i = 7; i >= 0; i--) out.push(Number((big >> BigInt(i * 8)) & 0xffn))
  } else if (n < 24) out.push(m | n)
  else if (n < 0x100) out.push(m | 24, n)
  else if (n < 0x10000) out.push(m | 25, (n >> 8) & 0xff, n & 0xff)
  else out.push(m | 26, (n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff)
}

function encodeCborInto(v: unknown, out: number[]): void {
  if (v === null) {
    out.push(0xf6)
  } else if (typeof v === "boolean") {
    out.push(v ? 0xf5 : 0xf4)
  } else if (typeof v === "number") {
    if (!Number.isFinite(v)) throw new SourceError("CBOR cannot encode NaN or Infinity from JSON")
    if (Number.isInteger(v)) {
      if (v >= 0) cborHead(0, v, out)
      else cborHead(1, -1 - v, out)
    } else {
      const dv = new DataView(new ArrayBuffer(8))
      dv.setFloat64(0, v, false)
      out.push(0xfb, ...Array.from(new Uint8Array(dv.buffer)))
    }
  } else if (typeof v === "bigint") {
    if (v >= 0n) cborHead(0, v, out)
    else cborHead(1, -1n - v, out)
  } else if (typeof v === "string") {
    const b = Array.from(Buffer.from(v, "utf8"))
    cborHead(3, b.length, out)
    out.push(...b)
  } else if (v instanceof BytesVal) {
    cborHead(2, v.bytes.length, out)
    out.push(...v.bytes)
  } else if (v instanceof TagVal) {
    cborHead(6, v.tag, out)
    encodeCborInto(v.value, out)
  } else if (v instanceof ExtVal) {
    throw new SourceError("MessagePack extensions cannot be converted to CBOR")
  } else if (Array.isArray(v)) {
    cborHead(4, v.length, out)
    for (const item of v) encodeCborInto(item, out)
  } else if (v && typeof v === "object") {
    const entries = Object.entries(v as Record<string, unknown>)
    cborHead(5, entries.length, out)
    for (const [k, val] of entries) {
      encodeCborInto(k, out)
      encodeCborInto(val, out)
    }
  } else {
    throw new SourceError(`cannot encode value of type ${typeof v}`)
  }
}

function readUInt(b: number[], pos: { i: number }, n: number): bigint {
  if (pos.i + n > b.length) throw new SourceError("CBOR data is truncated")
  let v = 0n
  for (let k = 0; k < n; k++) v = (v << 8n) | BigInt(b[pos.i++])
  return v
}

function cborArg(ai: number, b: number[], pos: { i: number }): number | bigint | undefined {
  if (ai < 24) return ai
  if (ai === 24) return Number(readUInt(b, pos, 1))
  if (ai === 25) return Number(readUInt(b, pos, 2))
  if (ai === 26) return Number(readUInt(b, pos, 4))
  if (ai === 27) return readUInt(b, pos, 8)
  if (ai === 31) return undefined
  throw new SourceError(`CBOR additional info ${ai} is not valid`)
}

function halfToNumber(h: number): number {
  const sign = h & 0x8000 ? -1 : 1
  const exp = (h >> 10) & 0x1f
  const mant = h & 0x3ff
  if (exp === 0) return sign * (mant / 1024) * 2 ** -14
  if (exp === 31) return mant === 0 ? sign * Infinity : NaN
  return sign * (1 + mant / 1024) * 2 ** (exp - 15)
}

function keyLabel(k: unknown): string {
  if (typeof k === "string") return k
  if (typeof k === "number" || typeof k === "bigint") return String(k)
  if (typeof k === "boolean") return k ? "true" : "false"
  if (k === null) return "null"
  if (k instanceof BytesVal) return toHex(k.bytes).replace(/ /g, "").toLowerCase()
  return JSON.stringify(plain(k))
}

function decodeCborAt(b: number[], pos: { i: number }): unknown {
  if (pos.i >= b.length) throw new SourceError("CBOR data is truncated")
  const ib = b[pos.i++]
  const major = ib >> 5
  const ai = ib & 0x1f
  const arg = cborArg(ai, b, pos)
  if (major === 0) {
    if (arg === undefined) throw new SourceError("CBOR major type 0 cannot be indefinite length")
    return typeof arg === "bigint" && arg > BigInt(Number.MAX_SAFE_INTEGER) ? arg : Number(arg)
  }
  if (major === 1) {
    if (arg === undefined) throw new SourceError("CBOR major type 1 cannot be indefinite length")
    const v = typeof arg === "bigint" ? -1n - arg : -1 - arg
    return typeof v === "bigint" && v < -BigInt(Number.MAX_SAFE_INTEGER) ? v : Number(v)
  }
  if (major === 2 || major === 3) {
    const chunks: number[] = []
    if (arg === undefined) {
      while (true) {
        if (pos.i >= b.length) throw new SourceError("CBOR indefinite-length string is not terminated")
        if (b[pos.i] === 0xff) {
          pos.i++
          break
        }
        const chunk = decodeCborAt(b, pos)
        if (major === 2 ? !(chunk instanceof BytesVal) : typeof chunk !== "string") throw new SourceError("CBOR indefinite-length string has a wrong chunk type")
        if (chunk instanceof BytesVal) chunks.push(...chunk.bytes)
        else if (typeof chunk === "string") chunks.push(...Buffer.from(chunk, "utf8"))
        else throw new SourceError("CBOR indefinite-length string has a wrong chunk type")
      }
    } else {
      const len = Number(arg)
      if (len > b.length - pos.i) throw new SourceError("CBOR string length is larger than the data")
      chunks.push(...b.slice(pos.i, pos.i + len))
      pos.i += len
    }
    return major === 2 ? new BytesVal(chunks) : Buffer.from(chunks).toString("utf8")
  }
  if (major === 4) {
    const out: unknown[] = []
    if (arg === undefined) {
      while (true) {
        if (pos.i >= b.length) throw new SourceError("CBOR indefinite-length array is not terminated")
        if (b[pos.i] === 0xff) {
          pos.i++
          break
        }
        out.push(decodeCborAt(b, pos))
      }
    } else {
      const len = Number(arg)
      for (let k = 0; k < len; k++) out.push(decodeCborAt(b, pos))
    }
    return out
  }
  if (major === 5) {
    const out: Record<string, unknown> = {}
    if (arg === undefined) {
      while (true) {
        if (pos.i >= b.length) throw new SourceError("CBOR indefinite-length map is not terminated")
        if (b[pos.i] === 0xff) {
          pos.i++
          break
        }
        const k = decodeCborAt(b, pos)
        out[keyLabel(k)] = decodeCborAt(b, pos)
      }
    } else {
      const len = Number(arg)
      for (let k = 0; k < len; k++) {
        const key = decodeCborAt(b, pos)
        out[keyLabel(key)] = decodeCborAt(b, pos)
      }
    }
    return out
  }
  if (major === 6) {
    if (arg === undefined) throw new SourceError("CBOR tag cannot be indefinite length")
    return new TagVal(arg, decodeCborAt(b, pos))
  }
  if (arg !== undefined) {
    if (ai === 20) return false
    if (ai === 21) return true
    if (ai === 22) return null
    if (ai === 23) return undefined
    if (ai < 24) return `simple(${ai})`
  }
  if (ai === 24) return `simple(${Number(arg)})`
  if (ai === 25) return halfToNumber(Number(arg))
  if (ai === 26) {
    const dv = new DataView(new ArrayBuffer(4))
    dv.setUint32(0, Number(arg), false)
    return dv.getFloat32(0, false)
  }
  if (ai === 27) {
    const dv = new DataView(new ArrayBuffer(8))
    dv.setBigUint64(0, arg as bigint, false)
    return dv.getFloat64(0, false)
  }
  if (ai === 31) throw new SourceError("unexpected break code in CBOR data")
  throw new SourceError(`unsupported CBOR simple value ${ai}`)
}

// ---------- MessagePack ----------
function mpRead(b: number[], pos: { i: number }, n: number): number[] {
  if (pos.i + n > b.length) throw new SourceError("MessagePack data is truncated")
  const out = b.slice(pos.i, pos.i + n)
  pos.i += n
  return out
}

function mpNum(bytes: number[], signed: boolean): number | bigint {
  let v = 0n
  for (const x of bytes) v = (v << 8n) | BigInt(x)
  if (signed) {
    const bits = BigInt(bytes.length * 8)
    if (v & (1n << (bits - 1n))) v -= 1n << bits
  }
  if (v <= BigInt(Number.MAX_SAFE_INTEGER) && v >= -BigInt(Number.MAX_SAFE_INTEGER)) return Number(v)
  return v
}

function decodeMsgpackAt(b: number[], pos: { i: number }): unknown {
  if (pos.i >= b.length) throw new SourceError("MessagePack data is truncated")
  const ib = b[pos.i++]
  if (ib <= 0x7f) return ib
  if (ib >= 0xe0) return ib - 256
  if (ib >= 0x80 && ib <= 0x8f) return mpMap(b, pos, ib & 0x0f)
  if (ib >= 0x90 && ib <= 0x9f) return mpArray(b, pos, ib & 0x0f)
  if (ib >= 0xa0 && ib <= 0xbf) return Buffer.from(mpRead(b, pos, ib & 0x1f)).toString("utf8")
  if (ib === 0xc0) return null
  if (ib === 0xc2) return false
  if (ib === 0xc3) return true
  if (ib === 0xc4) return new BytesVal(mpRead(b, pos, mpNum(mpRead(b, pos, 1), false) as number))
  if (ib === 0xc5) return new BytesVal(mpRead(b, pos, mpNum(mpRead(b, pos, 2), false) as number))
  if (ib === 0xc6) return new BytesVal(mpRead(b, pos, mpNum(mpRead(b, pos, 4), false) as number))
  if (ib === 0xc7 || ib === 0xc8 || ib === 0xc9) {
    const n = ib === 0xc7 ? 1 : ib === 0xc8 ? 2 : 4
    const len = mpNum(mpRead(b, pos, n), false) as number
    const type = mpNum(mpRead(b, pos, 1), true) as number
    return new ExtVal(type, mpRead(b, pos, len))
  }
  if (ib === 0xca) {
    const dv = new DataView(new Uint8Array(mpRead(b, pos, 4)).buffer)
    return dv.getFloat32(0, false)
  }
  if (ib === 0xcb) {
    const dv = new DataView(new Uint8Array(mpRead(b, pos, 8)).buffer)
    return dv.getFloat64(0, false)
  }
  if (ib === 0xcc) return mpNum(mpRead(b, pos, 1), false)
  if (ib === 0xcd) return mpNum(mpRead(b, pos, 2), false)
  if (ib === 0xce) return mpNum(mpRead(b, pos, 4), false)
  if (ib === 0xcf) return mpNum(mpRead(b, pos, 8), false)
  if (ib === 0xd0) return mpNum(mpRead(b, pos, 1), true)
  if (ib === 0xd1) return mpNum(mpRead(b, pos, 2), true)
  if (ib === 0xd2) return mpNum(mpRead(b, pos, 4), true)
  if (ib === 0xd3) return mpNum(mpRead(b, pos, 8), true)
  if (ib === 0xd4 || ib === 0xd5 || ib === 0xd6 || ib === 0xd7 || ib === 0xd8) {
    const len = [1, 2, 4, 8, 16][ib - 0xd4]
    const type = mpNum(mpRead(b, pos, 1), true) as number
    return new ExtVal(type, mpRead(b, pos, len))
  }
  if (ib === 0xd9) return Buffer.from(mpRead(b, pos, mpNum(mpRead(b, pos, 1), false) as number)).toString("utf8")
  if (ib === 0xda) return Buffer.from(mpRead(b, pos, mpNum(mpRead(b, pos, 2), false) as number)).toString("utf8")
  if (ib === 0xdb) return Buffer.from(mpRead(b, pos, mpNum(mpRead(b, pos, 4), false) as number)).toString("utf8")
  if (ib === 0xdc) return mpArray(b, pos, mpNum(mpRead(b, pos, 2), false) as number)
  if (ib === 0xdd) return mpArray(b, pos, mpNum(mpRead(b, pos, 4), false) as number)
  if (ib === 0xde) return mpMap(b, pos, mpNum(mpRead(b, pos, 2), false) as number)
  if (ib === 0xdf) return mpMap(b, pos, mpNum(mpRead(b, pos, 4), false) as number)
  throw new SourceError(`invalid MessagePack byte 0x${ib.toString(16).toUpperCase()}`)
}

function mpArray(b: number[], pos: { i: number }, len: number): unknown[] {
  if (len > b.length - pos.i) throw new SourceError("MessagePack data is truncated")
  const out: unknown[] = []
  for (let k = 0; k < len; k++) out.push(decodeMsgpackAt(b, pos))
  return out
}

function mpMap(b: number[], pos: { i: number }, len: number): Record<string, unknown> {
  if (len > b.length - pos.i) throw new SourceError("MessagePack data is truncated")
  const out: Record<string, unknown> = {}
  for (let k = 0; k < len; k++) {
    const key = decodeMsgpackAt(b, pos)
    out[keyLabel(key)] = decodeMsgpackAt(b, pos)
  }
  return out
}

function mpInt(v: number, out: number[]): void {
  if (!Number.isInteger(v)) throw new SourceError("MessagePack encoder only packs integer numbers here; use a float for decimals")
  if (v >= 0) {
    if (v <= 0x7f) out.push(v)
    else if (v <= 0xff) out.push(0xcc, v)
    else if (v <= 0xffff) out.push(0xcd, (v >> 8) & 0xff, v & 0xff)
    else if (v <= 0xffffffff) out.push(0xce, (v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff)
    else throw new SourceError("integer is too large for MessagePack encoding without a bigint")
  } else {
    if (v >= -32) out.push(256 + v)
    else if (v >= -128) out.push(0xd0, v & 0xff)
    else if (v >= -32768) out.push(0xd1, (v >> 8) & 0xff, v & 0xff)
    else if (v >= -2147483648) out.push(0xd2, (v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff)
    else throw new SourceError("integer is too small for MessagePack encoding without a bigint")
  }
}

function encodeMsgpackInto(v: unknown, out: number[]): void {
  if (v === null || v === undefined) {
    out.push(0xc0)
  } else if (typeof v === "boolean") {
    out.push(v ? 0xc3 : 0xc2)
  } else if (typeof v === "number") {
    if (Number.isInteger(v)) mpInt(v, out)
    else {
      const dv = new DataView(new ArrayBuffer(8))
      dv.setFloat64(0, v, false)
      out.push(0xcb, ...Array.from(new Uint8Array(dv.buffer)))
    }
  } else if (typeof v === "string") {
    const b = Array.from(Buffer.from(v, "utf8"))
    const len = b.length
    if (len <= 31) out.push(0xa0 | len)
    else if (len <= 0xff) out.push(0xd9, len)
    else if (len <= 0xffff) out.push(0xda, (len >> 8) & 0xff, len & 0xff)
    else out.push(0xdb, (len >>> 24) & 0xff, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff)
    out.push(...b)
  } else if (v instanceof BytesVal) {
    const len = v.bytes.length
    if (len <= 0xff) out.push(0xc4, len)
    else if (len <= 0xffff) out.push(0xc5, (len >> 8) & 0xff, len & 0xff)
    else out.push(0xc6, (len >>> 24) & 0xff, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff)
    out.push(...v.bytes)
  } else if (v instanceof TagVal) {
    throw new SourceError("CBOR tags cannot be converted to MessagePack; wrap them in a map first")
  } else if (v instanceof ExtVal) {
    throw new SourceError("MessagePack extensions cannot be converted to CBOR")
  } else if (Array.isArray(v)) {
    const len = v.length
    if (len <= 15) out.push(0x90 | len)
    else if (len <= 0xffff) out.push(0xdc, (len >> 8) & 0xff, len & 0xff)
    else out.push(0xdd, (len >>> 24) & 0xff, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff)
    for (const item of v) encodeMsgpackInto(item, out)
  } else if (typeof v === "object") {
    const entries = Object.entries(v as Record<string, unknown>)
    const len = entries.length
    if (len <= 15) out.push(0x80 | len)
    else if (len <= 0xffff) out.push(0xde, (len >> 8) & 0xff, len & 0xff)
    else out.push(0xdf, (len >>> 24) & 0xff, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff)
    for (const [k, val] of entries) {
      encodeMsgpackInto(k, out)
      encodeMsgpackInto(val, out)
    }
  } else {
    throw new SourceError(`cannot encode value of type ${typeof v}`)
  }
}

function parseJsonValue(json: string): unknown {
  try {
    return JSON.parse(json)
  } catch (e) {
    throw new SourceError(`value is not valid JSON: ${e instanceof Error ? e.message : String(e)}`)
  }
}

export function decodeCbor(input: string): string {
  const b = parseHex(input, "cbor")
  const pos = { i: 0 }
  const value = decodeCborAt(b, pos)
  if (pos.i < b.length) throw new SourceError(`${b.length - pos.i} trailing byte(s) after the CBOR value`)
  return ["CBOR — decoded", `Kind: ${kindOf(value)}`, decodeValue(value)].join("\n")
}

export function encodeCbor(json: string): string {
  const value = parseJsonValue(json)
  const out: number[] = []
  encodeCborInto(value, out)
  return ["CBOR — encoded", `Bytes: ${out.length}`, `Hex: ${toHex(out)}`].join("\n")
}

export function decodeMsgpack(input: string): string {
  const b = parseHex(input, "msgpack")
  const pos = { i: 0 }
  const value = decodeMsgpackAt(b, pos)
  if (pos.i < b.length) throw new SourceError(`${b.length - pos.i} trailing byte(s) after the MessagePack value`)
  return ["MessagePack — decoded", `Kind: ${kindOf(value)}`, decodeValue(value)].join("\n")
}

export function encodeMsgpack(json: string): string {
  const value = parseJsonValue(json)
  const out: number[] = []
  encodeMsgpackInto(value, out)
  return ["MessagePack — encoded", `Bytes: ${out.length}`, `Hex: ${toHex(out)}`].join("\n")
}

export function convertData(input: string, from: string, to: string): string {
  if (from !== "cbor" && from !== "msgpack") throw new SourceError('from must be "cbor" or "msgpack"')
  if (to !== "cbor" && to !== "msgpack") throw new SourceError('to must be "cbor" or "msgpack"')
  const b = parseHex(input, "input")
  const pos = { i: 0 }
  const value = from === "cbor" ? decodeCborAt(b, pos) : decodeMsgpackAt(b, pos)
  if (pos.i < b.length) throw new SourceError(`${b.length - pos.i} trailing byte(s) after the input value`)
  const out: number[] = []
  if (to === "cbor") encodeCborInto(value, out)
  else encodeMsgpackInto(value, out)
  return [
    `Data conversion — ${from} to ${to}`,
    `Input bytes: ${b.length}`,
    `Output bytes: ${out.length}`,
    `Hex: ${toHex(out)}`,
    decodeValue(value),
  ].join("\n")
}
const CBOR_TAGS: Record<number, string> = {
  0: "Standard date/time string (RFC 3339)",
  1: "Epoch-based date/time (numeric seconds)",
  2: "Unsigned bignum (byte string)",
  3: "Negative bignum (byte string)",
  4: "Decimal fraction (array [exponent, mantissa])",
  5: "Bigfloat (array [exponent, mantissa])",
  21: "Expected conversion to base64url encoding",
  22: "Expected conversion to base64 encoding",
  23: "Expected conversion to base16 (hex) encoding",
  24: "Encoded CBOR data item",
  32: "URI (text string)",
  33: "base64url text string",
  34: "base64 text string",
  35: "Regular expression (PCRE/ECMA)",
  36: "MIME message",
  55799: "Self-described CBOR",
}

function hexCompact(bytes: number[]): string {
  return bytes.map((b) => b.toString(16).padStart(2, "0")).join("")
}

function diagValue(v: unknown): string {
  if (v === null) return "null"
  if (typeof v === "boolean") return v ? "true" : "false"
  if (typeof v === "number") {
    if (Number.isInteger(v)) return String(v)
    return Object.is(v, -0) ? "-0.0" : String(v)
  }
  if (typeof v === "bigint") return String(v)
  if (typeof v === "string") return JSON.stringify(v)
  if (v instanceof BytesVal) return `h'${hexCompact(v.bytes)}'`
  if (v instanceof TagVal) return `${v.tag}(${diagValue(v.value)})`
  if (v instanceof ExtVal) return `ext(${v.type}, h'${hexCompact(v.bytes)}')`
  if (Array.isArray(v)) return `[${v.map(diagValue).join(", ")}]`
  if (typeof v === "object") {
    return `{${Object.entries(v as Record<string, unknown>).map(([k, val]) => `${diagValue(k)}: ${diagValue(val)}`).join(", ")}}`
  }
  return String(v)
}

function decodeBase64Bytes(text: string, label: string): number[] {
  const cleaned = text.replace(/\s+/g, "")
  if (!cleaned) throw new SourceError(`${label} must not be empty`)
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned) || cleaned.length % 4 !== 0) throw new SourceError(`${label} is not valid base64`)
  return Array.from(Buffer.from(cleaned, "base64"))
}

function decodeOneCbor(input: string): unknown {
  const b = parseHex(input, "cbor")
  const pos = { i: 0 }
  const value = decodeCborAt(b, pos)
  if (pos.i < b.length) throw new SourceError(`${b.length - pos.i} trailing byte(s) after the CBOR value`)
  return value
}

function decodeOneMsgpack(input: string): unknown {
  const b = parseHex(input, "msgpack")
  const pos = { i: 0 }
  const value = decodeMsgpackAt(b, pos)
  if (pos.i < b.length) throw new SourceError(`${b.length - pos.i} trailing byte(s) after the MessagePack value`)
  return value
}

function timestampIso(seconds: number, nanoseconds: number): string {
  const d = new Date(seconds * 1000 + nanoseconds / 1e6)
  return Number.isNaN(d.getTime()) ? "(out of JavaScript date range)" : d.toISOString()
}

export function decodeCborDiag(input: string): string {
  const value = decodeOneCbor(input)
  return ["CBOR — diagnostic notation", `Kind: ${kindOf(value)}`, `Diag: ${diagValue(value)}`].join("\n")
}

export function decodeCborSequence(input: string): string {
  const b = parseHex(input, "cbor")
  if (b.length === 0) throw new SourceError("cbor must not be empty")
  const pos = { i: 0 }
  const lines = ["CBOR — sequence"]
  let count = 0
  while (pos.i < b.length) {
    const start = pos.i
    const value = decodeCborAt(b, pos)
    count++
    lines.push(`[${count}] ${kindOf(value)} at byte ${start}: ${diagValue(value)}`)
  }
  lines.splice(1, 0, `Items: ${count}`)
  return lines.join("\n")
}

export function decodeMsgpackSequence(input: string): string {
  const b = parseHex(input, "msgpack")
  if (b.length === 0) throw new SourceError("msgpack must not be empty")
  const pos = { i: 0 }
  const lines = ["MessagePack — sequence"]
  let count = 0
  while (pos.i < b.length) {
    const start = pos.i
    const value = decodeMsgpackAt(b, pos)
    count++
    lines.push(`[${count}] ${kindOf(value)} at byte ${start}: ${diagValue(value)}`)
  }
  lines.splice(1, 0, `Items: ${count}`)
  return lines.join("\n")
}

export function cborTagInfo(tag?: number): string {
  if (tag !== undefined) {
    if (!Number.isInteger(tag) || tag < 0 || tag > 4294967295) throw new SourceError("tag must be an integer from 0 to 4294967295")
    const desc = CBOR_TAGS[tag]
    if (!desc) throw new SourceError(`unknown CBOR tag ${tag}`)
    return ["CBOR — tag", `Tag: ${tag}`, `Meaning: ${desc}`].join("\n")
  }
  const lines = ["CBOR — known tags"]
  for (const key of Object.keys(CBOR_TAGS).map(Number).sort((a, b) => a - b)) lines.push(`${key}: ${CBOR_TAGS[key]}`)
  return lines.join("\n")
}

export function encodeCborTag(tag: number, valueJson: string): string {
  if (!Number.isInteger(tag) || tag < 0 || tag > 4294967295) throw new SourceError("tag must be an integer from 0 to 4294967295")
  const value = parseJsonValue(valueJson)
  const out: number[] = []
  cborHead(6, tag, out)
  encodeCborInto(value, out)
  return ["CBOR — tagged value", `Tag: ${tag}`, `Value: ${diagValue(value)}`, `Hex: ${toHex(out)}`].join("\n")
}

export function encodeCborBase64(json: string): string {
  const value = parseJsonValue(json)
  const out: number[] = []
  encodeCborInto(value, out)
  return ["CBOR — base64", `Bytes: ${out.length}`, `Hex: ${toHex(out)}`, `Base64: ${Buffer.from(out).toString("base64")}`].join("\n")
}

export function decodeCborBase64(base64: string): string {
  const b = decodeBase64Bytes(base64, "base64")
  if (b.length === 0) throw new SourceError("base64 decodes to an empty value")
  const pos = { i: 0 }
  const value = decodeCborAt(b, pos)
  if (pos.i < b.length) throw new SourceError(`${b.length - pos.i} trailing byte(s) after the CBOR value`)
  return ["CBOR — decoded from base64", `Bytes: ${b.length}`, `Kind: ${kindOf(value)}`, decodeValue(value)].join("\n")
}

export function encodeMsgpackBase64(json: string): string {
  const value = parseJsonValue(json)
  const out: number[] = []
  encodeMsgpackInto(value, out)
  return ["MessagePack — base64", `Bytes: ${out.length}`, `Hex: ${toHex(out)}`, `Base64: ${Buffer.from(out).toString("base64")}`].join("\n")
}

export function decodeMsgpackBase64(base64: string): string {
  const b = decodeBase64Bytes(base64, "base64")
  if (b.length === 0) throw new SourceError("base64 decodes to an empty value")
  const pos = { i: 0 }
  const value = decodeMsgpackAt(b, pos)
  if (pos.i < b.length) throw new SourceError(`${b.length - pos.i} trailing byte(s) after the MessagePack value`)
  return ["MessagePack — decoded from base64", `Bytes: ${b.length}`, `Kind: ${kindOf(value)}`, decodeValue(value)].join("\n")
}

export function encodeMsgpackTimestamp(seconds: number, nanoseconds = 0): string {
  if (!Number.isSafeInteger(seconds)) throw new SourceError("seconds must be a safe integer")
  if (!Number.isInteger(nanoseconds) || nanoseconds < 0 || nanoseconds > 999999999) throw new SourceError("nanoseconds must be an integer from 0 to 999999999")
  const out: number[] = []
  let format: string
  if (nanoseconds === 0 && seconds >= 0 && seconds <= 4294967295) {
    format = "32-bit (fixext4)"
    out.push(0xd6, 0xff, (seconds >>> 24) & 0xff, (seconds >>> 16) & 0xff, (seconds >>> 8) & 0xff, seconds & 0xff)
  } else if (seconds >= 0 && BigInt(seconds) <= 0x3ffffffffn) {
    format = "64-bit (fixext8)"
    const v = (BigInt(nanoseconds) << 34n) | BigInt(seconds)
    out.push(0xd7, 0xff)
    for (let i = 7; i >= 0; i--) out.push(Number((v >> BigInt(i * 8)) & 0xffn))
  } else {
    format = "96-bit (ext8)"
    out.push(0xc7, 12, 0xff, (nanoseconds >>> 24) & 0xff, (nanoseconds >>> 16) & 0xff, (nanoseconds >>> 8) & 0xff, nanoseconds & 0xff)
    const sec = BigInt(seconds) < 0n ? BigInt(seconds) + (1n << 64n) : BigInt(seconds)
    for (let i = 7; i >= 0; i--) out.push(Number((sec >> BigInt(i * 8)) & 0xffn))
  }
  return ["MessagePack — timestamp", `Seconds: ${seconds}`, `Nanoseconds: ${nanoseconds}`, `Format: ${format}`, `Hex: ${toHex(out)}`].join("\n")
}

export function decodeMsgpackTimestamp(input: string): string {
  const b = parseHex(input, "data")
  let seconds: number
  let nanoseconds: number
  if (b[0] === 0xd6) {
    if (b.length < 6 || b[1] !== 0xff) throw new SourceError("expected a fixext4 timestamp (D6 FF + 4 bytes)")
    seconds = ((b[2] << 24) | (b[3] << 16) | (b[4] << 8) | b[5]) >>> 0
    nanoseconds = 0
  } else if (b[0] === 0xd7) {
    if (b.length < 10 || b[1] !== 0xff) throw new SourceError("expected a fixext8 timestamp (D7 FF + 8 bytes)")
    let v = 0n
    for (let i = 2; i < 10; i++) v = (v << 8n) | BigInt(b[i])
    nanoseconds = Number(v >> 34n)
    seconds = Number(v & 0x3ffffffffn)
  } else if (b[0] === 0xc7) {
    if (b.length < 15 || b[1] !== 12 || b[2] !== 0xff) throw new SourceError("expected an ext8 timestamp (C7 0C FF + 12 bytes)")
    nanoseconds = ((b[3] << 24) | (b[4] << 16) | (b[5] << 8) | b[6]) >>> 0
    let v = 0n
    for (let i = 7; i < 15; i++) v = (v << 8n) | BigInt(b[i])
    if (v >= 1n << 63n) v -= 1n << 64n
    seconds = Number(v)
  } else {
    throw new SourceError("not a MessagePack timestamp (expected fixext4, fixext8 or ext8 type -1)")
  }
  return [
    "MessagePack — timestamp decoded",
    `Seconds: ${seconds}`,
    `Nanoseconds: ${nanoseconds}`,
    `ISO 8601: ${timestampIso(seconds, nanoseconds)}`,
  ].join("\n")
}

const MP_FIXEXT: Record<number, [string, number]> = {
  0xd4: ["fixext1", 1],
  0xd5: ["fixext2", 2],
  0xd6: ["fixext4", 4],
  0xd7: ["fixext8", 8],
  0xd8: ["fixext16", 16],
}

export function encodeMsgpackExt(type: number, payloadHex: string): string {
  if (!Number.isInteger(type) || type < -128 || type > 127) throw new SourceError("type must be an integer from -128 to 127")
  const payload = payloadHex.trim() ? parseHex(payloadHex, "payload_hex") : []
  const len = payload.length
  if (len > 65535) throw new SourceError("payload is too long for an ext value (max 65535 bytes)")
  const out: number[] = []
  let format: string
  if (len === 1) { format = "fixext1"; out.push(0xd4) }
  else if (len === 2) { format = "fixext2"; out.push(0xd5) }
  else if (len === 4) { format = "fixext4"; out.push(0xd6) }
  else if (len === 8) { format = "fixext8"; out.push(0xd7) }
  else if (len === 16) { format = "fixext16"; out.push(0xd8) }
  else if (len <= 0xff) { format = "ext8"; out.push(0xc7, len) }
  else { format = "ext16"; out.push(0xc8, (len >> 8) & 0xff, len & 0xff) }
  out.push(type & 0xff, ...payload)
  return ["MessagePack — ext", `Format: ${format}`, `Type: ${type}${type === -1 ? " (timestamp)" : ""}`, `Payload bytes: ${len}`, `Hex: ${toHex(out)}`].join("\n")
}

export function decodeMsgpackExt(input: string): string {
  const b = parseHex(input, "data")
  if (b.length < 2) throw new SourceError("ext data needs at least 2 bytes")
  const first = b[0]
  let len: number
  let start: number
  let format: string
  const fx = MP_FIXEXT[first]
  if (fx) {
    format = fx[0]
    len = fx[1]
    start = 2
  } else if (first === 0xc7) {
    format = "ext8"
    if (b.length < 3) throw new SourceError("ext8 header is truncated")
    len = b[1]
    start = 3
  } else if (first === 0xc8) {
    format = "ext16"
    if (b.length < 4) throw new SourceError("ext16 header is truncated")
    len = (b[1] << 8) | b[2]
    start = 4
  } else if (first === 0xc9) {
    format = "ext32"
    if (b.length < 6) throw new SourceError("ext32 header is truncated")
    len = ((b[1] << 24) | (b[2] << 16) | (b[3] << 8) | b[4]) >>> 0
    start = 6
  } else {
    throw new SourceError(`not a MessagePack ext value (first byte 0x${first.toString(16).toUpperCase()})`)
  }
  if (b.length < start + len) throw new SourceError(`ext payload is truncated (needs ${len} bytes)`)
  const rawType = b[start - 1]
  const type = rawType >= 128 ? rawType - 256 : rawType
  const payload = b.slice(start, start + len)
  return [
    "MessagePack — ext decoded",
    `Format: ${format}`,
    `Type: ${type}${type === -1 ? " (timestamp)" : ""}`,
    `Payload (${len} bytes): ${len ? toHex(payload) : "(empty)"}`,
    `Trailing bytes: ${b.length - start - len}`,
  ].join("\n")
}

function numberToHalf(n: number): number {
  if (Number.isNaN(n)) return 0x7e00
  const sign = n < 0 || Object.is(n, -0) ? 0x8000 : 0
  if (!Number.isFinite(n)) return sign | 0x7c00
  const abs = Math.abs(n)
  if (abs === 0) return sign
  const dv = new DataView(new ArrayBuffer(4))
  dv.setFloat32(0, abs, false)
  const bits = dv.getUint32(0, false)
  const exp = ((bits >>> 23) & 0xff) - 127
  const mant = bits & 0x7fffff
  if (exp > 15) return sign | 0x7c00
  if (exp >= -14) {
    let h = ((exp + 15) << 10) | (mant >>> 13)
    const rem = mant & 0x1fff
    if (rem > 0x1000 || (rem === 0x1000 && (h & 1))) h++
    return sign | h
  }
  if (exp >= -24) {
    const shift = -14 - exp
    const full = (1 << 23) | mant
    let h = full >>> (shift + 13)
    const rem = full & ((1 << (shift + 13)) - 1)
    const half = 1 << (shift + 12)
    if (rem > half || (rem === half && (h & 1))) h++
    return sign | h
  }
  return sign
}

export function cborFloatHex(valueText: string, precision = "double"): string {
  if (precision !== "half" && precision !== "single" && precision !== "double") throw new SourceError('precision must be "half", "single" or "double"')
  const t = valueText.trim()
  let n: number
  if (t === "NaN") n = NaN
  else if (t === "Infinity" || t === "+Infinity" || t === "inf") n = Infinity
  else if (t === "-Infinity" || t === "-inf") n = -Infinity
  else {
    if (!/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(t)) throw new SourceError("value must be a number, NaN, Infinity or -Infinity")
    n = Number(t)
  }
  let out: number[]
  if (precision === "half") {
    const h = numberToHalf(n)
    out = [0xf9, (h >> 8) & 0xff, h & 0xff]
  } else if (precision === "single") {
    const dv = new DataView(new ArrayBuffer(4))
    dv.setFloat32(0, n, false)
    out = [0xfa, ...Array.from(new Uint8Array(dv.buffer))]
  } else {
    const dv = new DataView(new ArrayBuffer(8))
    dv.setFloat64(0, n, false)
    out = [0xfb, ...Array.from(new Uint8Array(dv.buffer))]
  }
  return ["CBOR — float", `Value: ${valueText}`, `Precision: ${precision}`, `Bytes: ${out.length}`, `Hex: ${toHex(out)}`].join("\n")
}

export function identifyBytes(input: string): string {
  const b = parseHex(input, "data")
  if (b.length === 0) throw new SourceError("data must not be empty")
  const lines = ["Bytes — format check", `Bytes: ${b.length}`, `Hex: ${toHex(b.slice(0, 48))}${b.length > 48 ? " ..." : ""}`]
  const matches: string[] = []
  try {
    const pos = { i: 0 }
    const v = decodeCborAt(b, pos)
    if (pos.i === b.length) {
      matches.push("CBOR")
      lines.push(`CBOR: valid — kind ${kindOf(v)}`)
    } else {
      lines.push(`CBOR: not exact (${b.length - pos.i} trailing bytes)`)
    }
  } catch {
    lines.push("CBOR: invalid")
  }
  try {
    const pos = { i: 0 }
    const v = decodeMsgpackAt(b, pos)
    if (pos.i === b.length) {
      matches.push("MessagePack")
      lines.push(`MessagePack: valid — kind ${kindOf(v)}`)
    } else {
      lines.push(`MessagePack: not exact (${b.length - pos.i} trailing bytes)`)
    }
  } catch {
    lines.push("MessagePack: invalid")
  }
  let text = ""
  let utf8 = false
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(b))
    utf8 = true
    lines.push("UTF-8 text: valid")
  } catch {
    lines.push("UTF-8 text: invalid")
  }
  if (utf8) {
    let jsonOk = false
    try {
      JSON.parse(text.trim())
      jsonOk = true
    } catch {
      jsonOk = false
    }
    if (jsonOk) {
      matches.push("JSON")
      lines.push("JSON: valid")
    } else {
      lines.push("JSON: invalid")
    }
  }
  lines.push(`Matches: ${matches.length ? matches.join(", ") : "none"}`)
  return lines.join("\n")
}

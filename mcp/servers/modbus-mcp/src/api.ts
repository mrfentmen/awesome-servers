/**
 * modbus-mcp — offline toolkit (Modbus RTU/TCP protocol). No network, no API key, no environment variables.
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

function crc16(bytes: number[]): number {
  let crc = 0xffff
  for (const b of bytes) {
    crc ^= b
    for (let i = 0; i < 8; i++) crc = crc & 1 ? (crc >>> 1) ^ 0xa001 : crc >>> 1
  }
  return crc & 0xffff
}

function u16be(n: number): number[] {
  return [(n >> 8) & 0xff, n & 0xff]
}

function checkInt(v: number, min: number, max: number, label: string): number {
  if (!Number.isInteger(v) || v < min || v > max) throw new SourceError(`${label} must be an integer from ${min} to ${max}`)
  return v
}

const READ_FUNCS: Record<string, number> = {
  read_coils: 1,
  read_discrete_inputs: 2,
  read_holding_registers: 3,
  read_input_registers: 4,
}
const WRITE_FUNCS: Record<string, number> = {
  write_single_coil: 5,
  write_single_register: 6,
  write_multiple_coils: 15,
  write_multiple_registers: 16,
}
const FUNC_NAMES: Record<number, string> = {
  1: "Read Coils",
  2: "Read Discrete Inputs",
  3: "Read Holding Registers",
  4: "Read Input Registers",
  5: "Write Single Coil",
  6: "Write Single Register",
  15: "Write Multiple Coils",
  16: "Write Multiple Registers",
}
const EXCEPTIONS: Record<number, string> = {
  1: "Illegal Function",
  2: "Illegal Data Address",
  3: "Illegal Data Value",
  4: "Server Device Failure",
  5: "Acknowledge",
  6: "Server Device Busy",
  8: "Memory Parity Error",
  10: "Gateway Path Unavailable",
  11: "Gateway Target Device Failed to Respond",
}
const KNOWN_FUNCS = new Set(Object.keys(FUNC_NAMES).map(Number))

function isKnownFunc(fc: number): boolean {
  return KNOWN_FUNCS.has(fc) || KNOWN_FUNCS.has(fc & 0x7f)
}

function wrapPdu(pdu: number[], unit: number, mode: string, txId: number): number[] {
  if (mode === "tcp") {
    checkInt(txId, 0, 65535, "transaction_id")
    return [...u16be(txId), 0, 0, ...u16be(pdu.length + 1), unit, ...pdu]
  }
  const body = [unit, ...pdu]
  const crc = crc16(body)
  return [...body, crc & 0xff, (crc >> 8) & 0xff]
}

function checkMode(mode: string): string {
  if (mode !== "rtu" && mode !== "tcp") throw new SourceError('mode must be "rtu" or "tcp"')
  return mode
}

function funcLabel(fc: number): string {
  return `${FUNC_NAMES[fc] ?? "Unknown function"} (0x${fc.toString(16).padStart(2, "0").toUpperCase()})`
}

export function buildReadRequest(
  unitId: number,
  func: string,
  start: number,
  quantity: number,
  mode = "rtu",
  txId = 1
): string {
  checkInt(unitId, 0, 255, "unit_id")
  checkMode(mode)
  const fc = READ_FUNCS[func]
  if (fc === undefined) throw new SourceError(`function must be one of: ${Object.keys(READ_FUNCS).join(", ")}`)
  checkInt(start, 0, 65535, "start")
  const maxQty = fc <= 2 ? 2000 : 125
  checkInt(quantity, 1, maxQty, "quantity")
  const pdu = [fc, ...u16be(start), ...u16be(quantity)]
  const frame = wrapPdu(pdu, unitId, mode, txId)
  const lines = [
    "Modbus — read request",
    `Protocol: ${mode.toUpperCase()}`,
    `Unit: ${unitId}`,
    `Function: ${funcLabel(fc)}`,
    `Start: ${start}`,
    `Quantity: ${quantity}`,
    `Frame (hex): ${toHex(frame)}`,
  ]
  return lines.join("\n")
}

export function buildWriteRequest(
  unitId: number,
  func: string,
  address: number,
  value?: number,
  values?: number[],
  mode = "rtu",
  txId = 1
): string {
  checkInt(unitId, 0, 255, "unit_id")
  checkMode(mode)
  const fc = WRITE_FUNCS[func]
  if (fc === undefined) throw new SourceError(`function must be one of: ${Object.keys(WRITE_FUNCS).join(", ")}`)
  checkInt(address, 0, 65535, "address")
  let pdu: number[]
  const extra: string[] = []
  if (fc === 5) {
    if (value !== 0 && value !== 1) throw new SourceError("value must be 0 or 1 for write_single_coil")
    pdu = [fc, ...u16be(address), value === 1 ? 0xff : 0x00, 0x00]
    extra.push(`Value: ${value === 1 ? "ON (0xFF00)" : "OFF (0x0000)"}`)
  } else if (fc === 6) {
    if (value === undefined) throw new SourceError("value is required for write_single_register")
    checkInt(value, 0, 65535, "value")
    pdu = [fc, ...u16be(address), ...u16be(value)]
    extra.push(`Value: ${value}`)
  } else if (fc === 15) {
    if (!Array.isArray(values) || values.length === 0) throw new SourceError("values (0 or 1 per coil) is required for write_multiple_coils")
    checkInt(values.length, 1, 1968, "values length")
    for (const v of values) if (v !== 0 && v !== 1) throw new SourceError("each coil value must be 0 or 1")
    const packed: number[] = []
    for (let i = 0; i < values.length; i += 8) {
      let byte = 0
      for (let j = 0; j < 8 && i + j < values.length; j++) if (values[i + j] === 1) byte |= 1 << j
      packed.push(byte)
    }
    pdu = [fc, ...u16be(address), ...u16be(values.length), packed.length, ...packed]
    extra.push(`Quantity: ${values.length}`, `Values: ${values.join(", ")}`)
  } else {
    if (!Array.isArray(values) || values.length === 0) throw new SourceError("values (0..65535 per register) is required for write_multiple_registers")
    checkInt(values.length, 1, 123, "values length")
    for (const v of values) checkInt(v, 0, 65535, "register value")
    pdu = [fc, ...u16be(address), ...u16be(values.length), values.length * 2, ...values.flatMap(u16be)]
    extra.push(`Quantity: ${values.length}`, `Values: ${values.join(", ")}`)
  }
  const frame = wrapPdu(pdu, unitId, mode, txId)
  const lines = [
    "Modbus — write request",
    `Protocol: ${mode.toUpperCase()}`,
    `Unit: ${unitId}`,
    `Function: ${funcLabel(fc)}`,
    `Address: ${address}`,
    ...extra,
    `Frame (hex): ${toHex(frame)}`,
  ]
  return lines.join("\n")
}

function detectMode(b: number[]): string {
  if (
    b.length >= 8 &&
    b[2] === 0 &&
    b[3] === 0 &&
    ((b[4] << 8) | b[5]) === b.length - 6 &&
    isKnownFunc(b[7])
  ) {
    return "tcp"
  }
  return "rtu"
}

function coilsFromBytes(bytes: number[]): string {
  const bits: string[] = []
  for (const byte of bytes) for (let i = 0; i < 8; i++) bits.push(String((byte >> i) & 1))
  return bits.join(",")
}

function parseReadPdu(fc: number, data: number[], lines: string[]): void {
  if (data.length === 4) {
    lines.push("Type: request")
    lines.push(`Start: ${(data[0] << 8) | data[1]}`)
    lines.push(`Quantity: ${(data[2] << 8) | data[3]}`)
    return
  }
  if (data.length >= 3 && data.length === data[0] + 1) {
    const payload = data.slice(1)
    lines.push("Type: response")
    lines.push(`Byte count: ${data[0]}`)
    if (fc === 3 || fc === 4) {
      if (payload.length % 2 !== 0) throw new SourceError("register response has an odd byte count")
      const regs: number[] = []
      for (let i = 0; i < payload.length; i += 2) regs.push((payload[i] << 8) | payload[i + 1])
      lines.push(`Registers: ${regs.join(", ")}`)
    } else {
      lines.push(`Data (hex): ${toHex(payload)}`)
      lines.push(`Coil bits (LSB first): ${coilsFromBytes(payload)}`)
    }
    return
  }
  lines.push("Type: unknown")
  lines.push(`Data (hex): ${toHex(data)}`)
}

function parseWriteSingle(fc: number, data: number[], lines: string[]): void {
  if (data.length !== 4) {
    lines.push("Type: unknown")
    lines.push(`Data (hex): ${toHex(data)}`)
    return
  }
  const addr = (data[0] << 8) | data[1]
  const raw = (data[2] << 8) | data[3]
  lines.push("Type: request or response (same layout)")
  lines.push(`Address: ${addr}`)
  if (fc === 5) {
    if (raw === 0xff00) lines.push("Value: ON (0xFF00)")
    else if (raw === 0x0000) lines.push("Value: OFF (0x0000)")
    else lines.push(`Value: 0x${raw.toString(16).padStart(4, "0").toUpperCase()} (invalid coil value)`)
  } else {
    lines.push(`Value: ${raw}`)
  }
}

function parseWriteMultiple(fc: number, data: number[], lines: string[]): void {
  if (data.length === 4) {
    lines.push("Type: response")
    lines.push(`Address: ${(data[0] << 8) | data[1]}`)
    lines.push(`Quantity: ${(data[2] << 8) | data[3]}`)
    return
  }
  if (data.length >= 5) {
    const addr = (data[0] << 8) | data[1]
    const qty = (data[2] << 8) | data[3]
    const byteCount = data[4]
    const payload = data.slice(5)
    if (payload.length !== byteCount) {
      lines.push("Type: request")
      lines.push(`Warning: byte count ${byteCount} does not match ${payload.length} payload bytes`)
    } else {
      lines.push("Type: request")
    }
    lines.push(`Address: ${addr}`)
    lines.push(`Quantity: ${qty}`)
    if (fc === 15) {
      lines.push(`Coil bits (LSB first): ${coilsFromBytes(payload)}`)
    } else {
      if (payload.length % 2 !== 0) throw new SourceError("register write payload has an odd byte count")
      const regs: number[] = []
      for (let i = 0; i < payload.length; i += 2) regs.push((payload[i] << 8) | payload[i + 1])
      lines.push(`Registers: ${regs.join(", ")}`)
    }
    return
  }
  lines.push("Type: unknown")
  lines.push(`Data (hex): ${toHex(data)}`)
}

export function parseFrame(frame: string, mode = "auto"): string {
  if (mode !== "auto" && mode !== "rtu" && mode !== "tcp") throw new SourceError('mode must be "auto", "rtu" or "tcp"')
  const b = parseHex(frame, "frame")
  if (b.length < 4) throw new SourceError("frame is too short for a Modbus RTU or TCP frame")
  const proto = mode === "auto" ? detectMode(b) : mode
  const lines = ["Modbus — parsed frame", `Protocol: ${proto.toUpperCase()}`]
  let fcByte: number
  let data: number[]
  if (proto === "tcp") {
    if (b.length < 8) throw new SourceError("a Modbus TCP frame needs at least 8 bytes")
    const tx = (b[0] << 8) | b[1]
    const pid = (b[2] << 8) | b[3]
    const len = (b[4] << 8) | b[5]
    const actual = b.length - 6
    lines.push(`Transaction id: ${tx}`)
    lines.push(`Protocol id: ${pid}${pid === 0 ? "" : " (not Modbus, expected 0)"}`)
    lines.push(`Length: ${len} (${len === actual ? "ok" : `mismatch, frame has ${actual} bytes after the length field`})`)
    lines.push(`Unit: ${b[6]}`)
    fcByte = b[7]
    data = b.slice(8)
  } else {
    const expected = crc16(b.slice(0, -2))
    const got = b[b.length - 2] | (b[b.length - 1] << 8)
    lines.push(`Unit: ${b[0]}`)
    lines.push(`CRC: ${expected === got ? `ok (0x${expected.toString(16).padStart(4, "0").toUpperCase()})` : `BAD (frame has 0x${got.toString(16).padStart(4, "0").toUpperCase()}, expected 0x${expected.toString(16).padStart(4, "0").toUpperCase()})`}`)
    fcByte = b[1]
    data = b.slice(2, -2)
  }
  const fc = fcByte & 0x7f
  const exception = (fcByte & 0x80) !== 0
  lines.push(`Function: ${funcLabel(fc)}${exception ? " — exception response" : ""}`)
  if (exception) {
    if (data.length < 1) throw new SourceError("exception frame has no exception code")
    const code = data[0]
    lines.push(`Exception: ${code} — ${EXCEPTIONS[code] ?? "Unknown exception"}`)
    return lines.join("\n")
  }
  if (fc >= 1 && fc <= 4) parseReadPdu(fc, data, lines)
  else if (fc === 5 || fc === 6) parseWriteSingle(fc, data, lines)
  else if (fc === 15 || fc === 16) parseWriteMultiple(fc, data, lines)
  else {
    lines.push("Type: unknown")
    lines.push(`Data (hex): ${toHex(data)}`)
  }
  return lines.join("\n")
}

const DATA_TYPES = ["uint16", "int16", "uint32", "int32", "float32"] as const
type DataType = (typeof DATA_TYPES)[number]

function checkDataType(t: string): DataType {
  if (!(DATA_TYPES as readonly string[]).includes(t)) throw new SourceError(`data_type must be one of: ${DATA_TYPES.join(", ")}`)
  return t as DataType
}

function checkOrder(v: string, label: string): string {
  if (v !== "big" && v !== "little") throw new SourceError(`${label} must be "big" or "little"`)
  return v
}

function swapBytes(w: number): number {
  return ((w & 0xff) << 8) | ((w >> 8) & 0xff)
}

function fmtNumber(v: number): string {
  if (Number.isNaN(v)) return "NaN"
  if (!Number.isFinite(v)) return v > 0 ? "Infinity" : "-Infinity"
  if (Number.isInteger(v)) return String(v)
  return String(Number(v.toPrecision(7)))
}

export function decodeRegisters(data: string, dataType: string, wordOrder = "big", byteOrder = "big", format = "registers"): string {
  const dt = checkDataType(dataType)
  checkOrder(wordOrder, "word_order")
  checkOrder(byteOrder, "byte_order")
  if (format !== "registers" && format !== "hex") throw new SourceError('format must be "registers" or "hex"')
  let regs: number[]
  if (format === "hex") {
    const bytes = parseHex(data, "data")
    if (bytes.length % 2 !== 0) throw new SourceError("hex data must have an even number of bytes (two bytes per register)")
    regs = []
    for (let i = 0; i < bytes.length; i += 2) {
      const w = (bytes[i] << 8) | bytes[i + 1]
      regs.push(byteOrder === "little" ? swapBytes(w) : w)
    }
  } else {
    const parts = data.split(/[\s,]+/).filter(Boolean)
    if (parts.length === 0) throw new SourceError("data must not be empty")
    regs = parts.map((p) => {
      if (!/^\d+$/.test(p)) throw new SourceError(`register value "${p}" is not a non-negative integer`)
      const n = Number(p)
      checkInt(n, 0, 65535, `register value ${p}`)
      return n
    })
  }
  const wide = dt === "uint32" || dt === "int32" || dt === "float32"
  if (wide && regs.length % 2 !== 0) throw new SourceError(`${dt} needs an even count of registers (two registers per value)`)
  const values: string[] = []
  const dv = new DataView(new ArrayBuffer(4))
  if (!wide) {
    for (const w of regs) {
      if (dt === "uint16") values.push(String(w))
      else values.push(String((w << 16) >> 16))
    }
  } else {
    for (let i = 0; i < regs.length; i += 2) {
      const hi = wordOrder === "big" ? regs[i] : regs[i + 1]
      const lo = wordOrder === "big" ? regs[i + 1] : regs[i]
      dv.setUint16(0, hi, false)
      dv.setUint16(2, lo, false)
      if (dt === "uint32") values.push(String(dv.getUint32(0, false)))
      else if (dt === "int32") values.push(String(dv.getInt32(0, false)))
      else values.push(fmtNumber(dv.getFloat32(0, false)))
    }
  }
  return [
    "Modbus — decoded registers",
    `Type: ${dt}`,
    `Word order: ${wordOrder}`,
    `Byte order: ${format === "hex" ? byteOrder : `${byteOrder} (not used for register input)`}`,
    `Registers: ${regs.join(", ")}`,
    `Values: ${values.join(", ")}`,
  ].join("\n")
}

export function encodeRegisters(values: number[], dataType: string, wordOrder = "big", byteOrder = "big"): string {
  const dt = checkDataType(dataType)
  checkOrder(wordOrder, "word_order")
  checkOrder(byteOrder, "byte_order")
  if (!Array.isArray(values) || values.length === 0) throw new SourceError("values must be a non-empty array of numbers")
  const words: number[] = []
  const dv = new DataView(new ArrayBuffer(4))
  for (const v of values) {
    if (typeof v !== "number" || !Number.isFinite(v)) throw new SourceError(`value ${String(v)} is not a finite number`)
    if (dt === "uint16") {
      checkInt(v, 0, 65535, "value")
      words.push(byteOrder === "little" ? swapBytes(v) : v)
    } else if (dt === "int16") {
      checkInt(v, -32768, 32767, "value")
      const w = v & 0xffff
      words.push(byteOrder === "little" ? swapBytes(w) : w)
    } else {
      if (dt === "uint32") {
        if (!Number.isInteger(v) || v < 0 || v > 4294967295) throw new SourceError("value must be an integer from 0 to 4294967295 for uint32")
        dv.setUint32(0, v, false)
      } else if (dt === "int32") {
        if (!Number.isInteger(v) || v < -2147483648 || v > 2147483647) throw new SourceError("value must be an integer from -2147483648 to 2147483647 for int32")
        dv.setInt32(0, v, false)
      } else {
        dv.setFloat32(0, v, false)
      }
      const b = [dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)]
      const hi = (b[0] << 8) | b[1]
      const lo = (b[2] << 8) | b[3]
      const pair = wordOrder === "big" ? [hi, lo] : [lo, hi]
      for (const w of pair) words.push(byteOrder === "little" ? swapBytes(w) : w)
    }
  }
  const bytes = words.flatMap(u16be)
  return [
    "Modbus — encoded registers",
    `Type: ${dt}`,
    `Word order: ${wordOrder}`,
    `Byte order: ${byteOrder}`,
    `Registers: ${words.join(", ")}`,
    `Register hex: ${words.map((w) => w.toString(16).padStart(4, "0").toUpperCase()).join(" ")}`,
    `Bytes (hex): ${toHex(bytes)}`,
  ].join("\n")
}
const DIAGNOSTICS: Record<number, string> = {
  0: "Return Query Data",
  1: "Restart Communications Option",
  2: "Return Diagnostic Register",
  4: "Force Listen Only Mode",
  10: "Clear Counters and Diagnostic Register",
  11: "Return Bus Message Count",
  12: "Return Bus Communication Error Count",
  13: "Return Bus Exception Error Count",
  14: "Return Server Message Count",
  15: "Return Server No Response Count",
  16: "Return Server NAK Count",
  17: "Return Server Busy Count",
  18: "Return Bus Character Overrun Count",
  20: "Clear Overrun Counter and Flag",
}

const DEVICE_ID_CODES: Record<string, number> = { basic: 1, regular: 2, extended: 3, specific: 4 }
const DEVICE_ID_OBJECTS: Record<number, string> = {
  0: "VendorName",
  1: "ProductCode",
  2: "MajorMinorRevision",
  3: "VendorUrl",
  4: "ProductName",
  5: "ModelName",
  6: "UserApplicationName",
}

function hex4(n: number): string {
  return `0x${n.toString(16).padStart(4, "0").toUpperCase()}`
}

type RawFrame = { proto: string; unit: number; fcByte: number; data: number[]; extra: string[] }

function splitFrame(input: string, mode: string): RawFrame {
  if (mode !== "auto" && mode !== "rtu" && mode !== "tcp") throw new SourceError('mode must be "auto", "rtu" or "tcp"')
  const b = parseHex(input, "frame")
  if (b.length < 4) throw new SourceError("frame is too short for a Modbus RTU or TCP frame")
  const proto = mode === "auto" ? detectMode(b) : mode
  if (proto === "tcp") {
    if (b.length < 8) throw new SourceError("a Modbus TCP frame needs at least 8 bytes")
    const tx = (b[0] << 8) | b[1]
    const pid = (b[2] << 8) | b[3]
    const len = (b[4] << 8) | b[5]
    const actual = b.length - 6
    if (pid !== 0) throw new SourceError(`unexpected Modbus TCP protocol id ${pid} (expected 0)`)
    if (len !== actual) throw new SourceError(`Modbus TCP length field ${len} does not match ${actual} bytes after it`)
    return { proto, unit: b[6], fcByte: b[7], data: b.slice(8), extra: [`Transaction id: ${tx}`, `Length: ${len}`] }
  }
  const expected = crc16(b.slice(0, -2))
  const got = b[b.length - 2] | (b[b.length - 1] << 8)
  if (expected !== got) throw new SourceError(`RTU frame has a bad CRC (got ${hex4(got)}, expected ${hex4(expected)})`)
  return { proto, unit: b[0], fcByte: b[1], data: b.slice(2, -2), extra: [`CRC: ok (${hex4(expected)})`] }
}

export function crc16Hex(data: string): string {
  const b = parseHex(data, "data")
  const c = crc16(b)
  return [
    "Modbus — CRC-16",
    `Input (${b.length} bytes): ${toHex(b)}`,
    `CRC: ${hex4(c)} (${c})`,
    `Appended (little-endian): ${toHex([c & 0xff, (c >> 8) & 0xff])}`,
  ].join("\n")
}

export function appendCrc(body: string): string {
  const b = parseHex(body, "body")
  if (b.length < 1) throw new SourceError("body is too short")
  const c = crc16(b)
  const frame = [...b, c & 0xff, (c >> 8) & 0xff]
  return ["Modbus — RTU frame with CRC", `Body: ${toHex(b)}`, `CRC: ${hex4(c)}`, `Frame (hex): ${toHex(frame)}`].join("\n")
}

export function buildExceptionResponse(unitId: number, functionCode: number, exceptionCode: number, mode = "rtu", txId = 1): string {
  checkInt(unitId, 0, 255, "unit_id")
  checkInt(functionCode, 1, 127, "function_code")
  checkMode(mode)
  const codes = Object.keys(EXCEPTIONS).map(Number)
  if (!codes.includes(exceptionCode)) throw new SourceError(`exception_code must be one of: ${codes.join(", ")}`)
  const pdu = [(functionCode & 0x7f) | 0x80, exceptionCode]
  const frame = wrapPdu(pdu, unitId, mode, txId)
  return [
    "Modbus — exception response",
    `Protocol: ${mode.toUpperCase()}`,
    `Unit: ${unitId}`,
    `Function: ${funcLabel(functionCode)} — exception`,
    `Exception: ${exceptionCode} — ${EXCEPTIONS[exceptionCode]}`,
    `Frame (hex): ${toHex(frame)}`,
  ].join("\n")
}

export function buildMaskWriteRegister(unitId: number, address: number, andMask: number, orMask: number, mode = "rtu", txId = 1): string {
  checkInt(unitId, 0, 255, "unit_id")
  checkMode(mode)
  checkInt(address, 0, 65535, "address")
  checkInt(andMask, 0, 65535, "and_mask")
  checkInt(orMask, 0, 65535, "or_mask")
  const pdu = [22, ...u16be(address), ...u16be(andMask), ...u16be(orMask)]
  const frame = wrapPdu(pdu, unitId, mode, txId)
  return [
    "Modbus — mask write register",
    `Protocol: ${mode.toUpperCase()}`,
    `Unit: ${unitId}`,
    "Function: Mask Write Register (0x16)",
    `Address: ${address}`,
    `AND mask: ${hex4(andMask)}`,
    `OR mask: ${hex4(orMask)}`,
    `Frame (hex): ${toHex(frame)}`,
  ].join("\n")
}

export function buildReadWriteRegisters(unitId: number, readStart: number, readQuantity: number, writeStart: number, values: number[], mode = "rtu", txId = 1): string {
  checkInt(unitId, 0, 255, "unit_id")
  checkMode(mode)
  checkInt(readStart, 0, 65535, "read_start")
  checkInt(readQuantity, 1, 125, "read_quantity")
  checkInt(writeStart, 0, 65535, "write_start")
  if (!Array.isArray(values) || values.length === 0) throw new SourceError("values must be a non-empty array of registers")
  checkInt(values.length, 1, 121, "values length")
  for (const v of values) checkInt(v, 0, 65535, "register value")
  const pdu = [
    23,
    ...u16be(readStart),
    ...u16be(readQuantity),
    ...u16be(writeStart),
    ...u16be(values.length),
    values.length * 2,
    ...values.flatMap(u16be),
  ]
  const frame = wrapPdu(pdu, unitId, mode, txId)
  return [
    "Modbus — read/write multiple registers",
    `Protocol: ${mode.toUpperCase()}`,
    `Unit: ${unitId}`,
    "Function: Read/Write Multiple Registers (0x17)",
    `Read start: ${readStart}`,
    `Read quantity: ${readQuantity}`,
    `Write start: ${writeStart}`,
    `Values (${values.length}): ${values.join(", ")}`,
    `Frame (hex): ${toHex(frame)}`,
  ].join("\n")
}

export function buildDeviceIdRequest(unitId: number, readDeviceIdCode = "basic", objectId = 0, mode = "rtu", txId = 1): string {
  checkInt(unitId, 0, 255, "unit_id")
  checkMode(mode)
  const code = DEVICE_ID_CODES[readDeviceIdCode]
  if (code === undefined) throw new SourceError(`read_device_id_code must be one of: ${Object.keys(DEVICE_ID_CODES).join(", ")}`)
  checkInt(objectId, 0, 255, "object_id")
  const pdu = [0x2b, 0x0e, code, objectId]
  const frame = wrapPdu(pdu, unitId, mode, txId)
  return [
    "Modbus — device identification request",
    `Protocol: ${mode.toUpperCase()}`,
    `Unit: ${unitId}`,
    "Function: Read Device Identification (0x2B / MEI 0x0E)",
    `Read device id code: ${readDeviceIdCode} (${code})`,
    `Object id: ${objectId}`,
    `Frame (hex): ${toHex(frame)}`,
  ].join("\n")
}

export function decodeDeviceIdResponse(frame: string, mode = "auto"): string {
  const f = splitFrame(frame, mode)
  if (f.fcByte !== 0x2b) throw new SourceError("not a Read Device Identification response (function 0x2B expected)")
  const d = f.data
  if (d.length < 6) throw new SourceError("Read Device Identification response is truncated")
  if (d[0] !== 0x0e) throw new SourceError(`unexpected MEI type 0x${d[0].toString(16).padStart(2, "0").toUpperCase()} (expected 0x0E)`)
  const codeNames: Record<number, string> = { 1: "basic", 2: "regular", 3: "extended", 4: "specific" }
  const code = d[1]
  const count = d[5]
  const lines = [
    "Modbus — device identification",
    `Protocol: ${f.proto.toUpperCase()}`,
    `Unit: ${f.unit}`,
    ...f.extra,
    `Device id code: ${codeNames[code] ?? "unknown"} (${code})`,
    `Conformity level: ${d[2]}`,
    `More follows: ${d[3] ? "yes" : "no"}`,
    `Next object id: ${d[4]}`,
    `Objects: ${count}`,
  ]
  let pos = 6
  for (let i = 0; i < count; i++) {
    if (pos + 2 > d.length) throw new SourceError("device identification object is truncated")
    const id = d[pos]
    const len = d[pos + 1]
    pos += 2
    if (pos + len > d.length) throw new SourceError("device identification object value is truncated")
    const value = Buffer.from(d.slice(pos, pos + len)).toString("utf8")
    pos += len
    lines.push(`  ${DEVICE_ID_OBJECTS[id] ?? `Object ${id}`} (${id}): ${value}`)
  }
  if (pos < d.length) lines.push(`Warning: ${d.length - pos} unused byte(s)`)
  return lines.join("\n")
}

export function buildDiagnosticRequest(unitId: number, subFunction: number, data = 0, mode = "rtu", txId = 1): string {
  checkInt(unitId, 0, 255, "unit_id")
  checkMode(mode)
  checkInt(subFunction, 0, 65535, "sub_function")
  checkInt(data, 0, 65535, "data")
  const pdu = [8, ...u16be(subFunction), ...u16be(data)]
  const frame = wrapPdu(pdu, unitId, mode, txId)
  return [
    "Modbus — diagnostic request",
    `Protocol: ${mode.toUpperCase()}`,
    `Unit: ${unitId}`,
    "Function: Diagnostics (0x08)",
    `Sub-function: ${hex4(subFunction)} — ${DIAGNOSTICS[subFunction] ?? "Unknown"}`,
    `Data: ${hex4(data)}`,
    `Frame (hex): ${toHex(frame)}`,
  ].join("\n")
}

export function encodeCoils(values: number[]): string {
  if (!Array.isArray(values) || values.length === 0) throw new SourceError("values must be a non-empty array of 0 or 1")
  checkInt(values.length, 1, 1968, "coil count")
  const packed: number[] = []
  for (let i = 0; i < values.length; i += 8) {
    let byte = 0
    for (let j = 0; j < 8 && i + j < values.length; j++) {
      const v = values[i + j]
      if (v !== 0 && v !== 1) throw new SourceError("each coil value must be 0 or 1")
      if (v === 1) byte |= 1 << j
    }
    packed.push(byte)
  }
  return [
    "Modbus — coils packed",
    `Coils: ${values.join(", ")}`,
    `Coil count: ${values.length}`,
    `Byte count: ${packed.length}`,
    `Bytes (hex): ${toHex(packed)}`,
  ].join("\n")
}

export function decodeCoils(data: string, count?: number): string {
  const bytes = parseHex(data, "data")
  const total = bytes.length * 8
  if (count !== undefined) checkInt(count, 1, 1968, "count")
  const limit = count ?? total
  if (limit > total) throw new SourceError(`count ${limit} exceeds the ${total} bits in ${bytes.length} byte(s)`)
  const bits: string[] = []
  for (let i = 0; i < limit; i++) bits.push(String((bytes[i >> 3] >> (i & 7)) & 1))
  return [
    "Modbus — coils unpacked",
    `Bytes: ${toHex(bytes)}`,
    `Bits (LSB first): ${bits.join(", ")}`,
    `Count: ${limit}`,
    `Set coils: ${bits.filter((b) => b === "1").length}`,
  ].join("\n")
}

export function encodeAsciiRegisters(text: string): string {
  if (typeof text !== "string" || text.length === 0) throw new SourceError("text must not be empty")
  const bytes = Array.from(Buffer.from(text, "utf8"))
  if (bytes.length > 240) throw new SourceError("text is too long (max 240 bytes = 120 registers)")
  if (bytes.some((b) => b > 0x7f)) throw new SourceError("text must contain ASCII characters only (0x00-0x7F)")
  if (bytes.length % 2 === 1) bytes.push(0)
  const regs: number[] = []
  for (let i = 0; i < bytes.length; i += 2) regs.push((bytes[i] << 8) | bytes[i + 1])
  return [
    "Modbus — ASCII registers",
    `Text (${text.length} chars): ${text}`,
    `Registers (${regs.length}): ${regs.join(", ")}`,
    `Register hex: ${regs.map((w) => w.toString(16).padStart(4, "0").toUpperCase()).join(" ")}`,
    `Bytes (hex): ${toHex(bytes)}`,
  ].join("\n")
}

export function decodeAsciiRegisters(data: string, format = "registers"): string {
  if (format !== "registers" && format !== "hex") throw new SourceError('format must be "registers" or "hex"')
  const bytes: number[] = []
  if (format === "hex") {
    const b = parseHex(data, "data")
    if (b.length % 2 !== 0) throw new SourceError("hex data must have an even number of bytes (two bytes per register)")
    bytes.push(...b)
  } else {
    const parts = data.split(/[\s,]+/).filter(Boolean)
    if (parts.length === 0) throw new SourceError("data must not be empty")
    for (const p of parts) {
      if (!/^\d+$/.test(p)) throw new SourceError(`register value "${p}" is not a non-negative integer`)
      const n = Number(p)
      checkInt(n, 0, 65535, `register value ${p}`)
      bytes.push((n >> 8) & 0xff, n & 0xff)
    }
  }
  const registerCount = bytes.length / 2
  while (bytes.length > 0 && bytes[bytes.length - 1] === 0) bytes.pop()
  const text = bytes.map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : ".")).join("")
  return [
    "Modbus — ASCII registers decoded",
    `Registers: ${registerCount}`,
    `Bytes (hex): ${toHex(bytes)}`,
    `Text: ${text || "(empty)"}`,
  ].join("\n")
}

export function floatOrders(value: number): string {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new SourceError("value must be a finite number")
  const f = Math.fround(value)
  if (!Number.isFinite(f)) throw new SourceError("value is out of float32 range")
  const dv = new DataView(new ArrayBuffer(4))
  dv.setFloat32(0, value, false)
  const b = [dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)]
  const word = (hi: number, lo: number): number => (hi << 8) | lo
  const orders: Array<[string, number[]]> = [
    ["ABCD (big-endian, 1-2-3-4)", [word(b[0], b[1]), word(b[2], b[3])]],
    ["BADC (byte swap, 2-1-4-3)", [word(b[1], b[0]), word(b[3], b[2])]],
    ["CDAB (word swap, 3-4-1-2)", [word(b[2], b[3]), word(b[0], b[1])]],
    ["DCBA (little-endian, 4-3-2-1)", [word(b[3], b[2]), word(b[1], b[0])]],
  ]
  const lines = ["Modbus — float32 byte orders", `Value: ${value} (float32 ${fmtNumber(f)})`, `Raw bytes (hex): ${toHex(b)}`]
  for (const [label, regs] of orders) lines.push(`${label}: registers ${regs.join(", ")} — hex ${toHex(regs.flatMap(u16be))}`)
  return lines.join("\n")
}

export function buildCustomRequest(unitId: number, functionCode: number, data = "", mode = "rtu", txId = 1): string {
  checkInt(unitId, 0, 255, "unit_id")
  checkMode(mode)
  checkInt(functionCode, 1, 127, "function_code")
  const payload = data.trim() ? parseHex(data, "data") : []
  if (payload.length > 252) throw new SourceError("data is too long for a Modbus PDU (max 252 bytes)")
  const pdu = [functionCode, ...payload]
  const frame = wrapPdu(pdu, unitId, mode, txId)
  return [
    "Modbus — custom request",
    `Protocol: ${mode.toUpperCase()}`,
    `Unit: ${unitId}`,
    `Function: 0x${functionCode.toString(16).padStart(2, "0").toUpperCase()}`,
    `Data (hex): ${payload.length ? toHex(payload) : "(none)"}`,
    `Frame (hex): ${toHex(frame)}`,
  ].join("\n")
}

export function checkResponse(requestFrame: string, responseFrame: string, mode = "auto"): string {
  const req = splitFrame(requestFrame, mode)
  const res = splitFrame(responseFrame, mode)
  const reqFc = req.fcByte & 0x7f
  const isException = (res.fcByte & 0x80) !== 0
  const resFc = res.fcByte & 0x7f
  let ok = req.unit === res.unit && reqFc === resFc
  const lines = [
    "Modbus — request/response check",
    `Protocol: ${req.proto.toUpperCase()}`,
    `Request: unit ${req.unit}, function ${funcLabel(reqFc)}`,
    `Response: unit ${res.unit}, function ${funcLabel(resFc)}${isException ? " (exception)" : ""}`,
    `Unit matches: ${req.unit === res.unit ? "ok" : "MISMATCH"}`,
    `Function matches: ${reqFc === resFc ? "ok" : "MISMATCH"}`,
  ]
  if (isException) {
    if (res.data.length < 1) throw new SourceError("exception response has no exception code")
    const code = res.data[0]
    lines.push(`Exception: ${code} — ${EXCEPTIONS[code] ?? "Unknown exception"}`)
    lines.push("Result: exception response")
    return lines.join("\n")
  }
  lines.push("Exception: no")
  const rd = req.data
  const sd = res.data
  if (reqFc >= 1 && reqFc <= 4 && rd.length === 4) {
    const quantity = (rd[2] << 8) | rd[3]
    const expected = reqFc <= 2 ? Math.ceil(quantity / 8) : quantity * 2
    const byteCount = sd.length ? sd[0] : -1
    const actual = sd.length - 1
    const countOk = byteCount === actual && actual === expected
    lines.push(`Expected data bytes: ${expected}`)
    lines.push(`Response byte count: ${byteCount} (${actual} payload bytes)`)
    lines.push(`Byte count: ${countOk ? "ok" : "MISMATCH"}`)
    ok = ok && countOk
  } else if ((reqFc === 5 || reqFc === 6) && rd.length === 4) {
    const same = sd.length === 4 && sd[0] === rd[0] && sd[1] === rd[1] && sd[2] === rd[2] && sd[3] === rd[3]
    lines.push(`Echo matches request: ${same ? "ok" : "MISMATCH"}`)
    ok = ok && same
  } else if (reqFc === 15 || reqFc === 16) {
    const same = sd.length === 4 && rd.length >= 4 && sd[0] === rd[0] && sd[1] === rd[1] && sd[2] === rd[2] && sd[3] === rd[3]
    lines.push(`Address/quantity echo: ${same ? "ok" : "MISMATCH"}`)
    ok = ok && same
  }
  lines.push(`Result: ${ok ? "OK" : "MISMATCH"}`)
  return lines.join("\n")
}

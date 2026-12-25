/**
 * bacnet-mcp — offline toolkit (BACnet/IP protocol). No network, no API key, no environment variables.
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

function checkInt(v: number, min: number, max: number, label: string): number {
  if (!Number.isInteger(v) || v < min || v > max) throw new SourceError(`${label} must be an integer from ${min} to ${max}`)
  return v
}

const BVLC_FUNCS: Record<number, string> = {
  0: "BVLC-Result",
  1: "Write-Broadcast-Distribution-Table",
  2: "Read-Broadcast-Distribution-Table",
  3: "Read-Broadcast-Distribution-Table-Ack",
  4: "Forwarded-NPDU",
  5: "Register-Foreign-Device",
  6: "Read-Foreign-Device-Table",
  7: "Read-Foreign-Device-Table-Ack",
  8: "Delete-Foreign-Device-Table-Entry",
  9: "Distribute-Broadcast-To-Network",
  10: "Original-Unicast-NPDU",
  11: "Original-Broadcast-NPDU",
}

const APDU_TYPES: Record<number, string> = {
  0: "Confirmed-Request",
  1: "Unconfirmed-Request",
  2: "SimpleACK",
  3: "ComplexACK",
  4: "SegmentACK",
  5: "Error",
  6: "Reject",
  7: "Abort",
}

const UNCONFIRMED_SERVICES: Record<number, string> = {
  0: "i-Am",
  1: "i-Have",
  2: "unconfirmedCOVNotification",
  3: "unconfirmedEventNotification",
  4: "unconfirmedPrivateTransfer",
  5: "unconfirmedTextMessage",
  6: "timeSynchronization",
  7: "who-Has",
  8: "who-Is",
  9: "utcTimeSynchronization",
}

const CONFIRMED_SERVICES: Record<number, string> = {
  0: "acknowledgeAlarm",
  1: "confirmedCOVNotification",
  2: "confirmedEventNotification",
  3: "getAlarmSummary",
  4: "getEnrollmentSummary",
  5: "subscribeCOV",
  6: "atomicReadFile",
  7: "atomicWriteFile",
  8: "addListElement",
  9: "removeListElement",
  10: "createObject",
  11: "deleteObject",
  12: "readProperty",
  13: "readPropertyConditional",
  14: "readPropertyMultiple",
  15: "writeProperty",
  16: "writePropertyMultiple",
  17: "deviceCommunicationControl",
  18: "confirmedPrivateTransfer",
  19: "confirmedTextMessage",
  20: "reinitializeDevice",
  24: "readRange",
  26: "subscribeCOVProperty",
  27: "getEventInformation",
}

const OBJECT_TYPES: Record<number, string> = {
  0: "analog-input",
  1: "analog-output",
  2: "analog-value",
  3: "binary-input",
  4: "binary-output",
  5: "binary-value",
  6: "calendar",
  7: "command",
  8: "device",
  9: "event-enrollment",
  10: "file",
  11: "group",
  12: "loop",
  13: "multi-state-input",
  14: "multi-state-output",
  15: "multi-state-value",
  16: "notification-class",
  17: "program",
  18: "schedule",
  19: "averaging",
  20: "trend-log",
  21: "trend-log-multiple",
  23: "structured-view",
  24: "access-door",
}

const OBJECT_TYPE_NUMBERS: Record<string, number> = Object.fromEntries(
  Object.entries(OBJECT_TYPES).map(([n, name]) => [name, Number(n)])
)

const MAX_SEGMENTS = ["unspecified", "2", "4", "8", "16", "32", "64", "128"]
const MAX_APDU = [50, 128, 206, 480, 1024, 1476]

function u16(b: number[], pos: number, label: string): number {
  if (pos + 2 > b.length) throw new SourceError(`packet is truncated while reading ${label}`)
  return (b[pos] << 8) | b[pos + 1]
}

export function parsePacket(input: string): string {
  const b = parseHex(input, "packet")
  if (b.length < 4) throw new SourceError("packet is too short for a BACnet/IP frame")
  if (b[0] !== 0x81) throw new SourceError(`not a BACnet/IP frame: first byte is 0x${b[0].toString(16).toUpperCase()}, expected 0x81`)
  const fn = b[1]
  const len = u16(b, 2, "BVLC length")
  if (len !== b.length) throw new SourceError(`BVLC length says ${len} bytes but the frame has ${b.length}`)
  const lines = ["BACnet/IP — parsed packet", `BVLC function: ${BVLC_FUNCS[fn] ?? "Unknown"} (0x${fn.toString(16).toUpperCase()})`, `BVLC length: ${len}`]
  let pos = 4
  if (fn !== 0x0a && fn !== 0x0b && fn !== 0x04) {
    lines.push(`BVLC body: ${toHex(b.slice(pos))}`)
    return lines.join("\n")
  }
  if (fn === 0x04) {
    if (pos + 6 > b.length) throw new SourceError("forwarded NPDU is truncated")
    lines.push(`Originating address: ${b.slice(pos, pos + 6).join(".")}`)
    pos += 6
  }
  if (pos >= b.length) throw new SourceError("frame has no NPDU")
  const version = b[pos++]
  const control = b[pos++]
  lines.push(`NPDU version: ${version}`, `NPDU control: 0x${control.toString(16).padStart(2, "0").toUpperCase()}`)
  if (version !== 0x01) lines.push(`Warning: NPDU version ${version} is not 1`)
  if (control & 0x20) {
    const dnet = u16(b, pos, "destination network")
    pos += 2
    if (pos >= b.length) throw new SourceError("NPDU is truncated before destination length")
    const dlen = b[pos++]
    if (pos + dlen + 1 > b.length) throw new SourceError("NPDU is truncated in the destination address or hop count")
    const dadr = b.slice(pos, pos + dlen)
    pos += dlen
    const hop = b[pos++]
    lines.push(`Destination network: ${dnet === 0xffff ? "65535 (global broadcast)" : dnet}`)
    if (dlen > 0) lines.push(`Destination address: ${toHex(dadr)}`)
    lines.push(`Hop count: ${hop}`)
  }
  if (control & 0x08) {
    const snet = u16(b, pos, "source network")
    pos += 2
    if (pos >= b.length) throw new SourceError("NPDU is truncated before source length")
    const slen = b[pos++]
    if (pos + slen > b.length) throw new SourceError("NPDU is truncated in the source address")
    const sadr = b.slice(pos, pos + slen)
    pos += slen
    lines.push(`Source network: ${snet}`, `Source address: ${toHex(sadr)}`)
  }
  if (control & 0x80) {
    if (pos >= b.length) throw new SourceError("network layer message is missing its message type")
    lines.push(`Network layer message type: ${b[pos]}`)
    lines.push(`Network layer data: ${toHex(b.slice(pos + 1))}`)
    return lines.join("\n")
  }
  if (pos >= b.length) {
    lines.push("APDU: none")
    return lines.join("\n")
  }
  const apdu = b.slice(pos)
  const first = apdu[0]
  const pduType = first >> 4
  const flags = first & 0x0f
  lines.push(`APDU type: ${APDU_TYPES[pduType] ?? "Unknown"} (${pduType})`)
  if (pduType === 0) {
    if (apdu.length < 4) throw new SourceError("confirmed-request APDU is truncated")
    const seg = flags & 0x08 ? "yes" : "no"
    const mor = flags & 0x04 ? "yes" : "no"
    const sa = flags & 0x02 ? "yes" : "no"
    const maxSeg = (apdu[1] >> 4) & 0x07
    const maxApdu = apdu[1] & 0x0f
    lines.push(`PDU flags: SEG=${seg} MOR=${mor} SA=${sa}`)
    lines.push(`Max segments: ${MAX_SEGMENTS[maxSeg] ?? maxSeg}`, `Max APDU: ${MAX_APDU[maxApdu] ?? `code ${maxApdu}`}`)
    lines.push(`Invoke id: ${apdu[2]}`)
    lines.push(`Service: ${CONFIRMED_SERVICES[apdu[3]] ?? "Unknown"} (${apdu[3]})`)
    if (apdu.length > 4) lines.push(`Service data: ${toHex(apdu.slice(4))}`)
  } else if (pduType === 1) {
    if (apdu.length < 2) throw new SourceError("unconfirmed-request APDU is truncated")
    lines.push(`Service: ${UNCONFIRMED_SERVICES[apdu[1]] ?? "Unknown"} (${apdu[1]})`)
    if (apdu.length > 2) lines.push(`Service data: ${toHex(apdu.slice(2))}`)
  } else if (pduType === 2) {
    if (apdu.length < 3) throw new SourceError("simple-ACK APDU is truncated")
    lines.push(`Invoke id: ${apdu[1]}`, `Service: ${CONFIRMED_SERVICES[apdu[2]] ?? "Unknown"} (${apdu[2]})`)
  } else if (pduType === 3) {
    if (apdu.length < 3) throw new SourceError("complex-ACK APDU is truncated")
    lines.push(`Invoke id: ${apdu[1]}`, `Service: ${CONFIRMED_SERVICES[apdu[2]] ?? "Unknown"} (${apdu[2]})`)
    if (flags & 0x08) lines.push(`Segmented response: yes (sequence ${apdu[3] ?? "?"}, window ${apdu[4] ?? "?"})`)
    else if (apdu.length > 3) lines.push(`Service data: ${toHex(apdu.slice(3))}`)
  } else if (pduType === 4) {
    if (apdu.length >= 4) lines.push(`Invoke id: ${apdu[1]}`, `Sequence number: ${apdu[2]}`, `Actual window size: ${apdu[3]}`)
  } else if (pduType === 5) {
    if (apdu.length >= 4) lines.push(`Invoke id: ${apdu[1]}`, `Service: ${CONFIRMED_SERVICES[apdu[2]] ?? "Unknown"} (${apdu[2]})`, `Error class: ${apdu[3]}`, `Error code: ${apdu[4] ?? "?"}`)
  } else if (pduType === 6) {
    if (apdu.length >= 3) lines.push(`Invoke id: ${apdu[1]}`, `Reject reason: ${apdu[2]}`)
  } else if (pduType === 7) {
    if (apdu.length >= 3) lines.push(`Invoke id: ${apdu[1]}`, `Abort reason: ${apdu[2]}`)
  }
  return lines.join("\n")
}

export function decodeObjectId(value: string): string {
  const raw = value.trim().toLowerCase().replace(/_/g, "-")
  let n: number
  if (/^0x[0-9a-f]+$/.test(raw)) n = parseInt(raw.slice(2), 16)
  else if (/^\d+$/.test(raw)) n = Number(raw)
  else throw new SourceError("value must be a decimal or 0x hex object identifier")
  if (!Number.isSafeInteger(n) || n < 0 || n > 0xffffffff) throw new SourceError("object identifier must be in 0..4294967295")
  const objectType = Math.floor(n / 4194304)
  const instance = n % 4194304
  return [
    "BACnet — object identifier",
    `Value: ${n}`,
    `Hex: 0x${n.toString(16).toUpperCase().padStart(8, "0")}`,
    `Object type: ${OBJECT_TYPES[objectType] ?? "unknown"} (${objectType})`,
    `Instance: ${instance}`,
  ].join("\n")
}

export function encodeObjectId(objectType: string, instance: number): string {
  checkInt(instance, 0, 4194303, "instance")
  const key = objectType.trim().toLowerCase().replace(/_/g, "-")
  let typeNum: number
  if (/^\d+$/.test(key)) typeNum = Number(key)
  else if (OBJECT_TYPE_NUMBERS[key] !== undefined) typeNum = OBJECT_TYPE_NUMBERS[key]
  else throw new SourceError(`unknown object type "${objectType}"; use a name such as analog-input or device, or a number 0..1023`)
  checkInt(typeNum, 0, 1023, "object type")
  const n = typeNum * 4194304 + instance
  return [
    "BACnet — object identifier",
    `Object type: ${OBJECT_TYPES[typeNum] ?? "unknown"} (${typeNum})`,
    `Instance: ${instance}`,
    `Value: ${n}`,
    `Hex: 0x${n.toString(16).toUpperCase().padStart(8, "0")}`,
  ].join("\n")
}

function uintBytes(v: number): number[] {
  if (v === 0) return [0]
  const out: number[] = []
  let n = v
  while (n > 0) {
    out.unshift(n & 0xff)
    n = Math.floor(n / 256)
  }
  return out
}

function tagBytes(tag: number, content: number[], context = false): number[] {
  const len = content.length
  const head: number[] = []
  if (tag < 15 && len < 5) {
    head.push((tag << 4) | (context ? 0x08 : 0x00) | len)
  } else if (tag < 15) {
    head.push((tag << 4) | (context ? 0x08 : 0x00) | 5, len)
  } else {
    head.push((context ? 0x08 : 0x00) | (len < 5 ? len : 5))
    if (tag >= 15) head.push(tag)
    if (len >= 5) head.push(len)
  }
  return [...head, ...content]
}

function readTag(b: number[], pos: number): { tag: number; context: boolean; len: number; next: number } {
  if (pos >= b.length) throw new SourceError("value bytes are truncated in a tag")
  const first = b[pos++]
  let tag = first >> 4
  const context = (first & 0x08) !== 0
  let len = first & 0x07
  if (tag === 15 && len < 5) {
    if (pos >= b.length) throw new SourceError("value bytes are truncated in an extended tag number")
    tag = b[pos++]
  }
  if (len === 5) {
    if (pos >= b.length) throw new SourceError("value bytes are truncated in an extended length")
    len = b[pos++]
  }
  return { tag, context, len, next: pos }
}

const VALUE_TYPES: Record<number, string> = {
  0: "null",
  1: "boolean",
  2: "unsigned",
  3: "signed",
  4: "real",
  5: "double",
  6: "octet-string",
  7: "character-string",
  8: "bit-string",
  9: "enumerated",
  10: "date",
  11: "time",
  12: "object-id",
}

function decodeAppValue(tag: number, content: number[]): string {
  if (tag === 0) return "null"
  if (tag === 1) return content[0] === 1 ? "true" : "false"
  if (tag === 2 || tag === 9) {
    let v = 0
    for (const x of content) v = v * 256 + x
    return `${VALUE_TYPES[tag]} — ${v}`
  }
  if (tag === 3) {
    if (content.length === 0) return "signed — 0"
    let v = content[0] & 0x80 ? -1 : 0
    for (const x of content) v = v * 256 + x
    return `signed — ${v}`
  }
  if (tag === 4) {
    if (content.length !== 4) throw new SourceError("real value needs 4 bytes")
    const dv = new DataView(new Uint8Array(content).buffer)
    return `real — ${dv.getFloat32(0, false)}`
  }
  if (tag === 5) {
    if (content.length !== 8) throw new SourceError("double value needs 8 bytes")
    const dv = new DataView(new Uint8Array(content).buffer)
    return `double — ${dv.getFloat64(0, false)}`
  }
  if (tag === 6) return `octet-string — ${toHex(content)}`
  if (tag === 7) {
    if (content.length === 0) throw new SourceError("character-string is missing its character set byte")
    return `character-string — ${Buffer.from(content.slice(1)).toString("utf8")}`
  }
  if (tag === 8) {
    if (content.length === 0) throw new SourceError("bit-string is missing its unused-bits byte")
    const unused = content[0]
    const bits: string[] = []
    for (const byte of content.slice(1)) for (let i = 7; i >= 0; i--) bits.push(String((byte >> i) & 1))
    return `bit-string — ${bits.slice(0, Math.max(0, bits.length - unused)).join("") || "(empty)"}`
  }
  if (tag === 10) return `date — ${content.join("-")}`
  if (tag === 11) return `time — ${content.join(":")}`
  if (tag === 12) {
    if (content.length !== 4) throw new SourceError("object-id needs 4 bytes")
    const n = ((content[0] << 24) | (content[1] << 16) | (content[2] << 8) | content[3]) >>> 0
    const ot = Math.floor(n / 4194304)
    const inst = n % 4194304
    return `object-id — ${OBJECT_TYPES[ot] ?? "unknown"} (${ot}) instance ${inst}`
  }
  return `tag ${tag} — ${toHex(content)}`
}

export function decodeValue(input: string): string {
  const b = parseHex(input, "value")
  if (b.length === 0) throw new SourceError("value must not be empty")
  const lines = ["BACnet — decoded value(s)"]
  let pos = 0
  let count = 0
  while (pos < b.length) {
    const t = readTag(b, pos)
    pos = t.next
    count++
    if (!t.context && t.tag === 1) {
      lines.push(`Tag ${count}: boolean — ${t.len === 1 ? "true" : "false"}`)
      continue
    }
    if (pos + t.len > b.length) throw new SourceError(`tag ${t.tag} says ${t.len} bytes but only ${b.length - pos} remain`)
    const content = b.slice(pos, pos + t.len)
    pos += t.len
    if (t.context) lines.push(`Tag ${count}: context ${t.tag} (${t.len} byte${t.len === 1 ? "" : "s"}) — ${toHex(content)}`)
    else lines.push(`Tag ${count}: ${decodeAppValue(t.tag, content)}`)
  }
  if (count === 0) throw new SourceError("no BACnet values found")
  return lines.join("\n")
}

export function encodeValue(type: string, value: string): string {
  const t = type.trim().toLowerCase()
  const raw = value.trim()
  let out: number[]
  if (t === "null") {
    out = [0x00]
  } else if (t === "boolean") {
    if (raw !== "true" && raw !== "false") throw new SourceError('boolean value must be "true" or "false"')
    out = [raw === "true" ? 0x11 : 0x10]
  } else if (t === "unsigned" || t === "enumerated") {
    if (!/^\d+$/.test(raw)) throw new SourceError(`${t} value must be a non-negative integer`)
    const n = Number(raw)
    if (!Number.isSafeInteger(n) || n < 0 || n > 0xffffffff) throw new SourceError(`${t} value must be in 0..4294967295`)
    out = tagBytes(t === "unsigned" ? 2 : 9, uintBytes(n))
  } else if (t === "signed") {
    if (!/^-?\d+$/.test(raw)) throw new SourceError("signed value must be an integer")
    const n = Number(raw)
    if (!Number.isSafeInteger(n) || n < -2147483648 || n > 2147483647) throw new SourceError("signed value must be in -2147483648..2147483647")
    const content: number[] = []
    if (n >= 0) {
      let v = n
      do {
        content.unshift(v & 0xff)
        v = Math.floor(v / 256)
      } while (v > 0)
      if (content[0] & 0x80) content.unshift(0x00)
    } else {
      let v = n
      while (v < -128) {
        content.unshift(v & 0xff)
        v = Math.floor(v / 256)
      }
      content.unshift(v & 0xff)
      if ((content[0] & 0x80) === 0) content.unshift(0xff)
    }
    out = tagBytes(3, content)
  } else if (t === "real" || t === "double") {
    if (raw === "" || !Number.isFinite(Number(raw))) throw new SourceError(`${t} value must be a finite number`)
    const dv = new DataView(new ArrayBuffer(t === "real" ? 4 : 8))
    if (t === "real") dv.setFloat32(0, Number(raw), false)
    else dv.setFloat64(0, Number(raw), false)
    out = tagBytes(t === "real" ? 4 : 5, Array.from(new Uint8Array(dv.buffer)))
  } else if (t === "octet-string") {
    out = tagBytes(6, parseHex(raw, "octet-string value"))
  } else if (t === "character-string") {
    const bytes = Array.from(Buffer.from(value, "utf8"))
    out = tagBytes(7, [0x00, ...bytes])
  } else if (t === "object-id") {
    if (!/^\d+$/.test(raw)) throw new SourceError("object-id value must be a decimal object identifier (see encode_object_id)")
    const n = Number(raw)
    if (!Number.isSafeInteger(n) || n < 0 || n > 0xffffffff) throw new SourceError("object-id value must be in 0..4294967295")
    out = tagBytes(12, [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff])
  } else {
    throw new SourceError("type must be one of: null, boolean, unsigned, signed, real, double, octet-string, character-string, enumerated, object-id")
  }
  return ["BACnet — encoded value", `Type: ${t}`, `Hex: ${toHex(out)}`].join("\n")
}

export function buildWhoIs(lowLimit?: number, highLimit?: number): string {
  const hasLow = lowLimit !== undefined
  const hasHigh = highLimit !== undefined
  if (hasLow !== hasHigh) throw new SourceError("provide both low_limit and high_limit, or neither for a global Who-Is")
  let apdu = [0x10, 0x08]
  if (hasLow && hasHigh) {
    checkInt(lowLimit as number, 0, 4194303, "low_limit")
    checkInt(highLimit as number, 0, 4194303, "high_limit")
    if ((lowLimit as number) > (highLimit as number)) throw new SourceError("low_limit must not be greater than high_limit")
    apdu = [...apdu, ...tagBytes(0, uintBytes(lowLimit as number), true), ...tagBytes(1, uintBytes(highLimit as number), true)]
  }
  const npdu = [0x01, 0x20, 0xff, 0xff, 0x00, 0xff]
  const body = [...npdu, ...apdu]
  const frame = [0x81, 0x0b, (body.length + 4) >> 8, (body.length + 4) & 0xff, ...body]
  return [
    "BACnet/IP — Who-Is",
    hasLow ? `Device range: ${lowLimit}..${highLimit}` : "Device range: global broadcast",
    `Frame (hex): ${toHex(frame)}`,
  ].join("\n")
}
const PROPERTY_IDS: Record<string, number> = {
  "active-text": 4,
  "alarm-value": 6,
  "application-software-version": 12,
  "cov-increment": 22,
  "deadband": 25,
  "description": 28,
  "device-address-binding": 30,
  "event-state": 36,
  "firmware-revision": 44,
  "high-limit": 45,
  "inactive-text": 46,
  "limit-enable": 52,
  "low-limit": 59,
  "max-apdu-length-accepted": 62,
  "max-pres-value": 65,
  "min-pres-value": 69,
  "model-name": 70,
  "notify-type": 72,
  "object-identifier": 75,
  "object-list": 76,
  "object-name": 77,
  "object-type": 79,
  "out-of-service": 81,
  "polarity": 84,
  "present-value": 85,
  "priority-array": 87,
  "protocol-version": 98,
  "reliability": 103,
  "relinquish-default": 104,
  "resolution": 106,
  "status-flags": 111,
  "system-status": 112,
  "time-delay": 113,
  "units": 117,
  "vendor-identifier": 120,
  "vendor-name": 121,
}

function propertyIdFrom(input: string): number {
  const raw = input.trim().toLowerCase().replace(/_/g, "-")
  if (/^\d+$/.test(raw)) {
    const n = Number(raw)
    if (!Number.isSafeInteger(n) || n < 0 || n > 4194303) throw new SourceError("property identifier must be 0..4194303")
    return n
  }
  const id = PROPERTY_IDS[raw]
  if (id === undefined) throw new SourceError(`unknown property "${input}"; use a name such as present-value or a number`)
  return id
}

function objectTypeNumber(input: string): number {
  const key = input.trim().toLowerCase().replace(/_/g, "-")
  if (/^\d+$/.test(key)) {
    const n = Number(key)
    checkInt(n, 0, 1023, "object type")
    return n
  }
  const n = OBJECT_TYPE_NUMBERS[key]
  if (n === undefined) throw new SourceError(`unknown object type "${input}"; use a name such as analog-input or device, or a number 0..1023`)
  return n
}

function objectIdBytes(objectType: string, instance: number): number[] {
  const n = objectTypeNumber(objectType) * 4194304 + checkInt(instance, 0, 4194303, "instance")
  return [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff]
}

function appHex(type: string, value: string): number[] {
  const out = encodeValue(type, value)
  const m = /Hex: (.*)/.exec(out)
  if (!m) throw new SourceError("failed to encode application value")
  return parseHex(m[1], "value")
}

function wrapIp(apdu: number[], broadcast = false): number[] {
  const npdu = [0x01, broadcast ? 0x00 : 0x04]
  const body = [...npdu, ...apdu]
  return [0x81, broadcast ? 0x0b : 0x0a, (body.length + 4) >> 8, (body.length + 4) & 0xff, ...body]
}

function uint32Bytes(n: number): number[] {
  return [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff]
}

export function buildIAm(deviceInstance: number, maxApdu = 1024, segmentation = 0, vendorId = 0): string {
  checkInt(deviceInstance, 0, 4194303, "device_instance")
  if (!MAX_APDU.includes(maxApdu)) throw new SourceError(`max_apdu must be one of: ${MAX_APDU.join(", ")}`)
  checkInt(segmentation, 0, 3, "segmentation")
  checkInt(vendorId, 0, 65535, "vendor_id")
  const apdu = [0x10, 0x00, ...appHex("object-id", String(8 * 4194304 + deviceInstance)), ...appHex("unsigned", String(maxApdu)), ...appHex("enumerated", String(segmentation)), ...appHex("unsigned", String(vendorId))]
  const frame = wrapIp(apdu, true)
  return [
    "BACnet/IP — I-Am",
    `Device instance: ${deviceInstance}`,
    `Max APDU: ${maxApdu}`,
    `Segmentation: ${MAX_SEGMENTS[segmentation] === "unspecified" ? "unspecified" : MAX_SEGMENTS[segmentation]}`,
    `Vendor id: ${vendorId}`,
    `Frame (hex): ${toHex(frame)}`,
  ].join("\n")
}

export function buildReadProperty(objectType: string, instance: number, property: string, arrayIndex?: number, invokeId = 1): string {
  checkInt(invokeId, 0, 255, "invoke_id")
  const propId = propertyIdFrom(property)
  if (arrayIndex !== undefined) checkInt(arrayIndex, 0, 4294967295, "array_index")
  const apdu = [0x00, 0x05, invokeId, 0x0c, ...tagBytes(0, objectIdBytes(objectType, instance), true), ...tagBytes(1, uintBytes(propId), true)]
  if (arrayIndex !== undefined) apdu.push(...tagBytes(2, uintBytes(arrayIndex), true))
  const frame = wrapIp(apdu)
  return [
    "BACnet/IP — ReadProperty request",
    `Object: ${OBJECT_TYPES[objectTypeNumber(objectType)] ?? objectType} instance ${instance}`,
    `Property: ${property} (${propId})`,
    arrayIndex !== undefined ? `Array index: ${arrayIndex}` : "Array index: none",
    `Invoke id: ${invokeId}`,
    `Service: readProperty (12)`,
    `Frame (hex): ${toHex(frame)}`,
  ].join("\n")
}

export function buildReadPropertyMultiple(objectType: string, instance: number, properties: string[], invokeId = 1): string {
  checkInt(invokeId, 0, 255, "invoke_id")
  if (!Array.isArray(properties) || properties.length === 0) throw new SourceError("properties must be a non-empty array")
  if (properties.length > 64) throw new SourceError("properties must contain at most 64 entries")
  const ids = properties.map(propertyIdFrom)
  const apdu = [0x00, 0x05, invokeId, 0x0e, ...tagBytes(0, objectIdBytes(objectType, instance), true), 0x1e]
  for (const id of ids) apdu.push(...tagBytes(0, uintBytes(id), true))
  apdu.push(0x1f)
  const frame = wrapIp(apdu)
  return [
    "BACnet/IP — ReadPropertyMultiple request",
    `Object: ${OBJECT_TYPES[objectTypeNumber(objectType)] ?? objectType} instance ${instance}`,
    `Properties (${ids.length}): ${properties.map((p, i) => `${p} (${ids[i]})`).join(", ")}`,
    `Invoke id: ${invokeId}`,
    `Service: readPropertyMultiple (14)`,
    `Frame (hex): ${toHex(frame)}`,
  ].join("\n")
}

export function buildWriteProperty(objectType: string, instance: number, property: string, valueType: string, value: string, priority?: number, invokeId = 1): string {
  checkInt(invokeId, 0, 255, "invoke_id")
  const propId = propertyIdFrom(property)
  if (priority !== undefined) checkInt(priority, 1, 16, "priority")
  const encoded = appHex(valueType, value)
  const apdu = [0x00, 0x05, invokeId, 0x0f, ...tagBytes(0, objectIdBytes(objectType, instance), true), ...tagBytes(1, uintBytes(propId), true), 0x3e, ...encoded, 0x3f]
  if (priority !== undefined) apdu.push(...tagBytes(4, [priority], true))
  const frame = wrapIp(apdu)
  return [
    "BACnet/IP — WriteProperty request",
    `Object: ${OBJECT_TYPES[objectTypeNumber(objectType)] ?? objectType} instance ${instance}`,
    `Property: ${property} (${propId})`,
    `Value: ${valueType} ${value}`,
    priority !== undefined ? `Priority: ${priority}` : "Priority: none",
    `Invoke id: ${invokeId}`,
    `Service: writeProperty (15)`,
    `Frame (hex): ${toHex(frame)}`,
  ].join("\n")
}

export function buildSubscribeCov(processId: number, objectType: string, instance: number, confirmed = true, lifetime = 300, invokeId = 1): string {
  checkInt(processId, 0, 4294967295, "process_id")
  checkInt(lifetime, 0, 4294967295, "lifetime")
  checkInt(invokeId, 0, 255, "invoke_id")
  const subscribe = lifetime > 0
  const apdu = [0x00, 0x05, invokeId, 0x05, ...tagBytes(0, uint32Bytes(processId), true), ...tagBytes(1, objectIdBytes(objectType, instance), true)]
  if (subscribe) {
    apdu.push(...tagBytes(2, [confirmed ? 1 : 0], true))
    apdu.push(...tagBytes(3, uintBytes(lifetime), true))
  }
  const frame = wrapIp(apdu)
  return [
    "BACnet/IP — SubscribeCOV request",
    `${subscribe ? "Subscribe: yes" : "Unsubscribe: yes"}`,
    `Process id: ${processId}`,
    `Object: ${OBJECT_TYPES[objectTypeNumber(objectType)] ?? objectType} instance ${instance}`,
    subscribe ? `Issue confirmed notifications: ${confirmed ? "yes" : "no"}` : "Issue confirmed notifications: (unsubscribe)",
    subscribe ? `Lifetime: ${lifetime} s` : "Lifetime: (unsubscribe)",
    `Invoke id: ${invokeId}`,
    `Service: subscribeCOV (5)`,
    `Frame (hex): ${toHex(frame)}`,
  ].join("\n")
}

export function encodeBacnetTime(hour: number, minute: number, second: number, hundredths = 0): string {
  checkInt(hour, 0, 23, "hour")
  checkInt(minute, 0, 59, "minute")
  checkInt(second, 0, 59, "second")
  checkInt(hundredths, 0, 99, "hundredths")
  const out = tagBytes(11, [hour, minute, second, hundredths])
  return ["BACnet — encoded time", `Time: ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}`, `Hex: ${toHex(out)}`].join("\n")
}

export function decodeBacnetTime(data: string): string {
  const b = parseHex(data, "data")
  const t = readTag(b, 0)
  if (t.context || t.tag !== 11) throw new SourceError("expected an application-tagged time (tag 11)")
  if (t.len !== 4) throw new SourceError("BACnet time needs 4 bytes (hour, minute, second, hundredths)")
  if (t.next + 4 > b.length) throw new SourceError("BACnet time is truncated")
  const [h, m, s, hs] = b.slice(t.next, t.next + 4)
  if (h > 23 || m > 59 || s > 59 || hs > 99) throw new SourceError("BACnet time field is out of range")
  return [
    "BACnet — time",
    `Time: ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(hs).padStart(2, "0")}`,
    `Hour: ${h}, minute: ${m}, second: ${s}, hundredths: ${hs}`,
    `Hex: ${toHex(b.slice(t.next, t.next + 4))}`,
  ].join("\n")
}

const WEEKDAYS: Record<number, string> = { 1: "Monday", 2: "Tuesday", 3: "Wednesday", 4: "Thursday", 5: "Friday", 6: "Saturday", 7: "Sunday", 255: "unspecified" }

export function encodeBacnetDate(year: number, month: number, day: number, dayOfWeek = 255): string {
  checkInt(year, 1900, 2155, "year")
  checkInt(month, 1, 12, "month")
  checkInt(day, 1, 31, "day")
  if (dayOfWeek !== 255) checkInt(dayOfWeek, 1, 7, "day_of_week")
  const out = tagBytes(10, [year - 1900, month, day, dayOfWeek])
  return [
    "BACnet — encoded date",
    `Date: ${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    `Day of week: ${WEEKDAYS[dayOfWeek]}`,
    `Hex: ${toHex(out)}`,
  ].join("\n")
}

export function decodeBacnetDate(data: string): string {
  const b = parseHex(data, "data")
  const t = readTag(b, 0)
  if (t.context || t.tag !== 10) throw new SourceError("expected an application-tagged date (tag 10)")
  if (t.len !== 4) throw new SourceError("BACnet date needs 4 bytes (year, month, day, day of week)")
  if (t.next + 4 > b.length) throw new SourceError("BACnet date is truncated")
  const [y, m, d, w] = b.slice(t.next, t.next + 4)
  if (m < 1 || m > 12 || d < 1 || d > 31) throw new SourceError("BACnet date field is out of range")
  const year = 1900 + y
  return [
    "BACnet — date",
    `Date: ${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
    `Day of week: ${WEEKDAYS[w] ?? `unknown (${w})`}`,
    `Hex: ${toHex(b.slice(t.next, t.next + 4))}`,
  ].join("\n")
}

export function encodeBitString(bits: string): string {
  if (typeof bits !== "string" || !/^[01]*$/.test(bits)) throw new SourceError("bits must be a string of 0 and 1 characters")
  if (bits.length > 512) throw new SourceError("bits must have at most 512 bits")
  const unused = (8 - (bits.length % 8)) % 8
  const bytes: number[] = [unused]
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0
    for (let j = 0; j < 8; j++) if (i + j < bits.length && bits[i + j] === "1") byte |= 1 << (7 - j)
    bytes.push(byte)
  }
  const out = tagBytes(8, bytes)
  return ["BACnet — bit string", `Bits: ${bits || "(empty)"}`, `Unused bits: ${unused}`, `Hex: ${toHex(out)}`].join("\n")
}

export function decodeApdu(apdu: string): string {
  const b = parseHex(apdu, "apdu")
  if (b.length < 2) throw new SourceError("APDU needs at least 2 bytes")
  const first = b[0]
  const type = first >> 4
  const flags = first & 0x0f
  const lines = ["BACnet — APDU", `PDU type: ${APDU_TYPES[type] ?? "Unknown"} (${type})`, `Header flags: 0x${flags.toString(16).toUpperCase()}`]
  if (type === 0) {
    if (b.length < 4) throw new SourceError("confirmed request APDU needs at least 4 bytes")
    const maxSeg = (b[1] >> 4) & 0x07
    const maxApduIdx = b[1] & 0x0f
    lines.push(`Max segments: ${MAX_SEGMENTS[maxSeg] ?? "unknown"}`, `Max APDU: ${MAX_APDU[maxApduIdx] ?? "unknown"}`, `Invoke id: ${b[2]}`, `Service: ${CONFIRMED_SERVICES[b[3]] ?? "unknown"} (${b[3]})`)
  } else if (type === 1) {
    lines.push(`Service: ${UNCONFIRMED_SERVICES[b[1]] ?? "unknown"} (${b[1]})`)
  } else if (type === 2) {
    if (b.length < 3) throw new SourceError("SimpleACK APDU needs at least 3 bytes")
    lines.push(`Invoke id: ${b[1]}`, `Service: ${CONFIRMED_SERVICES[b[2]] ?? "unknown"} (${b[2]})`)
  } else if (type === 5 || type === 6) {
    if (b.length < 3) throw new SourceError("Error or Reject APDU needs at least 3 bytes")
    lines.push(`Invoke id: ${b[1]}`, `Code: ${b[2]}`)
  } else {
    lines.push(`Payload: ${toHex(b.slice(1))}`)
  }
  return lines.join("\n")
}

export function decodeNpdu(npdu: string): string {
  const b = parseHex(npdu, "npdu")
  if (b.length < 2) throw new SourceError("NPDU needs at least 2 bytes")
  const version = b[0]
  const control = b[1]
  let pos = 2
  const lines = [
    "BACnet — NPDU",
    `Version: ${version}`,
    `Control: 0x${control.toString(16).padStart(2, "0").toUpperCase()}`,
    `Network layer message: ${control & 0x80 ? "yes" : "no"}`,
    `Destination present: ${control & 0x20 ? "yes" : "no"}`,
    `Source present: ${control & 0x08 ? "yes" : "no"}`,
    `Expecting reply: ${control & 0x04 ? "yes" : "no"}`,
    `Priority: ${control & 0x03}`,
  ]
  if (control & 0x20) {
    const dnet = u16(b, pos, "destination network")
    pos += 2
    if (pos >= b.length) throw new SourceError("NPDU is truncated before destination length")
    const dlen = b[pos++]
    if (pos + dlen + 1 > b.length) throw new SourceError("NPDU is truncated in destination address or hop count")
    const dadr = b.slice(pos, pos + dlen)
    pos += dlen
    const hop = b[pos++]
    lines.push(`Destination network: ${dnet === 0xffff ? "65535 (global broadcast)" : dnet}`)
    if (dlen > 0) lines.push(`Destination address: ${dlen === 1 ? String(dadr[0]) : toHex(dadr)}`)
    lines.push(`Hop count: ${hop}`)
  }
  if (control & 0x08) {
    const snet = u16(b, pos, "source network")
    pos += 2
    if (pos >= b.length) throw new SourceError("NPDU is truncated before source length")
    const slen = b[pos++]
    if (pos + slen > b.length) throw new SourceError("NPDU is truncated in source address")
    const sadr = b.slice(pos, pos + slen)
    pos += slen
    lines.push(`Source network: ${snet}`, `Source address: ${slen === 1 ? String(sadr[0]) : toHex(sadr)}`)
  }
  const rest = b.slice(pos)
  lines.push(`APDU: ${rest.length ? toHex(rest) : "(none)"}`)
  return lines.join("\n")
}

export function propertyIdLookup(property: string): string {
  const id = propertyIdFrom(property)
  const name = Object.keys(PROPERTY_IDS).find((k) => PROPERTY_IDS[k] === id)
  return [
    "BACnet — property identifier",
    `Property: ${name ?? "unknown"} (${id})`,
    `Hex: 0x${id.toString(16).toUpperCase().padStart(2, "0")}`,
    `Unsigned tag bytes: ${toHex(tagBytes(2, uintBytes(id)))}`,
  ].join("\n")
}

export function objectTypeLookup(query: string): string {
  const n = objectTypeNumber(query)
  const name = OBJECT_TYPES[n]
  return [
    "BACnet — object type",
    `Object type: ${name ?? "unknown"} (${n})`,
    `Object id with instance 1: ${n * 4194304 + 1}`,
    `Hex: 0x${(n * 4194304 + 1).toString(16).toUpperCase().padStart(8, "0")}`,
  ].join("\n")
}

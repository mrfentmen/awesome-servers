/**
 * mqtt-mcp — offline toolkit (MQTT 3.1.1 protocol). No network, no API key, no environment variables.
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

function utf8(s: string): number[] {
  return Array.from(Buffer.from(s, "utf8"))
}

function mqttString(s: string): number[] {
  const b = utf8(s)
  if (b.length > 65535) throw new SourceError("string is too long for an MQTT UTF-8 field (max 65535 bytes)")
  return [(b.length >> 8) & 0xff, b.length & 0xff, ...b]
}

function encodeVarint(n: number): number[] {
  checkInt(n, 0, 268435455, "remaining length")
  const out: number[] = []
  let v = n
  do {
    let b = v % 128
    v = Math.floor(v / 128)
    if (v > 0) b |= 0x80
    out.push(b)
  } while (v > 0)
  return out
}

function decodeVarint(bytes: number[], start: number): { value: number; next: number } {
  let mult = 1
  let value = 0
  let pos = start
  for (let count = 0; count < 4; count++) {
    if (pos >= bytes.length) throw new SourceError("packet is truncated in the remaining length field")
    const b = bytes[pos++]
    value += (b & 0x7f) * mult
    if ((b & 0x80) === 0) return { value, next: pos }
    mult *= 128
  }
  throw new SourceError("remaining length uses more than 4 bytes")
}

function packetBytes(fixedFirst: number, body: number[]): number[] {
  return [fixedFirst, ...encodeVarint(body.length), ...body]
}

const PACKET_NAMES: Record<number, string> = {
  1: "CONNECT",
  2: "CONNACK",
  3: "PUBLISH",
  4: "PUBACK",
  5: "PUBREC",
  6: "PUBREL",
  7: "PUBCOMP",
  8: "SUBSCRIBE",
  9: "SUBACK",
  10: "UNSUBSCRIBE",
  11: "UNSUBACK",
  12: "PINGREQ",
  13: "PINGRESP",
  14: "DISCONNECT",
}

const CONNACK_CODES: Record<number, string> = {
  0: "Connection accepted",
  1: "Unacceptable protocol version",
  2: "Identifier rejected",
  3: "Server unavailable",
  4: "Bad username or password",
  5: "Not authorized",
}

const SUBACK_CODES: Record<number, string> = {
  0: "Granted QoS 0",
  1: "Granted QoS 1",
  2: "Granted QoS 2",
  128: "Failure",
}

function checkTopic(topic: string, label: string): string {
  if (!topic) throw new SourceError(`${label} must not be empty`)
  if (topic.length > 65535) throw new SourceError(`${label} is too long`)
  return topic
}

function checkTopicFilter(filter: string): string {
  if (!filter) throw new SourceError("topic filter must not be empty")
  const parts = filter.split("/")
  parts.forEach((part, i) => {
    if (part.includes("#") && (part !== "#" || i !== parts.length - 1)) throw new SourceError(`invalid topic filter "${filter}": # must be the whole last level`)
    if (part.includes("+") && part !== "+") throw new SourceError(`invalid topic filter "${filter}": + must be a whole level`)
  })
  return filter
}

function preview(bytes: number[]): string {
  if (bytes.length === 0) return "(empty)"
  const text = Buffer.from(bytes).toString("utf8")
  const printable = [...text].every((ch) => {
    const c = ch.codePointAt(0) ?? 0
    return c === 9 || c === 10 || c === 13 || (c >= 32 && c !== 127)
  })
  if (printable && bytes.length <= 500) return text
  const head = toHex(bytes.slice(0, 64))
  return `hex (${bytes.length} bytes): ${head}${bytes.length > 64 ? " …" : ""}`
}

function cursorOf(p: number[]) {
  let pos = 0
  return {
    u8(): number {
      if (pos >= p.length) throw new SourceError("packet is truncated")
      return p[pos++]
    },
    u16(): number {
      const hi = this.u8()
      return (hi << 8) | this.u8()
    },
    bytes(n: number): number[] {
      if (pos + n > p.length) throw new SourceError("packet is truncated")
      const out = p.slice(pos, pos + n)
      pos += n
      return out
    },
    str(): string {
      const n = this.u16()
      return Buffer.from(this.bytes(n)).toString("utf8")
    },
    rest(): number[] {
      const out = p.slice(pos)
      pos = p.length
      return out
    },
    get left(): number {
      return p.length - pos
    },
  }
}

export function encodeConnect(
  clientId: string,
  cleanSession = true,
  keepalive = 60,
  username?: string,
  password?: string,
  willTopic?: string,
  willMessage?: string,
  willQos = 0,
  willRetain = false
): string {
  checkTopic(clientId, "client_id")
  checkInt(keepalive, 0, 65535, "keepalive")
  checkInt(willQos, 0, 2, "will_qos")
  const hasWill = willTopic !== undefined && willTopic !== ""
  if (hasWill) checkTopic(willTopic as string, "will_topic")
  let flags = 0
  if (cleanSession) flags |= 0x02
  if (hasWill) {
    flags |= 0x04 | ((willQos & 0x03) << 3)
    if (willRetain) flags |= 0x20
  }
  if (username !== undefined) flags |= 0x80
  if (password !== undefined) flags |= 0x40
  const body = [
    ...mqttString("MQTT"),
    0x04,
    flags,
    (keepalive >> 8) & 0xff,
    keepalive & 0xff,
    ...mqttString(clientId),
  ]
  if (hasWill) body.push(...mqttString(willTopic as string), ...mqttString(willMessage ?? ""))
  if (username !== undefined) body.push(...mqttString(username))
  if (password !== undefined) body.push(...mqttString(password))
  const packet = packetBytes(0x10, body)
  const lines = [
    "MQTT — CONNECT packet",
    `Protocol: MQTT 3.1.1 (level 4)`,
    `Client id: ${clientId}`,
    `Clean session: ${cleanSession ? "yes" : "no"}`,
    `Keepalive: ${keepalive}s`,
  ]
  if (hasWill) lines.push(`Will: topic ${willTopic}, QoS ${willQos}, retain ${willRetain ? "yes" : "no"}`)
  if (username !== undefined) lines.push(`Username: ${username}`)
  lines.push(`Password: ${password !== undefined ? `set (${utf8(password).length} bytes)` : "no"}`)
  lines.push(`Packet (hex): ${toHex(packet)}`)
  return lines.join("\n")
}

export function encodePublish(topic: string, payload = "", qos = 0, retain = false, dup = false, packetId = 1): string {
  checkTopic(topic, "topic")
  if (topic.includes("+") || topic.includes("#")) throw new SourceError("publish topic must not contain wildcards (+ or #)")
  checkInt(qos, 0, 2, "qos")
  const body = [...mqttString(topic)]
  if (qos > 0) {
    checkInt(packetId, 1, 65535, "packet_id")
    body.push((packetId >> 8) & 0xff, packetId & 0xff)
  }
  const data = utf8(payload)
  body.push(...data)
  const first = 0x30 | (dup ? 0x08 : 0) | (qos << 1) | (retain ? 0x01 : 0)
  const packet = packetBytes(first, body)
  const lines = [
    "MQTT — PUBLISH packet",
    `Topic: ${topic}`,
    `QoS: ${qos}`,
    `Retain: ${retain ? "yes" : "no"}`,
    `Dup: ${dup ? "yes" : "no"}`,
  ]
  if (qos > 0) lines.push(`Packet id: ${packetId}`)
  lines.push(`Payload: ${preview(data)}`)
  lines.push(`Packet (hex): ${toHex(packet)}`)
  return lines.join("\n")
}

export function encodeSubscribe(topics: string[], qos = 0, packetId = 1): string {
  if (!Array.isArray(topics) || topics.length === 0) throw new SourceError("topics must contain at least one topic filter")
  checkInt(qos, 0, 2, "qos")
  checkInt(packetId, 1, 65535, "packet_id")
  const body = [(packetId >> 8) & 0xff, packetId & 0xff]
  for (const t of topics) body.push(...mqttString(checkTopicFilter(t)), qos)
  const packet = packetBytes(0x82, body)
  return [
    "MQTT — SUBSCRIBE packet",
    `Packet id: ${packetId}`,
    `Topics: ${topics.join(", ")}`,
    `QoS: ${qos}`,
    `Packet (hex): ${toHex(packet)}`,
  ].join("\n")
}

export function encodeUnsubscribe(topics: string[], packetId = 1): string {
  if (!Array.isArray(topics) || topics.length === 0) throw new SourceError("topics must contain at least one topic filter")
  checkInt(packetId, 1, 65535, "packet_id")
  const body = [(packetId >> 8) & 0xff, packetId & 0xff]
  for (const t of topics) body.push(...mqttString(checkTopicFilter(t)))
  const packet = packetBytes(0xa2, body)
  return [
    "MQTT — UNSUBSCRIBE packet",
    `Packet id: ${packetId}`,
    `Topics: ${topics.join(", ")}`,
    `Packet (hex): ${toHex(packet)}`,
  ].join("\n")
}

export function encodeAck(type: string, packetId = 1): string {
  const firsts: Record<string, number> = { puback: 0x40, pubrec: 0x50, pubrel: 0x62, pubcomp: 0x70 }
  const first = firsts[type]
  if (first === undefined) throw new SourceError("type must be one of: puback, pubrec, pubrel, pubcomp")
  checkInt(packetId, 1, 65535, "packet_id")
  const packet = [first, 0x02, (packetId >> 8) & 0xff, packetId & 0xff]
  return [
    `MQTT — ${type.toUpperCase()} packet`,
    `Packet id: ${packetId}`,
    `Packet (hex): ${toHex(packet)}`,
  ].join("\n")
}

export function parsePacket(input: string): string {
  const bytes = parseHex(input, "packet")
  if (bytes.length < 2) throw new SourceError("packet is too short (needs at least 2 bytes)")
  const first = bytes[0]
  const type = first >> 4
  const flags = first & 0x0f
  if (type < 1 || type > 14) throw new SourceError(`unknown MQTT packet type ${type}`)
  const rl = decodeVarint(bytes, 1)
  const end = rl.next + rl.value
  if (end > bytes.length) throw new SourceError(`truncated packet: remaining length ${rl.value} but only ${bytes.length - rl.next} byte(s) follow`)
  const p = bytes.slice(rl.next, end)
  const flagText = type === 3 ? `DUP=${(flags >> 3) & 1} QoS=${(flags >> 1) & 3} RETAIN=${flags & 1}` : `0x${flags.toString(16).toUpperCase()}`
  const lines = ["MQTT — parsed packet", `Type: ${PACKET_NAMES[type]} (${type})`, `Flags: ${flagText}`, `Remaining length: ${rl.value}`]
  if (end < bytes.length) lines.push(`Warning: ${bytes.length - end} trailing byte(s) after the packet`)

  if (type === 1) {
    const c = cursorOf(p)
    const proto = c.str()
    const level = c.u8()
    const cf = c.u8()
    const keepalive = c.u16()
    lines.push(`Protocol: ${proto}`, `Protocol level: ${level}`, `Connect flags: 0x${cf.toString(16).padStart(2, "0").toUpperCase()}`)
    lines.push(`Clean session: ${cf & 0x02 ? "yes" : "no"}`)
    lines.push(`Keepalive: ${keepalive}s`)
    if (cf & 0x01) lines.push("Warning: reserved connect flag bit is set")
    const clientId = c.str()
    lines.push(`Client id: ${clientId || "(empty)"}`)
    if (cf & 0x04) {
      const willTopic = c.str()
      const willMessage = c.bytes(c.u16())
      lines.push(`Will topic: ${willTopic}`, `Will QoS: ${(cf >> 3) & 3}`, `Will retain: ${cf & 0x20 ? "yes" : "no"}`, `Will message: ${preview(willMessage)}`)
    }
    if (cf & 0x80) lines.push(`Username: ${c.str() || "(empty)"}`)
    if (cf & 0x40) lines.push(`Password: set (${c.bytes(c.u16()).length} bytes)`)
    if (c.left > 0) lines.push(`Warning: ${c.left} unused byte(s)`)
  } else if (type === 2) {
    const c = cursorOf(p)
    const ack = c.u8()
    const code = c.u8()
    lines.push(`Session present: ${ack & 0x01 ? "yes" : "no"}`)
    lines.push(`Return code: ${code} — ${CONNACK_CODES[code] ?? "Unknown return code"}`)
    if (c.left > 0) lines.push(`Warning: ${c.left} unused byte(s)`)
  } else if (type === 3) {
    const c = cursorOf(p)
    const topic = c.str()
    const qos = (flags >> 1) & 3
    if (qos === 3) throw new SourceError("PUBLISH QoS 3 is invalid")
    const retain = (flags & 1) === 1
    const dup = (flags & 8) === 8
    lines.push(`Topic: ${topic}`, `QoS: ${qos}`, `Retain: ${retain ? "yes" : "no"}`, `Dup: ${dup ? "yes" : "no"}`)
    if (qos > 0) lines.push(`Packet id: ${c.u16()}`)
    lines.push(`Payload: ${preview(c.rest())}`)
  } else if (type === 4 || type === 5 || type === 6 || type === 7 || type === 11) {
    const c = cursorOf(p)
    lines.push(`Packet id: ${c.u16()}`)
    if (c.left > 0) lines.push(`Warning: ${c.left} unused byte(s)`)
  } else if (type === 8) {
    const c = cursorOf(p)
    lines.push(`Packet id: ${c.u16()}`)
    while (c.left > 0) {
      const filter = c.str()
      const q = c.u8() & 0x03
      lines.push(`Topic filter: ${filter} (QoS ${q})`)
    }
  } else if (type === 9) {
    const c = cursorOf(p)
    lines.push(`Packet id: ${c.u16()}`)
    while (c.left > 0) {
      const code = c.u8()
      lines.push(`Return code: ${code} — ${SUBACK_CODES[code] ?? "Unknown return code"}`)
    }
  } else if (type === 10) {
    const c = cursorOf(p)
    lines.push(`Packet id: ${c.u16()}`)
    while (c.left > 0) lines.push(`Topic filter: ${c.str()}`)
  } else if (p.length > 0) {
    lines.push(`Warning: ${PACKET_NAMES[type]} should have an empty body`)
  }
  return lines.join("\n")
}

export function topicMatch(filter: string, topic: string): string {
  checkTopicFilter(filter)
  if (!topic) throw new SourceError("topic must not be empty")
  let matched: boolean
  if (topic.startsWith("$") && (filter.startsWith("#") || filter.startsWith("+"))) {
    matched = false
  } else {
    const f = filter.split("/")
    const t = topic.split("/")
    matched = true
    for (let i = 0; i < f.length; i++) {
      if (f[i] === "#") break
      if (i >= t.length || (f[i] !== "+" && f[i] !== t[i])) {
        matched = false
        break
      }
    }
    if (matched && !f.includes("#") && f.length !== t.length) matched = false
  }
  return [`MQTT — topic filter match`, `Filter: ${filter}`, `Topic: ${topic}`, `Match: ${matched ? "yes" : "no"}`].join("\n")
}
function topicMatchesFilter(filter: string, topic: string): boolean {
  if (topic.startsWith("$") && (filter.startsWith("#") || filter.startsWith("+"))) return false
  const f = filter.split("/")
  const t = topic.split("/")
  for (let i = 0; i < f.length; i++) {
    if (f[i] === "#") return true
    if (i >= t.length || (f[i] !== "+" && f[i] !== t[i])) return false
  }
  return f.length === t.length
}

export function topicValidate(input: string, kind = "filter"): string {
  if (kind !== "name" && kind !== "filter") throw new SourceError('kind must be "name" or "filter"')
  const reasons: string[] = []
  if (!input) reasons.push("topic must not be empty")
  if (Buffer.byteLength(input, "utf8") > 65535) reasons.push("topic is longer than 65535 UTF-8 bytes")
  if (input.includes("\u0000")) reasons.push("topic must not contain a null character")
  const levels = input ? input.split("/") : []
  if (input) {
    if (kind === "name") {
      if (input.includes("+") || input.includes("#")) reasons.push("topic names must not contain + or # wildcards")
    } else {
      levels.forEach((part, i) => {
        if (part.includes("#") && (part !== "#" || i !== levels.length - 1)) reasons.push("# must be the whole last level")
        if (part.includes("+") && part !== "+") reasons.push("+ must be a whole level")
      })
      if (input.startsWith("$") && (levels[0] === "#" || levels[0] === "+")) reasons.push("a leading wildcard does not match topics that start with $")
    }
  }
  const unique = [...new Set(reasons)]
  const lines = ["MQTT — topic validation", `Input: ${input || "(empty)"}`, `Kind: ${kind}`, `Levels: ${levels.length}`, `Valid: ${unique.length === 0 ? "yes" : "no"}`]
  for (const r of unique) lines.push(`Reason: ${r}`)
  if (unique.length === 0 && kind === "filter") {
    const wild = levels.includes("#") ? "multi-level #" : levels.includes("+") ? "single-level +" : "none"
    lines.push(`Wildcards: ${wild}`)
  }
  return lines.join("\n")
}

export function matchingSubscriptions(topic: string, filters: string[]): string {
  if (!topic) throw new SourceError("topic must not be empty")
  if (!Array.isArray(filters) || filters.length === 0) throw new SourceError("filters must be a non-empty array")
  const matched: string[] = []
  const skipped: string[] = []
  for (const raw of filters) {
    const filter = checkTopicFilter(raw)
    if (topicMatchesFilter(filter, topic)) matched.push(filter)
    else skipped.push(filter)
  }
  const lines = ["MQTT — matching subscriptions", `Topic: ${topic}`, `Matching (${matched.length}):`]
  for (const m of matched) lines.push(`  ${m}`)
  if (skipped.length) {
    lines.push(`Not matching (${skipped.length}):`)
    for (const s of skipped) lines.push(`  ${s}`)
  }
  return lines.join("\n")
}

export function encodeControl(type: string): string {
  const map: Record<string, [string, number]> = {
    pingreq: ["PINGREQ", 0xc0],
    pingresp: ["PINGRESP", 0xd0],
    disconnect: ["DISCONNECT", 0xe0],
  }
  const entry = map[type]
  if (!entry) throw new SourceError(`type must be one of: ${Object.keys(map).join(", ")}`)
  const packet = [entry[1], 0x00]
  return ["MQTT — control packet", `Type: ${entry[0]}`, `Packet (hex): ${toHex(packet)}`].join("\n")
}

export function encodePublishBinary(topic: string, payloadHex: string, qos = 0, retain = false, dup = false, packetId = 1): string {
  checkTopic(topic, "topic")
  if (topic.includes("+") || topic.includes("#")) throw new SourceError("topic must not contain + or # wildcards")
  checkInt(qos, 0, 2, "qos")
  if (qos > 0) checkInt(packetId, 1, 65535, "packet_id")
  const payload = payloadHex.trim() ? parseHex(payloadHex, "payload_hex") : []
  const body = [...mqttString(topic)]
  if (qos > 0) body.push((packetId >> 8) & 0xff, packetId & 0xff)
  body.push(...payload)
  let first = 0x30 | (qos << 1)
  if (retain) first |= 1
  if (dup) first |= 8
  const packet = packetBytes(first, body)
  return [
    "MQTT — binary PUBLISH",
    `Topic: ${topic}`,
    `QoS: ${qos}`,
    `Retain: ${retain ? "yes" : "no"}`,
    `Dup: ${dup ? "yes" : "no"}`,
    `Payload bytes: ${payload.length}`,
    `Packet (hex): ${toHex(packet)}`,
  ].join("\n")
}

export function parsePacketStream(input: string): string {
  const bytes = parseHex(input, "stream")
  if (bytes.length === 0) throw new SourceError("stream must not be empty")
  const packets: Array<{ start: number; bytes: number[] }> = []
  let pos = 0
  while (pos < bytes.length) {
    if (pos + 2 > bytes.length) throw new SourceError(`truncated packet header at byte ${pos}`)
    const v = decodeVarint(bytes, pos + 1)
    const end = v.next + v.value
    if (end > bytes.length) throw new SourceError(`packet at byte ${pos} says ${v.value} body bytes, but the stream ends early`)
    packets.push({ start: pos, bytes: bytes.slice(pos, end) })
    pos = end
  }
  const lines = ["MQTT — packet stream", `Packets: ${packets.length}`]
  packets.forEach((p, i) => {
    lines.push(`--- Packet ${i + 1} at byte ${p.start} (${p.bytes.length} bytes) ---`)
    lines.push(parsePacket(toHex(p.bytes)))
  })
  return lines.join("\n")
}

export function decodeFixedHeader(input: string): string {
  const b = parseHex(input, "packet")
  if (b.length < 2) throw new SourceError("packet needs at least 2 bytes (fixed header)")
  const first = b[0]
  const type = first >> 4
  const flags = first & 0x0f
  const v = decodeVarint(b, 1)
  const lines = [
    "MQTT — fixed header",
    `First byte: 0x${first.toString(16).padStart(2, "0").toUpperCase()}`,
    `Type: ${PACKET_NAMES[type] ?? "UNKNOWN"} (${type})`,
  ]
  if (type === 3) {
    const qos = (flags >> 1) & 3
    lines.push(`Flags: 0x${flags.toString(16).toUpperCase()} (DUP ${flags & 8 ? "yes" : "no"}, QoS ${qos}, RETAIN ${flags & 1 ? "yes" : "no"})`)
  } else {
    lines.push(`Flags: 0x${flags.toString(16).toUpperCase()}`)
  }
  lines.push(`Remaining length: ${v.value} (${v.next - 1} byte${v.next - 1 === 1 ? "" : "s"})`)
  lines.push(`Total packet size: ${v.next + v.value} bytes (${b.length} bytes given)`)
  return lines.join("\n")
}

export function topicFilterOverlap(filterA: string, filterB: string): string {
  checkTopicFilter(filterA)
  checkTopicFilter(filterB)
  const wildFirst = (f: string): boolean => f.startsWith("#") || f.startsWith("+")
  let overlap = true
  if (wildFirst(filterA) !== wildFirst(filterB)) {
    const literal = wildFirst(filterA) ? filterB : filterA
    if (literal.startsWith("$")) overlap = false
  }
  if (overlap) {
    const a = filterA.split("/")
    const b = filterB.split("/")
    let i = 0
    while (true) {
      const la = a[i]
      const lb = b[i]
      if (la === "#" || lb === "#") break
      if (la === undefined || lb === undefined) {
        overlap = la === undefined && lb === undefined
        break
      }
      if (la !== "+" && lb !== "+" && la !== lb) {
        overlap = false
        break
      }
      i++
    }
  }
  return ["MQTT — topic filter overlap", `Filter A: ${filterA}`, `Filter B: ${filterB}`, `Overlap: ${overlap ? "yes" : "no"}`].join("\n")
}

export function encodeConnack(sessionPresent = false, returnCode = 0): string {
  checkInt(returnCode, 0, 5, "return_code")
  const ack = sessionPresent ? 1 : 0
  const packet = [0x20, 0x02, ack, returnCode]
  return [
    "MQTT — CONNACK packet",
    `Session present: ${sessionPresent ? "yes" : "no"}`,
    `Return code: ${returnCode} — ${CONNACK_CODES[returnCode]}`,
    `Packet (hex): ${toHex(packet)}`,
  ].join("\n")
}

export function encodeSuback(packetId: number, codes: number[]): string {
  checkInt(packetId, 1, 65535, "packet_id")
  if (!Array.isArray(codes) || codes.length === 0) throw new SourceError("codes must be a non-empty array (0, 1, 2 or 128)")
  for (const c of codes) if (![0, 1, 2, 128].includes(c)) throw new SourceError("each code must be 0, 1, 2 or 128")
  const packet = packetBytes(0x90, [(packetId >> 8) & 0xff, packetId & 0xff, ...codes])
  const lines = ["MQTT — SUBACK packet", `Packet id: ${packetId}`, `Return codes (${codes.length}):`]
  for (const c of codes) lines.push(`  ${c} — ${SUBACK_CODES[c] ?? "Unknown"}`)
  lines.push(`Packet (hex): ${toHex(packet)}`)
  return lines.join("\n")
}

export function encodeUnsuback(packetId: number): string {
  checkInt(packetId, 1, 65535, "packet_id")
  const packet = [0xb0, 0x02, (packetId >> 8) & 0xff, packetId & 0xff]
  return ["MQTT — UNSUBACK packet", `Packet id: ${packetId}`, `Packet (hex): ${toHex(packet)}`].join("\n")
}

export function encodeRemainingLength(value: number): string {
  checkInt(value, 0, 268435455, "value")
  const enc = encodeVarint(value)
  return ["MQTT — remaining length", `Value: ${value}`, `Bytes used: ${enc.length}`, `Hex: ${toHex(enc)}`].join("\n")
}

export function decodeRemainingLength(data: string): string {
  const b = parseHex(data, "data")
  if (b.length === 0) throw new SourceError("data must not be empty")
  const v = decodeVarint(b, 0)
  return ["MQTT — remaining length decoded", `Bytes used: ${v.next}`, `Value: ${v.value}`, `Trailing bytes: ${b.length - v.next}`].join("\n")
}

export function topicTree(filters: string[]): string {
  if (!Array.isArray(filters) || filters.length === 0) throw new SourceError("filters must be a non-empty array")
  type Node = { children: Map<string, Node>; filter: boolean }
  const root: Node = { children: new Map(), filter: false }
  for (const raw of filters) {
    const filter = checkTopicFilter(raw)
    let node = root
    for (const level of filter.split("/")) {
      let child = node.children.get(level)
      if (!child) {
        child = { children: new Map(), filter: false }
        node.children.set(level, child)
      }
      node = child
    }
    node.filter = true
  }
  const lines = ["MQTT — topic tree", `Filters (${filters.length}): ${filters.join(", ")}`, "Tree:"]
  const walk = (node: Node, depth: number): void => {
    for (const key of [...node.children.keys()].sort()) {
      const child = node.children.get(key) as Node
      lines.push(`${"  ".repeat(depth)}${key}${child.filter ? " *" : ""}`)
      walk(child, depth + 1)
    }
  }
  walk(root, 0)
  return lines.join("\n")
}

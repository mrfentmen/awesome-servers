import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { parsePacket, decodeObjectId, encodeObjectId, decodeValue, encodeValue, buildWhoIs, buildIAm, buildReadProperty, buildReadPropertyMultiple, buildWriteProperty, buildSubscribeCov, encodeBacnetTime, decodeBacnetTime, encodeBacnetDate, decodeBacnetDate, encodeBitString, decodeApdu, decodeNpdu, propertyIdLookup, objectTypeLookup } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

test("build_who_is and parse_packet handle global and ranged requests", () => {
  const global = buildWhoIs()
  assert.ok(global.includes("Frame (hex): 81 0B 00 0C 01 20 FF FF 00 FF 10 08"))
  const parsed = parsePacket(global.match(/Frame \(hex\): (.*)/)[1])
  assert.ok(parsed.includes("BVLC function: Original-Broadcast-NPDU (0xB)"))
  assert.ok(parsed.includes("Destination network: 65535 (global broadcast)"))
  assert.ok(parsed.includes("Hop count: 255"))
  assert.ok(parsed.includes("APDU type: Unconfirmed-Request (1)"))
  assert.ok(parsed.includes("Service: who-Is (8)"))
  const ranged = buildWhoIs(10, 20)
  assert.ok(ranged.includes("81 0B 00 10 01 20 FF FF 00 FF 10 08 09 0A 19 14"))
  assert.throws(() => buildWhoIs(10), /provide both low_limit and high_limit/)
  assert.throws(() => buildWhoIs(20, 10), /low_limit must not be greater/)
  assert.throws(() => buildWhoIs(-1, 5), /low_limit must be an integer/)
})

test("parse_packet decodes read-property requests and rejects bad frames", () => {
  const out = parsePacket("81 0A 00 11 01 00 00 05 01 0C 0C 00 00 00 01 19 55")
  assert.ok(out.includes("BVLC function: Original-Unicast-NPDU (0xA)"))
  assert.ok(out.includes("APDU type: Confirmed-Request (0)"))
  assert.ok(out.includes("Invoke id: 1"))
  assert.ok(out.includes("Service: readProperty (12)"))
  assert.ok(out.includes("Service data: 0C 00 00 00 01 19 55"))
  assert.throws(() => parsePacket("80 0A 00 08 01 00 00 05 01"), /not a BACnet\/IP frame/)
  assert.throws(() => parsePacket("81 0A 00 05 01 00"), /BVLC length says 5/)
  assert.throws(() => parsePacket("81 0B 00 08 01 20 FF FF"), /truncated/)
})

test("object id encode and decode round-trip", () => {
  const enc = encodeObjectId("device", 260)
  assert.ok(enc.includes("Value: 33554692"))
  assert.ok(enc.includes("Hex: 0x02000104"))
  const dec = decodeObjectId("33554692")
  assert.ok(dec.includes("Object type: device (8)"))
  assert.ok(dec.includes("Instance: 260"))
  assert.ok(decodeObjectId("0x02000104").includes("Instance: 260"))
  assert.ok(decodeObjectId("10").includes("Object type: analog-input (0)"))
  assert.throws(() => encodeObjectId("bogus-type", 1), /unknown object type/)
  assert.throws(() => encodeObjectId("device", 4194304), /instance must be an integer/)
  assert.throws(() => decodeObjectId("nope"), /decimal or 0x hex/)
})

test("value encode and decode cover the common application types", () => {
  const cases = [
    [["unsigned", "150"], "21 96", "unsigned — 150"],
    [["signed", "-1"], "31 FF", "signed — -1"],
    [["real", "1.5"], "44 3F C0 00 00", "real — 1.5"],
    [["double", "1.5"], "55 08 3F F8 00 00 00 00 00 00", "double — 1.5"],
    [["boolean", "true"], "11", "boolean — true"],
    [["boolean", "false"], "10", "boolean — false"],
    [["character-string", "hi"], "73 00 68 69", "character-string — hi"],
    [["octet-string", "0a0b"], "62 0A 0B", "octet-string — 0A 0B"],
    [["enumerated", "85"], "91 55", "enumerated — 85"],
    [["object-id", "1"], "C4 00 00 00 01", "object-id — analog-input (0) instance 1"],
  ]
  for (const [args, hex, expect] of cases) {
    assert.ok(encodeValue(args[0], args[1]).includes(`Hex: ${hex}`), `${args[0]} hex`)
    assert.ok(decodeValue(hex).includes(expect), `${args[0]} decode`)
  }
  assert.ok(decodeValue("21 96 44 3F C0 00 00").includes("Tag 2: real — 1.5"))
  assert.ok(decodeValue("09 0A").includes("context 0 (1 byte) — 0A"))
  assert.throws(() => encodeValue("bogus", "1"), /type must be one of/)
  assert.throws(() => encodeValue("boolean", "yes"), /must be "true" or "false"/)
  assert.throws(() => decodeValue("44 00"), /only 1 remain/)
})
test("BACnet request builders produce valid frames", () => {
  const iam = buildIAm(1234)
  assert.ok(iam.includes("Device instance: 1234"))
  assert.ok(parsePacket(iam.match(/Frame \(hex\): (.*)/)[1]).includes("i-Am"))
  const rp = buildReadProperty("analog-input", 1, "present-value")
  assert.ok(rp.includes("Frame (hex): 81 0A 00 11 01 04 00 05 01 0C 0C 00 00 00 01 19 55"))
  assert.ok(parsePacket(rp.match(/Frame \(hex\): (.*)/)[1]).includes("Confirmed-Request"))
  assert.ok(buildReadProperty("analog-input", 1, "present-value", 2).includes("29 02"))
  const rpm = buildReadPropertyMultiple("analog-input", 1, ["present-value", "units"])
  assert.ok(rpm.includes("0C 00 00 00 01 1E 09 55 09 75 1F"))
  assert.ok(rpm.includes("Properties (2): present-value (85), units (117)"))
  const wp = buildWriteProperty("analog-value", 1, "present-value", "real", "22.5")
  assert.ok(wp.includes("0C 00 80 00 01 19 55 3E 44 41 B4 00 00 3F"))
  assert.ok(buildWriteProperty("analog-value", 1, "present-value", "real", "22.5", 8).includes("49 08"))
  const cov = buildSubscribeCov(1, "analog-input", 1)
  assert.ok(cov.includes("Frame (hex): 81 0A 00 19 01 04 00 05 01 05 0C 00 00 00 01 1C 00 00 00 01 29 01 3A 01 2C"))
  const unsub = buildSubscribeCov(1, "analog-input", 1, true, 0)
  assert.ok(unsub.includes("Unsubscribe: yes"))
  assert.ok(unsub.includes("0C 00 00 00 01 1C 00 00 00 01"))
  assert.throws(() => buildReadProperty("bogus", 1, "present-value"), /unknown object type/)
  assert.throws(() => buildReadProperty("analog-input", 1, "bogus-prop"), /unknown property/)
  assert.throws(() => buildWriteProperty("analog-input", 1, "present-value", "real", "1", 17), /priority/)
})

test("BACnet time, date, bit string, APDU/NPDU decoders and lookups", () => {
  assert.ok(encodeBacnetTime(12, 30, 15, 50).includes("Hex: B4 0C 1E 0F 32"))
  assert.ok(decodeBacnetTime("B4 0C 1E 0F 32").includes("Time: 12:30:15.50"))
  assert.throws(() => encodeBacnetTime(24, 0, 0), /hour/)
  assert.throws(() => decodeBacnetTime("44 41 B4 00 00"), /tag 11/)
  assert.ok(encodeBacnetDate(2026, 1, 2).includes("Hex: A4 7E 01 02 FF"))
  const dd = decodeBacnetDate("A4 7E 01 02 FF")
  assert.ok(dd.includes("Date: 2026-01-02"))
  assert.ok(dd.includes("Day of week: unspecified"))
  assert.ok(decodeBacnetDate("A4 7E 01 02 05").includes("Friday"))
  const bs = encodeBitString("1011001")
  assert.ok(bs.includes("Hex: 82 01 B2"))
  assert.ok(bs.includes("Unused bits: 1"))
  assert.ok(decodeValue("82 01 B2").includes("bit-string — 1011001"))
  assert.ok(encodeBitString("").includes("Hex: 81 00"))
  const apdu = decodeApdu("00 05 01 0C 0C 00 00 00 01 19 55")
  assert.ok(apdu.includes("Confirmed-Request (0)"))
  assert.ok(apdu.includes("Invoke id: 1"))
  assert.ok(apdu.includes("Service: readProperty (12)"))
  assert.ok(decodeApdu("10 08").includes("Service: who-Is (8)"))
  assert.ok(decodeApdu("20 01 0C").includes("SimpleACK"))
  assert.ok(decodeApdu("50 03 0C").includes("Code: 12"))
  const npdu = decodeNpdu("01 04 00 05 01 0C 0C 00 00 00 01 19 55")
  assert.ok(npdu.includes("Version: 1"))
  assert.ok(npdu.includes("Destination present: no"))
  assert.ok(npdu.includes("Expecting reply: yes"))
  assert.ok(npdu.includes("APDU: 00 05 01 0C"))
  const routed = decodeNpdu("01 28 FF FF 00 FF 00 01 01 05 00 05")
  assert.ok(routed.includes("Destination network: 65535 (global broadcast)"))
  assert.ok(routed.includes("Hop count: 255"))
  assert.ok(routed.includes("Source present: yes"))
  assert.ok(propertyIdLookup("present-value").includes("present-value (85)"))
  assert.ok(propertyIdLookup("85").includes("present-value (85)"))
  assert.ok(objectTypeLookup("analog-input").includes("analog-input (0)"))
  assert.ok(objectTypeLookup("8").includes("device (8)"))
  assert.throws(() => propertyIdLookup("nope"), /unknown property/)
  assert.throws(() => objectTypeLookup("nope"), /unknown object type/)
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

test("server boots and registers its 20 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 20)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["parse_packet", "decode_object_id", "encode_object_id", "decode_value", "encode_value", "build_who_is", "build_i_am", "build_read_property", "build_read_property_multiple", "build_write_property", "build_subscribe_cov", "encode_bacnet_time", "decode_bacnet_time", "encode_bacnet_date", "decode_bacnet_date", "encode_bit_string", "decode_apdu", "decode_npdu", "property_id_lookup", "object_type_lookup"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

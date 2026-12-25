import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { decodeWire, encodeField, encodeVarint, decodeVarint, zigzagEncode, zigzagDecode, wireTypeInfo, encodePacked, decodePacked, encodeMessage, encodeDelimited, decodeDelimited, frameGrpc, parseGrpcFrames, hexToBase64, base64ToHex, encodeIeee754, decodeIeee754, decodeVarintList, encodeGroup } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

test("decode_wire handles scalars, strings, nested messages and bytes", () => {
  assert.ok(decodeWire("08 96 01").includes("field 1 (varint): 150"))
  assert.ok(decodeWire("12 07 74 65 73 74 69 6E 67").includes('field 2 (string): "testing"'))
  const nested = decodeWire("1A 03 08 96 01")
  assert.ok(nested.includes("field 3 (message):"))
  assert.ok(nested.includes("  field 1 (varint): 150"))
  assert.ok(decodeWire("0D 00 00 80 3F").includes("field 1 (fixed32): 0x0000803f (1065353216)"))
  assert.ok(decodeWire("09 00 00 00 00 00 00 F0 3F").includes("field 1 (fixed64): 0x000000000000f03f"))
  assert.ok(decodeWire("22 03 01 96 01").includes("field 4 (bytes): 01 96 01"))
  assert.ok(decodeWire("2A 00").includes("field 5 (bytes): (empty)"))
  assert.throws(() => decodeWire("00"), /field number 0 is invalid/)
  assert.throws(() => decodeWire("08"), /varint is truncated/)
  assert.throws(() => decodeWire("0A 05 61"), /length-delimited\) is truncated/)
  assert.throws(() => decodeWire("0F"), /wire type 7 is invalid/)
  assert.throws(() => decodeWire("zz"), /non-hex/)
})

test("encode_field builds fields for each wire type", () => {
  assert.ok(encodeField(1, "varint", "150").includes("Hex: 08 96 01"))
  assert.ok(encodeField(2, "length_delimited", "testing", "text").includes("Hex: 12 07 74 65 73 74 69 6E 67"))
  assert.ok(encodeField(2, "length_delimited", "0a0b", "hex").includes("Hex: 12 02 0A 0B"))
  assert.ok(encodeField(3, "fixed32", "0x3f800000").includes("Hex: 1D 3F 80 00 00"))
  assert.ok(encodeField(4, "fixed64", "1").includes("Hex: 21 01 00 00 00 00 00 00 00"))
  assert.ok(encodeField(3, "fixed32", "1065353216").includes("Hex: 1D 00 00 80 3F"))
  const round = decodeWire(encodeField(1, "varint", "300").match(/Hex: (.*)/)[1])
  assert.ok(round.includes("field 1 (varint): 300"))
  assert.throws(() => encodeField(0, "varint", "1"), /field_number must be an integer/)
  assert.throws(() => encodeField(19500, "varint", "1"), /reserved/)
  assert.throws(() => encodeField(1, "group", "1"), /wire_type must be one of/)
  assert.throws(() => encodeField(1, "varint", "-1"), /non-negative integer/)
  assert.throws(() => encodeField(1, "fixed32", "0x0102"), /exactly 4 bytes/)
})

test("varint encode and decode cover 64-bit edges", () => {
  assert.ok(encodeVarint("0").includes("Hex: 00"))
  assert.ok(encodeVarint("127").includes("Hex: 7F"))
  assert.ok(encodeVarint("128").includes("Hex: 80 01"))
  assert.ok(encodeVarint("300").includes("Hex: AC 02"))
  assert.ok(encodeVarint("18446744073709551615").includes("Hex: FF FF FF FF FF FF FF FF FF 01"))
  assert.ok(decodeVarint("AC 02").includes("Value: 300"))
  assert.ok(decodeVarint("AC 02").includes("Bytes used: 2 of 2"))
  const big = decodeVarint("FF FF FF FF FF FF FF FF FF 01")
  assert.ok(big.includes("Value: 18446744073709551615"))
  assert.ok(big.includes("As signed int64: -1"))
  assert.ok(decodeVarint("01 02").includes("Warning: 1 trailing byte"))
  assert.throws(() => encodeVarint("-1"), /non-negative integer/)
  assert.throws(() => encodeVarint("18446744073709551616"), /must be in 0..18446744073709551615/)
  assert.throws(() => decodeVarint("80"), /varint is truncated/)
  assert.throws(() => decodeVarint("FF FF FF FF FF FF FF FF FF 02"), /longer than 10 bytes/)
})

test("zigzag encode and decode match the Protobuf mapping", () => {
  const z = (v) => zigzagEncode(v)
  assert.ok(z("0").includes("Zigzag: 0"))
  assert.ok(z("-1").includes("Zigzag: 1") && z("-1").includes("Hex: 01"))
  assert.ok(z("1").includes("Zigzag: 2"))
  assert.ok(z("-2").includes("Zigzag: 3"))
  assert.ok(z("2147483647").includes("Zigzag: 4294967294"))
  assert.ok(z("-2147483648").includes("Zigzag: 4294967295"))
  assert.ok(zigzagDecode("0").includes("Signed: 0"))
  assert.ok(zigzagDecode("1").includes("Signed: -1"))
  assert.ok(zigzagDecode("2").includes("Signed: 1"))
  assert.ok(zigzagDecode("4294967294").includes("Signed: 2147483647"))
  assert.ok(zigzagDecode("4294967295").includes("Signed: -2147483648"))
  assert.throws(() => z("abc"), /must be an integer/)
  assert.throws(() => zigzagDecode("-1"), /non-negative integer/)
})
test("wire type info, packed fields, messages and groups", () => {
  assert.ok(wireTypeInfo().includes("2: length-delimited"))
  assert.ok(wireTypeInfo(5).includes("Name: fixed32"))
  assert.throws(() => wireTypeInfo(9), /wire_type/)
  assert.ok(encodePacked(4, "varint", "3, 270, 86942").includes("Hex: 22 06 03 8E 02 9E A7 05"))
  const p1 = decodePacked("varint", "03 8E 02 9E A7 05")
  assert.ok(p1.includes("Values: 3"))
  assert.ok(p1.includes("[3] 86942"))
  assert.ok(encodePacked(5, "fixed32", "1, 2").includes("Hex: 2A 08 01 00 00 00 02 00 00 00"))
  assert.ok(decodePacked("fixed32", "01 00 00 00 02 00 00 00").includes("[2] 2"))
  const p64 = encodePacked(6, "fixed64", "-1")
  assert.ok(p64.includes("32 08 FF FF FF FF FF FF FF FF"))
  assert.ok(decodePacked("fixed64", "FF FF FF FF FF FF FF FF").includes("18446744073709551615"))
  assert.throws(() => decodePacked("fixed32", "01 02 03"), /multiple of 4 bytes/)
  assert.throws(() => encodePacked(0, "varint", "1"), /field_number/)
  const msg = encodeMessage('[{"field":1,"wire":0,"value":"150"},{"field":2,"wire":2,"value":"testing"}]')
  assert.ok(msg.includes("Hex: 08 96 01 12 07 74 65 73 74 69 6E 67"))
  assert.ok(encodeMessage('[{"field":3,"wire":2,"value":"0A00","encoding":"hex"}]').includes("1A 02 0A 00"))
  assert.throws(() => encodeMessage('{"field":1}'), /JSON array/)
  assert.throws(() => encodeMessage('[{"field":1,"wire":3,"value":"1"}]'), /wire must be 0, 1, 2 or 5/)
  assert.ok(encodeDelimited("08 96 01").includes("Hex: 03 08 96 01"))
  const del = decodeDelimited("03 08 96 01 02 08 01")
  assert.ok(del.includes("Records: 2"))
  assert.ok(del.includes("Record 2: 2 byte(s) — 08 01"))
  assert.throws(() => decodeDelimited("03 08"), /truncated/)
  assert.ok(encodeGroup(5, "08 96 01").includes("Hex: 2B 08 96 01 2C"))
  const grp = decodeWire("2B 08 96 01 2C")
  assert.ok(grp.includes("field 5 (start group):"))
  assert.ok(grp.includes("field 5 (end group)"))
  assert.ok(grp.includes("field 1 (varint): 150"))
})

test("gRPC frames, base64, IEEE 754 and varint lists", () => {
  assert.ok(frameGrpc("08 96 01").includes("Hex: 00 00 00 00 03 08 96 01"))
  assert.ok(frameGrpc("08 96 01", true).includes("Hex: 01 00 00 00 03 08 96 01"))
  const frames = parseGrpcFrames("00 00 00 00 03 08 96 01 01 00 00 00 02 0A 00")
  assert.ok(frames.includes("Frames: 2"))
  assert.ok(frames.includes("Frame 1: flag=0 (uncompressed), length=3, hex=08 96 01"))
  assert.ok(frames.includes("Frame 2: flag=1 (compressed), length=2, hex=0A 00"))
  assert.throws(() => parseGrpcFrames("00 00 00 00 03 08"), /payload is truncated/)
  assert.throws(() => parseGrpcFrames("02 00 00 00 00"), /compression flag/)
  assert.ok(hexToBase64("08 96 01").includes("Base64: CJYB"))
  assert.ok(base64ToHex("CJYB").includes("Hex: 08 96 01"))
  assert.throws(() => base64ToHex("!!!"), /valid base64/)
  assert.ok(encodeIeee754("1.5", "single").includes("Hex (little-endian): 00 00 C0 3F"))
  assert.ok(encodeIeee754("1.5", "double").includes("Hex (little-endian): 00 00 00 00 00 00 F8 3F"))
  assert.ok(encodeIeee754("-0", "double").includes("00 00 00 00 00 00 00 80"))
  assert.ok(decodeIeee754("00 00 C0 3F", "single").includes("Value: 1.5"))
  assert.ok(decodeIeee754("00 00 00 00 00 00 F8 3F", "double").includes("Value: 1.5"))
  assert.ok(decodeIeee754("00 00 C0 7F", "single").includes("Value: NaN"))
  assert.ok(decodeIeee754("00 00 00 00 00 00 00 80", "double").includes("Value: -0"))
  assert.throws(() => decodeIeee754("00 00", "single"), /exactly 4 bytes/)
  assert.throws(() => encodeIeee754("abc"), /value must be a number/)
  const vl = decodeVarintList("96 01 08 AC 02")
  assert.ok(vl.includes("Items: 3"))
  assert.ok(vl.includes("[1] 150 at byte 0 (2 bytes)"))
  assert.ok(vl.includes("[3] 300 at byte 3 (2 bytes)"))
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
  for (const required of ["decode_wire", "encode_field", "encode_varint", "decode_varint", "zigzag_encode", "zigzag_decode", "wire_type_info", "encode_packed", "decode_packed", "encode_message", "encode_delimited", "decode_delimited", "frame_grpc", "parse_grpc_frames", "hex_to_base64", "base64_to_hex", "encode_ieee754", "decode_ieee754", "decode_varint_list", "encode_group"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

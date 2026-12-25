import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { decodeCbor, encodeCbor, decodeMsgpack, encodeMsgpack, convertData, decodeCborDiag, decodeCborSequence, decodeMsgpackSequence, cborTagInfo, encodeCborTag, encodeCborBase64, decodeCborBase64, encodeMsgpackBase64, decodeMsgpackBase64, encodeMsgpackTimestamp, decodeMsgpackTimestamp, encodeMsgpackExt, decodeMsgpackExt, cborFloatHex, identifyBytes } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

test("decode_cbor handles RFC 8949 vectors", () => {
  assert.ok(decodeCbor("00").includes("0"))
  assert.ok(decodeCbor("17").includes("23"))
  assert.ok(decodeCbor("1818").includes("24"))
  assert.ok(decodeCbor("190100").includes("256"))
  assert.ok(decodeCbor("20").includes("-1"))
  assert.ok(decodeCbor("3863").includes("-100"))
  assert.ok(decodeCbor("63666F6F").includes("\"foo\""))
  assert.ok(decodeCbor("83010203").includes("[\n  1,\n  2,\n  3\n]"))
  const map = decodeCbor("A26161016162820203")
  assert.ok(map.includes("Kind: map"))
  assert.ok(map.includes("\"a\": 1"))
  assert.ok(map.includes("\"b\": ["))
  assert.ok(decodeCbor("F5").includes("true"))
  assert.ok(decodeCbor("F6").includes("null"))
  assert.ok(decodeCbor("4401020304").includes("\"$bytes\": \"01020304\""))
  assert.ok(decodeCbor("F93E00").includes("1.5"))
  assert.ok(decodeCbor("C11A514B67B0").includes("\"$tag\": 1"))
  assert.ok(decodeCbor("A1616101").includes("\"a\": 1"))
  assert.throws(() => decodeCbor("18"), /truncated/)
  assert.throws(() => decodeCbor("1C"), /additional info 28/)
  assert.throws(() => decodeCbor("0000"), /trailing byte/)
  assert.throws(() => decodeCbor("zz"), /non-hex/)
})

test("encode_cbor produces compact CBOR and round-trips", () => {
  const out = encodeCbor('{"a":1,"b":[2,3]}')
  assert.ok(out.includes("Hex: A2 61 61 01 61 62 82 02 03"))
  assert.ok(encodeCbor("23").includes("Hex: 17"))
  assert.ok(encodeCbor("-1").includes("Hex: 20"))
  assert.ok(encodeCbor("256").includes("Hex: 19 01 00"))
  assert.ok(encodeCbor('"foo"').includes("Hex: 63 66 6F 6F"))
  assert.ok(encodeCbor("true").includes("Hex: F5"))
  assert.ok(encodeCbor("null").includes("Hex: F6"))
  assert.ok(encodeCbor("1.5").includes("Hex: FB 3F F8 00 00 00 00 00 00"))
  const round = decodeCbor(encodeCbor('[1,2.5,"hi",true,null]').match(/Hex: (.*)/)[1])
  assert.ok(round.includes("2.5") && round.includes("\"hi\"") && round.includes("true") && round.includes("null"))
  assert.throws(() => encodeCbor("not json"), /not valid JSON/)
})

test("decode_msgpack and encode_msgpack round-trip", () => {
  assert.ok(encodeMsgpack('{"a":1,"b":[2,3]}').includes("Hex: 82 A1 61 01 A1 62 92 02 03"))
  assert.ok(encodeMsgpack("-1").includes("Hex: FF"))
  assert.ok(encodeMsgpack('"foo"').includes("Hex: A3 66 6F 6F"))
  assert.ok(encodeMsgpack("1.5").includes("Hex: CB 3F F8 00 00 00 00 00 00"))
  const dec = decodeMsgpack("82 A1 61 01 A1 62 92 02 03")
  assert.ok(dec.includes("Kind: map"))
  assert.ok(dec.includes("\"a\": 1"))
  assert.ok(decodeMsgpack("CB 3F F8 00 00 00 00 00 00").includes("1.5"))
  assert.ok(decodeMsgpack("C4 02 0A 0B").includes("\"$bytes\": \"0a0b\""))
  assert.ok(decodeMsgpack("FF").includes("-1"))
  assert.ok(decodeMsgpack("A3 66 6F 6F").includes("\"foo\""))
  assert.ok(decodeMsgpack("D4 05 01").includes("\"$ext\""))
  assert.throws(() => decodeMsgpack("C1"), /invalid MessagePack byte/)
  assert.throws(() => decodeMsgpack("92 01"), /truncated/)
  assert.throws(() => decodeMsgpack("01 02"), /trailing byte/)
})

test("convert moves values between CBOR and MessagePack", () => {
  const toMp = convertData("A2 61 61 01 61 62 82 02 03", "cbor", "msgpack")
  assert.ok(toMp.includes("Hex: 82 A1 61 01 A1 62 92 02 03"))
  const toCbor = convertData("82 A1 61 01 A1 62 92 02 03", "msgpack", "cbor")
  assert.ok(toCbor.includes("Hex: A2 61 61 01 61 62 82 02 03"))
  const bytes = convertData("44 01 02 03 04", "cbor", "msgpack")
  assert.ok(bytes.includes("Hex: C4 04 01 02 03 04"))
  assert.throws(() => convertData("C1 1A 51 4B 67 B0", "cbor", "msgpack"), /CBOR tags cannot be converted/)
  assert.throws(() => convertData("D4 05 01", "msgpack", "cbor"), /MessagePack extensions cannot be converted/)
  assert.throws(() => convertData("00", "xml", "cbor"), /from must be/)
})
test("CBOR diagnostic, sequence, tag and base64 tools", () => {
  assert.ok(decodeCborDiag("A2 61 61 01 61 62 82 F5 F6").includes('{"a": 1, "b": [true, null]}'))
  assert.ok(decodeCborDiag("44 01 02 03 04").includes("h'01020304'"))
  assert.ok(decodeCborDiag("C1 1A 51 4B 67 B0").includes("1(1363896240)"))
  assert.throws(() => decodeCborDiag("01 02"), /trailing/)
  const seq = decodeCborSequence("01 02 63 61 62 63")
  assert.ok(seq.includes("Items: 3"))
  assert.ok(seq.includes('[3] string at byte 2: "abc"'))
  assert.throws(() => decodeCborSequence("18"), /truncated/)
  const mseq = decodeMsgpackSequence("01 02 A3 61 62 63")
  assert.ok(mseq.includes("Items: 3"))
  assert.ok(mseq.includes('[3] string at byte 2: "abc"'))
  assert.ok(cborTagInfo(1).includes("Epoch-based date/time"))
  assert.ok(cborTagInfo().includes("55799"))
  assert.throws(() => cborTagInfo(999), /unknown CBOR tag/)
  assert.ok(encodeCborTag(1, "1363896240").includes("Hex: C1 1A 51 4B 67 B0"))
  assert.ok(encodeCborBase64('{"a":1}').includes("Base64: oWFhAQ=="))
  const dec = decodeCborBase64("oWFhAQ==")
  assert.ok(dec.includes('"a": 1'))
  assert.ok(dec.includes("Kind: map"))
  assert.ok(encodeMsgpackBase64('{"a":1}').includes("Base64: gaFhAQ=="))
  assert.ok(decodeMsgpackBase64("gaFhAQ==").includes('"a": 1'))
  assert.throws(() => decodeCborBase64("!!!"), /valid base64/)
  assert.throws(() => decodeMsgpackBase64("AQ"), /valid base64/)
})

test("MessagePack timestamp, ext and CBOR float/identify tools", () => {
  const ts32 = encodeMsgpackTimestamp(1700000000)
  assert.ok(ts32.includes("D6 FF 65 53 F1 00"))
  assert.ok(ts32.includes("32-bit"))
  const ts64 = encodeMsgpackTimestamp(1700000000, 500000000)
  assert.ok(ts64.includes("64-bit"))
  const d64 = decodeMsgpackTimestamp(ts64.match(/Hex: (.*)/)[1])
  assert.ok(d64.includes("Seconds: 1700000000"))
  assert.ok(d64.includes("Nanoseconds: 500000000"))
  const ts96 = encodeMsgpackTimestamp(-1, 1)
  assert.ok(ts96.includes("96-bit"))
  assert.ok(ts96.includes("C7 0C FF 00 00 00 01 FF FF FF FF FF FF FF FF"))
  const d96 = decodeMsgpackTimestamp(ts96.match(/Hex: (.*)/)[1])
  assert.ok(d96.includes("Seconds: -1"))
  assert.ok(d96.includes("Nanoseconds: 1"))
  assert.ok(decodeMsgpackTimestamp("D6 FF 65 53 F1 00").includes("2023-11-14T22:13:20.000Z"))
  assert.throws(() => encodeMsgpackTimestamp(1, 1000000000), /nanoseconds/)
  assert.ok(encodeMsgpackExt(5, "0102").includes("D5 05 01 02"))
  assert.ok(encodeMsgpackExt(-1, "00000001").includes("D6 FF 00 00 00 01"))
  assert.ok(encodeMsgpackExt(7, "").includes("C7 00 07"))
  const ext = decodeMsgpackExt("D6 FF 00 00 00 01")
  assert.ok(ext.includes("Type: -1 (timestamp)"))
  assert.ok(ext.includes("Payload (4 bytes): 00 00 00 01"))
  assert.ok(decodeMsgpackExt("D5 05 01 02").includes("Type: 5"))
  assert.ok(decodeMsgpackExt("D5 05 01 02").includes("Trailing bytes: 0"))
  assert.ok(cborFloatHex("1.5", "half").includes("F9 3E 00"))
  assert.ok(cborFloatHex("1.5", "single").includes("FA 3F C0 00 00"))
  assert.ok(cborFloatHex("1.5", "double").includes("FB 3F F8 00 00 00 00 00 00"))
  assert.ok(cborFloatHex("Infinity", "half").includes("F9 7C 00"))
  assert.ok(cborFloatHex("NaN", "single").includes("FA 7F C0 00 00"))
  assert.ok(cborFloatHex("-0", "half").includes("F9 80 00"))
  assert.throws(() => cborFloatHex("abc", "half"), /value must be a number/)
  const id = identifyBytes("A1 61 61 01")
  assert.ok(id.includes("CBOR: valid — kind map"))
  const js = identifyBytes("7B 22 61 22 3A 31 7D")
  assert.ok(js.includes("JSON: valid"))
  assert.ok(js.includes("UTF-8 text: valid"))
  assert.ok(identifyBytes("FF FF FF").includes("Matches: none"))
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
  for (const required of ["decode_cbor", "encode_cbor", "decode_msgpack", "encode_msgpack", "convert", "decode_cbor_diag", "decode_cbor_sequence", "decode_msgpack_sequence", "cbor_tag_info", "encode_cbor_tag", "encode_cbor_base64", "decode_cbor_base64", "encode_msgpack_base64", "decode_msgpack_base64", "encode_msgpack_timestamp", "decode_msgpack_timestamp", "encode_msgpack_ext", "decode_msgpack_ext", "cbor_float_hex", "identify_bytes"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

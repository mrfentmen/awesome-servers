import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { buildReadRequest, buildWriteRequest, parseFrame, decodeRegisters, encodeRegisters, crc16Hex, appendCrc, buildExceptionResponse, buildMaskWriteRegister, buildReadWriteRegisters, buildDeviceIdRequest, decodeDeviceIdResponse, buildDiagnosticRequest, encodeCoils, decodeCoils, encodeAsciiRegisters, decodeAsciiRegisters, floatOrders, buildCustomRequest, checkResponse } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

test("build_read_request builds RTU and TCP frames with valid CRC and MBAP", () => {
  const rtu = buildReadRequest(1, "read_holding_registers", 0, 10)
  assert.ok(rtu.includes("Function: Read Holding Registers (0x03)"))
  assert.ok(rtu.includes("Frame (hex): 01 03 00 00 00 0A C5 CD"))
  const tcp = buildReadRequest(1, "read_holding_registers", 0, 10, "tcp", 7)
  assert.ok(tcp.includes("Protocol: TCP"))
  assert.ok(tcp.includes("Frame (hex): 00 07 00 00 00 06 01 03 00 00 00 0A"))
  assert.throws(() => buildReadRequest(1, "read_holding_registers", 0, 0), /quantity must be an integer from 1 to 125/)
  assert.throws(() => buildReadRequest(1, "read_coils", 0, 2001), /quantity must be an integer from 1 to 2000/)
  assert.throws(() => buildReadRequest(1, "read_holding_registers", 70000, 1), /start must be an integer/)
  assert.throws(() => buildReadRequest(1, "bogus", 0, 1), /function must be one of/)
})

test("build_write_request covers single and multiple writes", () => {
  const coil = buildWriteRequest(1, "write_single_coil", 5, 1)
  assert.ok(coil.includes("Value: ON (0xFF00)"))
  assert.ok(coil.includes("01 05 00 05 FF 00"))
  const reg = buildWriteRequest(1, "write_single_register", 1, 3)
  assert.ok(reg.includes("01 06 00 01 00 03"))
  const regs = buildWriteRequest(1, "write_multiple_registers", 0, undefined, [10, 20])
  assert.ok(regs.includes("01 10 00 00 00 02 04 00 0A 00 14"))
  const coils = buildWriteRequest(1, "write_multiple_coils", 0, undefined, [1, 0, 1, 1])
  assert.ok(coils.includes("01 0F 00 00 00 04 01 0D"))
  assert.throws(() => buildWriteRequest(1, "write_single_coil", 0, 2), /value must be 0 or 1/)
  assert.throws(() => buildWriteRequest(1, "write_multiple_registers", 0, undefined, []), /values .* is required/)
})

test("parse_frame decodes RTU responses, TCP requests and exceptions", () => {
  const frame = (s) => s.match(/Frame \(hex\): (.*)/)[1]
  const parsed = parseFrame(frame(buildReadRequest(1, "read_holding_registers", 0, 10)))
  assert.ok(parsed.includes("Protocol: RTU"))
  assert.ok(parsed.includes("CRC: ok"))
  assert.ok(parsed.includes("Type: request"))
  assert.ok(parsed.includes("Start: 0"))
  assert.ok(parsed.includes("Quantity: 10"))
  const ex = parseFrame("01 83 02 C0 F1")
  assert.ok(ex.includes("Exception: 2 — Illegal Data Address"))
  const bad = parseFrame("01 03 00 00 00 0A 00 00")
  assert.ok(bad.includes("CRC: BAD"))
  const tcp = parseFrame(frame(buildReadRequest(1, "read_holding_registers", 0, 10, "tcp", 7)))
  assert.ok(tcp.includes("Protocol: TCP"))
  assert.ok(tcp.includes("Transaction id: 7"))
  assert.ok(tcp.includes("Length: 6 (ok)"))
  assert.throws(() => parseFrame("01 02"), /too short/)
  assert.throws(() => parseFrame("zz zz"), /non-hex/)
})

test("decode_registers handles word and byte order", () => {
  assert.ok(decodeRegisters("1, 2", "uint32").includes("Values: 65538"))
  assert.ok(decodeRegisters("1, 2", "uint32", "little").includes("Values: 131073"))
  assert.ok(decodeRegisters("00 01 00 02", "uint32", "big", "big", "hex").includes("Values: 65538"))
  assert.ok(decodeRegisters("00 01", "uint16", "big", "little", "hex").includes("Values: 256"))
  assert.ok(decodeRegisters("65535", "int16").includes("Values: -1"))
  assert.ok(decodeRegisters("16320 0", "float32").includes("Values: 1.5"))
  assert.throws(() => decodeRegisters("1", "uint32"), /needs an even count of registers/)
  assert.throws(() => decodeRegisters("70000", "uint16"), /must be an integer from 0 to 65535/)
  assert.throws(() => decodeRegisters("1", "float64"), /data_type must be one of/)
})

test("encode_registers round-trips values to registers and bytes", () => {
  assert.ok(encodeRegisters([65538], "uint32").includes("Registers: 1, 2"))
  assert.ok(encodeRegisters([65538], "uint32").includes("Bytes (hex): 00 01 00 02"))
  assert.ok(encodeRegisters([65538], "uint32", "little").includes("Registers: 2, 1"))
  assert.ok(encodeRegisters([1.5], "float32").includes("Bytes (hex): 3F C0 00 00"))
  const back = decodeRegisters(encodeRegisters([-123456], "int32").match(/Bytes \(hex\): (.*)/)[1], "int32", "big", "big", "hex")
  assert.ok(back.includes("Values: -123456"))
  assert.throws(() => encodeRegisters([-1], "uint16"), /must be an integer from 0 to 65535/)
  assert.throws(() => encodeRegisters([4294967296], "uint32"), /must be an integer from 0 to 4294967295/)
  assert.throws(() => encodeRegisters([], "uint16"), /non-empty array/)
})
test("crc, exception, mask write, read/write and device identification tools work", () => {
  assert.ok(crc16Hex("01 03 00 00 00 0A").includes("0xCDC5 (52677)"))
  assert.ok(appendCrc("01 03 00 00 00 0A").includes("Frame (hex): 01 03 00 00 00 0A C5 CD"))
  const ex = buildExceptionResponse(1, 3, 2)
  assert.ok(ex.includes("Exception: 2 — Illegal Data Address"))
  assert.ok(parseFrame(ex.match(/Frame \(hex\): (.*)/)[1]).includes("CRC: ok"))
  assert.ok(buildExceptionResponse(1, 3, 2, "tcp", 9).includes("Frame (hex): 00 09 00 00 00 03 01 83 02"))
  const mask = buildMaskWriteRegister(1, 4, 0x00f2, 0x0025)
  assert.ok(mask.includes("Frame (hex): 01 16 00 04 00 F2 00 25"))
  assert.ok(parseFrame(mask.match(/Frame \(hex\): (.*)/)[1]).includes("CRC: ok"))
  const rw = buildReadWriteRegisters(1, 0, 2, 10, [1, 2])
  assert.ok(rw.includes("01 17 00 00 00 02 00 0A 00 02 04 00 01 00 02"))
  assert.ok(parseFrame(rw.match(/Frame \(hex\): (.*)/)[1]).includes("CRC: ok"))
  assert.ok(buildDeviceIdRequest(1).includes("Frame (hex): 01 2B 0E 01 00"))
  assert.ok(buildDeviceIdRequest(1, "regular", 3, "tcp", 2).includes("00 02 00 00 00 05 01 2B 0E 02 03"))
  const idBody = "01 2B 0E 01 01 00 00 02 00 04 41 63 6D 65 01 04 4D 31 30 30"
  const idFrame = appendCrc(idBody).match(/Frame \(hex\): (.*)/)[1]
  const id = decodeDeviceIdResponse(idFrame)
  assert.ok(id.includes("CRC: ok"))
  assert.ok(id.includes("Device id code: basic (1)"))
  assert.ok(id.includes("VendorName (0): Acme"))
  assert.ok(id.includes("ProductCode (1): M100"))
  assert.throws(() => decodeDeviceIdResponse(buildDeviceIdRequest(1).match(/Frame \(hex\): (.*)/)[1]), /Mei|MEI|truncated/)
  const diag = buildDiagnosticRequest(1, 0)
  assert.ok(diag.includes("Frame (hex): 01 08 00 00 00 00"))
  assert.ok(parseFrame(diag.match(/Frame \(hex\): (.*)/)[1]).includes("CRC: ok"))
})

test("coil, ASCII register, float order, custom frame and response check tools work", () => {
  assert.ok(encodeCoils([1, 0, 1, 1, 0, 0, 0, 0, 1]).includes("Bytes (hex): 0D 01"))
  const coils = decodeCoils("0D 01", 9)
  assert.ok(coils.includes("Bits (LSB first): 1, 0, 1, 1, 0, 0, 0, 0, 1"))
  assert.ok(coils.includes("Count: 9"))
  assert.ok(coils.includes("Set coils: 4"))
  assert.ok(encodeAsciiRegisters("ABCD").includes("Registers (2): 16706, 17220"))
  assert.ok(encodeAsciiRegisters("HELLO").includes("Registers (3): 18501, 19532, 20224"))
  assert.ok(decodeAsciiRegisters("16706, 17220").includes("Text: ABCD"))
  assert.ok(decodeAsciiRegisters("48 45 4C 4C 4F 00", "hex").includes("Text: HELLO"))
  assert.ok(decodeAsciiRegisters("48 45 4C 4C 4F 00", "hex").includes("Registers: 3"))
  const fo = floatOrders(1.5)
  assert.ok(fo.includes("ABCD (big-endian, 1-2-3-4): registers 16320, 0 — hex 3F C0 00 00"))
  assert.ok(fo.includes("BADC (byte swap, 2-1-4-3): registers 49215, 0 — hex C0 3F 00 00"))
  assert.ok(fo.includes("CDAB (word swap, 3-4-1-2): registers 0, 16320 — hex 00 00 3F C0"))
  assert.ok(fo.includes("DCBA (little-endian, 4-3-2-1): registers 0, 49215 — hex 00 00 C0 3F"))
  const custom = buildCustomRequest(1, 7)
  assert.ok(custom.includes("Frame (hex): 01 07 "))
  assert.ok(parseFrame(custom.match(/Frame \(hex\): (.*)/)[1]).includes("CRC: ok"))
  const reqHex = buildReadRequest(1, "read_holding_registers", 0, 2).match(/Frame \(hex\): (.*)/)[1]
  const okResp = appendCrc("01 03 04 00 01 00 02").match(/Frame \(hex\): (.*)/)[1]
  const chk = checkResponse(reqHex, okResp)
  assert.ok(chk.includes("Byte count: ok"))
  assert.ok(chk.includes("Result: OK"))
  const badCount = checkResponse(reqHex, appendCrc("01 03 02 00 01").match(/Frame \(hex\): (.*)/)[1])
  assert.ok(badCount.includes("Byte count: MISMATCH"))
  assert.ok(badCount.includes("Result: MISMATCH"))
  const exc = checkResponse(reqHex, buildExceptionResponse(1, 3, 2).match(/Frame \(hex\): (.*)/)[1])
  assert.ok(exc.includes("Exception: 2 — Illegal Data Address"))
  assert.ok(exc.includes("Result: exception response"))
  const tcpReq = buildReadRequest(1, "read_holding_registers", 0, 1, "tcp", 5).match(/Frame \(hex\): (.*)/)[1]
  const tcpResp = "00 05 00 00 00 05 01 03 02 00 07"
  assert.ok(checkResponse(tcpReq, tcpResp).includes("Result: OK"))
  assert.throws(() => encodeCoils([2]), /0 or 1/)
  assert.throws(() => decodeCoils("FF", 9), /exceeds/)
  assert.throws(() => crc16Hex(""), /must not be empty/)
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
  for (const required of ["build_read_request", "build_write_request", "parse_frame", "decode_registers", "encode_registers", "crc16", "append_crc", "build_exception_response", "build_mask_write_register", "build_read_write_registers", "build_device_id_request", "decode_device_id_response", "build_diagnostic_request", "encode_coils", "decode_coils", "encode_ascii_registers", "decode_ascii_registers", "float_orders", "build_custom_request", "check_response"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

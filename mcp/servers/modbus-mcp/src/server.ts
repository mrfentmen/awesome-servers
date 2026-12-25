import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { appendCrc, buildCustomRequest, buildDeviceIdRequest, buildDiagnosticRequest, buildExceptionResponse, buildMaskWriteRegister, buildReadRequest, buildReadWriteRegisters, buildWriteRequest, checkResponse, crc16Hex, decodeAsciiRegisters, decodeCoils, decodeDeviceIdResponse, decodeRegisters, encodeAsciiRegisters, encodeCoils, encodeRegisters, floatOrders, parseFrame } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "modbus-mcp", version: "1.0.0" })
  server.tool(
    "build_read_request",
    "Build a Modbus RTU or Modbus TCP read request (coils, discrete inputs, holding or input registers) with CRC or MBAP header.",
    {
      unit_id: z.number().int().min(0).max(255).default(1).describe("Modbus unit / slave id (default 1)"),
      function: z.enum(["read_coils", "read_discrete_inputs", "read_holding_registers", "read_input_registers"]).describe("Read function to call"),
      start: z.number().int().min(0).max(65535).describe("Start address, 0..65535"),
      quantity: z.number().int().min(1).describe("Number of items to read (max 2000 coils, 125 registers)"),
      mode: z.enum(["rtu", "tcp"]).default("rtu").describe("Frame mode: rtu (default) or tcp"),
      transaction_id: z.number().int().min(0).max(65535).default(1).describe("Modbus TCP transaction id (default 1)"),
    },
    async (a) => {
      try {
        return text(await buildReadRequest(a.unit_id, a.function, a.start, a.quantity, a.mode, a.transaction_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "build_write_request",
    "Build a Modbus RTU or TCP write request: single coil, single register, multiple coils or multiple registers, with CRC or MBAP header.",
    {
      unit_id: z.number().int().min(0).max(255).default(1).describe("Modbus unit / slave id (default 1)"),
      function: z.enum(["write_single_coil", "write_single_register", "write_multiple_coils", "write_multiple_registers"]).describe("Write function to call"),
      address: z.number().int().min(0).max(65535).describe("Target address, 0..65535"),
      value: z.number().optional().describe("Single value: 0 or 1 for a coil, 0..65535 for a register"),
      values: z.array(z.number()).optional().describe("Multiple values: 0/1 per coil, 0..65535 per register"),
      mode: z.enum(["rtu", "tcp"]).default("rtu").describe("Frame mode: rtu (default) or tcp"),
      transaction_id: z.number().int().min(0).max(65535).default(1).describe("Modbus TCP transaction id (default 1)"),
    },
    async (a) => {
      try {
        return text(await buildWriteRequest(a.unit_id, a.function, a.address, a.value, a.values, a.mode, a.transaction_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "parse_frame",
    "Parse a Modbus RTU or TCP frame (hex): checks CRC or MBAP length, decodes the function, exception codes, requests and responses.",
    {
      frame: z.string().min(2).describe("Frame bytes in hex, e.g. '01 03 00 00 00 0A C5 CD'"),
      mode: z.enum(["auto", "rtu", "tcp"]).default("auto").describe("Frame mode: auto (default), rtu or tcp"),
    },
    async (a) => {
      try {
        return text(await parseFrame(a.frame, a.mode))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_registers",
    "Decode Modbus register values into uint16, int16, uint32, int32 or float32, with word and byte order options.",
    {
      data: z.string().min(1).describe("Register values ('1, 2') or hex bytes when format is hex ('00 01 00 02')"),
      data_type: z.enum(["uint16", "int16", "uint32", "int32", "float32"]).describe("How to interpret each value"),
      word_order: z.enum(["big", "little"]).default("big").describe("32-bit word order: first register is high word (big) or low word (little)"),
      byte_order: z.enum(["big", "little"]).default("big").describe("Byte order within a register when format is hex"),
      format: z.enum(["registers", "hex"]).default("registers").describe("Input format: register numbers (default) or raw hex bytes"),
    },
    async (a) => {
      try {
        return text(await decodeRegisters(a.data, a.data_type, a.word_order, a.byte_order, a.format))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_registers",
    "Encode numbers into Modbus register values and hex bytes for uint16, int16, uint32, int32 or float32, with word and byte order options.",
    {
      values: z.array(z.number()).min(1).describe("Values to encode, e.g. [1.5]"),
      data_type: z.enum(["uint16", "int16", "uint32", "int32", "float32"]).describe("How to interpret each value"),
      word_order: z.enum(["big", "little"]).default("big").describe("32-bit word order: first register is high word (big) or low word (little)"),
      byte_order: z.enum(["big", "little"]).default("big").describe("Byte order within each register"),
    },
    async (a) => {
      try {
        return text(await encodeRegisters(a.values, a.data_type, a.word_order, a.byte_order))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "crc16",
    "Compute the Modbus CRC-16 (polynomial 0xA001) of hex bytes and show the CRC value and the two little-endian bytes to append.",
    {
      data: z.string().min(1).describe("Hex bytes to checksum"),
    },
    async (a) => {
      try {
        return text(await crc16Hex(a.data))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "append_crc",
    "Append the Modbus RTU CRC-16 to a hex body (unit id + PDU) to form a complete RTU frame.",
    {
      body: z.string().min(1).describe("Hex body without CRC (unit id followed by the PDU)"),
    },
    async (a) => {
      try {
        return text(await appendCrc(a.body))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "build_exception_response",
    "Build a Modbus exception response frame for a unit, function and exception code in RTU or TCP mode.",
    {
      unit_id: z.number().int().min(0).max(255).default(1).describe("Modbus unit id (default 1)"),
      function_code: z.number().int().min(1).max(127).describe("Original function code (1..127)"),
      exception_code: z.number().int().min(1).max(11).describe("Exception code (1..11)"),
      mode: z.enum(["rtu", "tcp"]).default("rtu").describe("Frame mode (default rtu)"),
      transaction_id: z.number().int().min(0).max(65535).default(1).describe("TCP transaction id (default 1)"),
    },
    async (a) => {
      try {
        return text(await buildExceptionResponse(a.unit_id, a.function_code, a.exception_code, a.mode, a.transaction_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "build_mask_write_register",
    "Build a Modbus Mask Write Register request (function 0x16) with address, AND mask and OR mask.",
    {
      unit_id: z.number().int().min(0).max(255).default(1).describe("Modbus unit id (default 1)"),
      address: z.number().int().min(0).max(65535).describe("Register address"),
      and_mask: z.number().int().min(0).max(65535).describe("AND mask (0..65535)"),
      or_mask: z.number().int().min(0).max(65535).describe("OR mask (0..65535)"),
      mode: z.enum(["rtu", "tcp"]).default("rtu").describe("Frame mode (default rtu)"),
      transaction_id: z.number().int().min(0).max(65535).default(1).describe("TCP transaction id (default 1)"),
    },
    async (a) => {
      try {
        return text(await buildMaskWriteRegister(a.unit_id, a.address, a.and_mask, a.or_mask, a.mode, a.transaction_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "build_read_write_registers",
    "Build a Modbus Read/Write Multiple Registers request (function 0x17): read a range and write a list of registers in one frame.",
    {
      unit_id: z.number().int().min(0).max(255).default(1).describe("Modbus unit id (default 1)"),
      read_start: z.number().int().min(0).max(65535).describe("Read start address"),
      read_quantity: z.number().int().min(1).max(125).describe("Registers to read (1..125)"),
      write_start: z.number().int().min(0).max(65535).describe("Write start address"),
      values: z.array(z.number().int().min(0).max(65535)).min(1).max(121).describe("Registers to write (1..121 values, 0..65535)"),
      mode: z.enum(["rtu", "tcp"]).default("rtu").describe("Frame mode (default rtu)"),
      transaction_id: z.number().int().min(0).max(65535).default(1).describe("TCP transaction id (default 1)"),
    },
    async (a) => {
      try {
        return text(await buildReadWriteRegisters(a.unit_id, a.read_start, a.read_quantity, a.write_start, a.values, a.mode, a.transaction_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "build_device_id_request",
    "Build a Modbus Read Device Identification request (function 0x2B, MEI 0x0E) for basic, regular, extended or specific objects.",
    {
      unit_id: z.number().int().min(0).max(255).default(1).describe("Modbus unit id (default 1)"),
      read_device_id_code: z.enum(["basic", "regular", "extended", "specific"]).default("basic").describe("Device id code (default basic)"),
      object_id: z.number().int().min(0).max(255).default(0).describe("First object id (default 0)"),
      mode: z.enum(["rtu", "tcp"]).default("rtu").describe("Frame mode (default rtu)"),
      transaction_id: z.number().int().min(0).max(65535).default(1).describe("TCP transaction id (default 1)"),
    },
    async (a) => {
      try {
        return text(await buildDeviceIdRequest(a.unit_id, a.read_device_id_code, a.object_id, a.mode, a.transaction_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_device_id_response",
    "Decode a Modbus Read Device Identification response frame into device id objects (vendor name, product code, revision, and more).",
    {
      frame: z.string().min(1).describe("Hex RTU or TCP response frame"),
      mode: z.enum(["auto", "rtu", "tcp"]).default("auto").describe("Frame mode (default auto)"),
    },
    async (a) => {
      try {
        return text(await decodeDeviceIdResponse(a.frame, a.mode))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "build_diagnostic_request",
    "Build a Modbus Diagnostics request (function 0x08) with a sub-function and two-byte data value.",
    {
      unit_id: z.number().int().min(0).max(255).default(1).describe("Modbus unit id (default 1)"),
      sub_function: z.number().int().min(0).max(65535).describe("Diagnostics sub-function (0..65535)"),
      data: z.number().int().min(0).max(65535).default(0).describe("Sub-function data (default 0)"),
      mode: z.enum(["rtu", "tcp"]).default("rtu").describe("Frame mode (default rtu)"),
      transaction_id: z.number().int().min(0).max(65535).default(1).describe("TCP transaction id (default 1)"),
    },
    async (a) => {
      try {
        return text(await buildDiagnosticRequest(a.unit_id, a.sub_function, a.data, a.mode, a.transaction_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_coils",
    "Pack a list of 0/1 coil values into Modbus coil payload bytes (LSB first) and show the byte count.",
    {
      values: z.array(z.number().int().min(0).max(1)).min(1).max(1968).describe("Coil values, 0 or 1 (1..1968)"),
    },
    async (a) => {
      try {
        return text(await encodeCoils(a.values))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_coils",
    "Unpack Modbus coil payload bytes (hex) into 0/1 bit values (LSB first), with an optional bit count.",
    {
      data: z.string().min(1).describe("Hex coil bytes"),
      count: z.number().int().min(1).max(1968).optional().describe("Optional number of bits to show"),
    },
    async (a) => {
      try {
        return text(await decodeCoils(a.data, a.count))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_ascii_registers",
    "Encode ASCII text into Modbus registers (two characters per register, big-endian, zero padded) and show registers and bytes.",
    {
      text: z.string().min(1).max(240).describe("ASCII text to encode"),
    },
    async (a) => {
      try {
        return text(await encodeAsciiRegisters(a.text))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_ascii_registers",
    "Decode Modbus registers (decimal list) or hex bytes into ASCII text.",
    {
      data: z.string().min(1).describe("Registers as decimal numbers, or hex bytes when format is hex"),
      format: z.enum(["registers", "hex"]).default("registers").describe("Input format (default registers)"),
    },
    async (a) => {
      try {
        return text(await decodeAsciiRegisters(a.data, a.format))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "float_orders",
    "Show a float32 value in all four Modbus byte/word orders (ABCD, BADC, CDAB, DCBA) with register values and hex bytes.",
    {
      value: z.number().describe("Finite number to encode as float32"),
    },
    async (a) => {
      try {
        return text(await floatOrders(a.value))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "build_custom_request",
    "Build a Modbus request with any function code (1..127) and optional hex data, wrapped as an RTU or TCP frame.",
    {
      unit_id: z.number().int().min(0).max(255).default(1).describe("Modbus unit id (default 1)"),
      function_code: z.number().int().min(1).max(127).describe("Function code (1..127)"),
      data: z.string().default("").describe("Optional hex PDU data (default empty)"),
      mode: z.enum(["rtu", "tcp"]).default("rtu").describe("Frame mode (default rtu)"),
      transaction_id: z.number().int().min(0).max(65535).default(1).describe("TCP transaction id (default 1)"),
    },
    async (a) => {
      try {
        return text(await buildCustomRequest(a.unit_id, a.function_code, a.data, a.mode, a.transaction_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "check_response",
    "Check a Modbus response frame against its request: unit and function match, exception response, byte count or write echo.",
    {
      request_frame: z.string().min(1).describe("Hex request frame"),
      response_frame: z.string().min(1).describe("Hex response frame"),
      mode: z.enum(["auto", "rtu", "tcp"]).default("auto").describe("Frame mode (default auto)"),
    },
    async (a) => {
      try {
        return text(await checkResponse(a.request_frame, a.response_frame, a.mode))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}

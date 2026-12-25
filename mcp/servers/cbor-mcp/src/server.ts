import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { cborFloatHex, cborTagInfo, convertData, decodeCbor, decodeCborBase64, decodeCborDiag, decodeCborSequence, decodeMsgpack, decodeMsgpackBase64, decodeMsgpackExt, decodeMsgpackSequence, decodeMsgpackTimestamp, encodeCbor, encodeCborBase64, encodeCborTag, encodeMsgpack, encodeMsgpackBase64, encodeMsgpackExt, encodeMsgpackTimestamp, identifyBytes } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "cbor-mcp", version: "1.0.0" })
  server.tool(
    "decode_cbor",
    "Decode CBOR bytes (hex) into JSON-like output: integers, floats, strings, arrays, maps, byte strings, tags and simple values.",
    {
      cbor: z.string().min(2).describe("CBOR bytes in hex, e.g. 'a2 61 61 01 61 62 82 02 03'"),
    },
    async (a) => {
      try {
        return text(await decodeCbor(a.cbor))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_cbor",
    "Encode a JSON value (numbers, strings, booleans, null, arrays, objects) as CBOR bytes in hex.",
    {
      json: z.string().min(1).describe("JSON value text, e.g. '{\"a\":1,\"b\":[2,3]}'"),
    },
    async (a) => {
      try {
        return text(await encodeCbor(a.json))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_msgpack",
    "Decode MessagePack bytes (hex) into JSON-like output: integers, floats, strings, arrays, maps, binary and extension values.",
    {
      msgpack: z.string().min(2).describe("MessagePack bytes in hex, e.g. '82 a1 61 01 a1 62 92 02 03'"),
    },
    async (a) => {
      try {
        return text(await decodeMsgpack(a.msgpack))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_msgpack",
    "Encode a JSON value (numbers, strings, booleans, null, arrays, objects) as MessagePack bytes in hex.",
    {
      json: z.string().min(1).describe("JSON value text, e.g. '{\"a\":1,\"b\":[2,3]}'"),
    },
    async (a) => {
      try {
        return text(await encodeMsgpack(a.json))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "convert",
    "Convert bytes from CBOR to MessagePack or from MessagePack to CBOR, keeping byte strings and structure.",
    {
      input: z.string().min(2).describe("Input bytes in hex"),
      from: z.enum(["cbor", "msgpack"]).describe("Input format"),
      to: z.enum(["cbor", "msgpack"]).describe("Output format"),
    },
    async (a) => {
      try {
        return text(await convertData(a.input, a.from, a.to))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_cbor_diag",
    "Decode CBOR bytes (hex) into RFC 8949 diagnostic notation: h'..' byte strings, tags, arrays, maps and text.",
    {
      cbor: z.string().min(1).describe("CBOR bytes in hex"),
    },
    async (a) => {
      try {
        return text(await decodeCborDiag(a.cbor))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_cbor_sequence",
    "Decode a sequence of concatenated CBOR items from one hex string, with byte offsets, kinds and diagnostic values.",
    {
      cbor: z.string().min(1).describe("Concatenated CBOR items in hex"),
    },
    async (a) => {
      try {
        return text(await decodeCborSequence(a.cbor))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_msgpack_sequence",
    "Decode a sequence of concatenated MessagePack items from one hex string, with byte offsets, kinds and values.",
    {
      msgpack: z.string().min(1).describe("Concatenated MessagePack items in hex"),
    },
    async (a) => {
      try {
        return text(await decodeMsgpackSequence(a.msgpack))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "cbor_tag_info",
    "Look up the meaning of a CBOR tag number, or list all known CBOR tags when no number is given.",
    {
      tag: z.number().int().min(0).max(4294967295).optional().describe("Optional CBOR tag number"),
    },
    async (a) => {
      try {
        return text(await cborTagInfo(a.tag))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_cbor_tag",
    "Encode a CBOR tag number around a JSON value into tagged CBOR hex.",
    {
      tag: z.number().int().min(0).max(4294967295).describe("CBOR tag number"),
      value: z.string().describe("JSON value to wrap in the tag"),
    },
    async (a) => {
      try {
        return text(await encodeCborTag(a.tag, a.value))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_cbor_base64",
    "Encode a JSON value as CBOR and return both hex and base64.",
    {
      json: z.string().min(1).describe("JSON value to encode"),
    },
    async (a) => {
      try {
        return text(await encodeCborBase64(a.json))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_cbor_base64",
    "Decode base64-encoded CBOR into JSON-like output with the top-level kind.",
    {
      base64: z.string().min(1).describe("Base64 CBOR bytes"),
    },
    async (a) => {
      try {
        return text(await decodeCborBase64(a.base64))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_msgpack_base64",
    "Encode a JSON value as MessagePack and return both hex and base64.",
    {
      json: z.string().min(1).describe("JSON value to encode"),
    },
    async (a) => {
      try {
        return text(await encodeMsgpackBase64(a.json))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_msgpack_base64",
    "Decode base64-encoded MessagePack into JSON-like output with the top-level kind.",
    {
      base64: z.string().min(1).describe("Base64 MessagePack bytes"),
    },
    async (a) => {
      try {
        return text(await decodeMsgpackBase64(a.base64))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_msgpack_timestamp",
    "Encode a MessagePack timestamp extension (type -1) from seconds and nanoseconds using 32-bit, 64-bit or 96-bit form.",
    {
      seconds: z.number().int().describe("Unix time in seconds (may be negative)"),
      nanoseconds: z.number().int().min(0).max(999999999).default(0).describe("Nanoseconds 0..999999999 (default 0)"),
    },
    async (a) => {
      try {
        return text(await encodeMsgpackTimestamp(a.seconds, a.nanoseconds))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_msgpack_timestamp",
    "Decode a MessagePack timestamp extension (fixext4, fixext8 or ext8 type -1) into seconds, nanoseconds and an ISO 8601 time.",
    {
      data: z.string().min(1).describe("Hex timestamp extension bytes"),
    },
    async (a) => {
      try {
        return text(await decodeMsgpackTimestamp(a.data))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_msgpack_ext",
    "Encode a MessagePack extension value with a type (-128..127) and a hex payload, choosing the smallest ext or fixext form.",
    {
      type: z.number().int().min(-128).max(127).describe("Extension type (-128..127; -1 is timestamp)"),
      payload_hex: z.string().default("").describe("Extension payload in hex (may be empty)"),
    },
    async (a) => {
      try {
        return text(await encodeMsgpackExt(a.type, a.payload_hex))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_msgpack_ext",
    "Decode one MessagePack extension value: format, signed type (with timestamp name), payload hex and trailing bytes.",
    {
      data: z.string().min(1).describe("Hex ext or fixext bytes"),
    },
    async (a) => {
      try {
        return text(await decodeMsgpackExt(a.data))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "cbor_float_hex",
    "Encode a number or special value (NaN, Infinity, -Infinity, -0) as a CBOR half, single or double precision float.",
    {
      value: z.string().min(1).describe("Number text, NaN, Infinity or -Infinity"),
      precision: z.enum(["half", "single", "double"]).default("double").describe("Float precision (default double)"),
    },
    async (a) => {
      try {
        return text(await cborFloatHex(a.value, a.precision))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "identify_bytes",
    "Check whether hex bytes are valid CBOR, MessagePack, JSON or UTF-8 text, with the kind and trailing-byte notes.",
    {
      data: z.string().min(1).describe("Bytes in hex to check"),
    },
    async (a) => {
      try {
        return text(await identifyBytes(a.data))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}

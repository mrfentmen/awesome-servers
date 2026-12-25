import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { base64ToHex, decodeDelimited, decodeIeee754, decodePacked, decodeVarint, decodeVarintList, decodeWire, encodeDelimited, encodeField, encodeGroup, encodeIeee754, encodeMessage, encodePacked, encodeVarint, frameGrpc, hexToBase64, parseGrpcFrames, wireTypeInfo, zigzagDecode, zigzagEncode } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "protobuf-wire-mcp", version: "1.0.0" })
  server.tool(
    "decode_wire",
    "Decode schema-less Protobuf wire bytes (hex) into fields: varints, fixed32/64, strings, nested messages, groups and length-delimited bytes.",
    {
      hex: z.string().min(2).describe("Protobuf wire bytes in hex, e.g. '08 96 01 12 07 74 65 73 74 69 6E 67'"),
    },
    async (a) => {
      try {
        return text(await decodeWire(a.hex))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_field",
    "Encode one Protobuf field (field number, wire type, value) into wire bytes in hex.",
    {
      field_number: z.number().int().min(1).max(536870911).describe("Field number, e.g. 1"),
      wire_type: z.enum(["varint", "fixed64", "length_delimited", "fixed32"]).describe("Wire type of the field"),
      value: z.string().describe("Value as text: decimal integer, 0x-prefixed hex for fixed types, text or hex for length-delimited"),
      encoding: z.enum(["text", "hex"]).default("text").describe("For length_delimited values: treat value as text (default) or hex"),
    },
    async (a) => {
      try {
        return text(await encodeField(a.field_number, a.wire_type, a.value, a.encoding))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_varint",
    "Encode a non-negative integer (decimal text) as a Protobuf varint in hex.",
    {
      value: z.string().min(1).describe("Unsigned 64-bit integer in decimal, e.g. 300"),
    },
    async (a) => {
      try {
        return text(await encodeVarint(a.value))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_varint",
    "Decode a Protobuf varint from hex: value, bytes used, signed int64 view and trailing bytes.",
    {
      hex: z.string().min(2).describe("Varint bytes in hex, e.g. 'AC 02'"),
    },
    async (a) => {
      try {
        return text(await decodeVarint(a.hex))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "zigzag_encode",
    "Encode a signed integer (decimal text) with Protobuf zigzag encoding into a varint in hex.",
    {
      value: z.string().min(1).describe("Signed 64-bit integer in decimal, e.g. -1"),
    },
    async (a) => {
      try {
        return text(await zigzagEncode(a.value))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "zigzag_decode",
    "Decode a Protobuf zigzag-encoded unsigned value (decimal text) back to a signed integer.",
    {
      value: z.string().min(1).describe("Zigzag unsigned integer in decimal, e.g. 1"),
    },
    async (a) => {
      try {
        return text(await zigzagDecode(a.value))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "wire_type_info",
    "Look up one protobuf wire type (0-5) or list all wire types with the field types they carry.",
    {
      wire_type: z.number().int().min(0).max(5).optional().describe("Optional wire type 0-5"),
    },
    async (a) => {
      try {
        return text(await wireTypeInfo(a.wire_type))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_packed",
    "Encode a packed repeated scalar field (varint, fixed64 or fixed32) from comma-separated decimal values.",
    {
      field_number: z.number().int().min(1).max(536870911).describe("Field number"),
      wire_type: z.enum(["varint", "fixed64", "fixed32"]).describe("Packed scalar wire type"),
      values: z.string().min(1).describe("Comma or space separated decimal values"),
    },
    async (a) => {
      try {
        return text(await encodePacked(a.field_number, a.wire_type, a.values))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_packed",
    "Decode the payload bytes of a packed repeated field (varint, fixed64 or fixed32) into values.",
    {
      wire_type: z.enum(["varint", "fixed64", "fixed32"]).describe("Packed scalar wire type"),
      data: z.string().min(1).describe("Packed payload bytes in hex (without key and length)"),
    },
    async (a) => {
      try {
        return text(await decodePacked(a.wire_type, a.data))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_message",
    "Encode a whole protobuf message from a JSON array of {field, wire, value, encoding?} objects into wire hex.",
    {
      fields: z.string().min(1).describe("JSON array of {field, wire, value} objects; encoding is utf8 (default) or hex"),
    },
    async (a) => {
      try {
        return text(await encodeMessage(a.fields))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_delimited",
    "Prefix a protobuf message (hex) with its varint length, as used for stream concatenation.",
    {
      hex: z.string().min(1).describe("Protobuf message bytes in hex"),
    },
    async (a) => {
      try {
        return text(await encodeDelimited(a.hex))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_delimited",
    "Split one or more varint length-delimited protobuf messages and list each record's length and hex.",
    {
      hex: z.string().min(1).describe("Length-delimited records in hex"),
    },
    async (a) => {
      try {
        return text(await decodeDelimited(a.hex))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "frame_grpc",
    "Wrap a protobuf message (hex) in a gRPC 5-byte length-prefixed frame with a compression flag.",
    {
      message_hex: z.string().min(1).describe("Protobuf message bytes in hex"),
      compressed: z.boolean().default(false).describe("Set the compression flag byte to 1 (default false)"),
    },
    async (a) => {
      try {
        return text(await frameGrpc(a.message_hex, a.compressed))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "parse_grpc_frames",
    "Parse one or more gRPC length-prefixed frames into compression flag, length and payload hex.",
    {
      data: z.string().min(1).describe("gRPC frame bytes in hex"),
    },
    async (a) => {
      try {
        return text(await parseGrpcFrames(a.data))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "hex_to_base64",
    "Convert hex bytes to standard base64.",
    {
      hex: z.string().min(1).describe("Bytes in hex"),
    },
    async (a) => {
      try {
        return text(await hexToBase64(a.hex))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "base64_to_hex",
    "Convert standard base64 to uppercase spaced hex.",
    {
      base64: z.string().min(1).describe("Base64 text"),
    },
    async (a) => {
      try {
        return text(await base64ToHex(a.base64))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_ieee754",
    "Encode a number or special value (NaN, Infinity, -Infinity) as little-endian IEEE 754 single or double bytes.",
    {
      value: z.string().min(1).describe("Number text, NaN, Infinity or -Infinity"),
      precision: z.enum(["single", "double"]).default("double").describe("Float width (default double)"),
    },
    async (a) => {
      try {
        return text(await encodeIeee754(a.value, a.precision))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_ieee754",
    "Decode little-endian IEEE 754 single or double bytes from hex into a number or special value.",
    {
      hex: z.string().min(1).describe("Little-endian float bytes in hex"),
      precision: z.enum(["single", "double"]).default("double").describe("Float width (default double)"),
    },
    async (a) => {
      try {
        return text(await decodeIeee754(a.hex, a.precision))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_varint_list",
    "Decode a sequence of concatenated varints from hex with byte offsets and encoded lengths.",
    {
      hex: z.string().min(1).describe("Concatenated varints in hex"),
    },
    async (a) => {
      try {
        return text(await decodeVarintList(a.hex))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_group",
    "Encode a deprecated proto2 group: start-group key, inner message bytes and matching end-group key.",
    {
      field_number: z.number().int().min(1).max(536870911).describe("Group field number"),
      inner_hex: z.string().default("").describe("Inner message bytes in hex (may be empty)"),
    },
    async (a) => {
      try {
        return text(await encodeGroup(a.field_number, a.inner_hex))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}

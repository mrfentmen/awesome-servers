import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { buildIAm, buildReadProperty, buildReadPropertyMultiple, buildSubscribeCov, buildWhoIs, buildWriteProperty, decodeApdu, decodeBacnetDate, decodeBacnetTime, decodeNpdu, decodeObjectId, decodeValue, encodeBacnetDate, encodeBacnetTime, encodeBitString, encodeObjectId, encodeValue, objectTypeLookup, parsePacket, propertyIdLookup } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "bacnet-mcp", version: "1.0.0" })
  server.tool(
    "parse_packet",
    "Parse a BACnet/IP frame in hex: BVLC header, NPDU routing fields and APDU type, invoke id and service name.",
    {
      packet: z.string().min(8).describe("BACnet/IP frame bytes in hex, e.g. '81 0B 00 0C 01 20 FF FF 00 FF 10 08'"),
    },
    async (a) => {
      try {
        return text(await parsePacket(a.packet))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_object_id",
    "Decode a 32-bit BACnet object identifier (decimal or 0x hex) into object type name and instance number.",
    {
      value: z.string().min(1).describe("Object identifier as decimal or 0x hex, e.g. 33554692 or 0x02000104"),
    },
    async (a) => {
      try {
        return text(await decodeObjectId(a.value))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_object_id",
    "Encode a BACnet object type name (or number) and instance into a 32-bit object identifier.",
    {
      object_type: z.string().min(1).describe("Object type name such as analog-input, device or schedule, or a number"),
      instance: z.number().int().min(0).max(4194303).describe("Object instance 0..4194303"),
    },
    async (a) => {
      try {
        return text(await encodeObjectId(a.object_type, a.instance))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_value",
    "Decode one or more BACnet application-tagged values from hex: boolean, unsigned, signed, real, double, strings, enumerated, date, time, object id and context tags.",
    {
      value: z.string().min(2).describe("Encoded value bytes in hex, e.g. '21 96' for unsigned 150"),
    },
    async (a) => {
      try {
        return text(await decodeValue(a.value))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_value",
    "Encode a typed BACnet value to its application-tagged hex bytes.",
    {
      type: z.enum(["null", "boolean", "unsigned", "signed", "real", "double", "octet-string", "character-string", "enumerated", "object-id"]).describe("BACnet application value type"),
      value: z.string().describe("Value as text: true/false, a number, hex for octet-string, text for character-string, decimal object id for object-id"),
    },
    async (a) => {
      try {
        return text(await encodeValue(a.type, a.value))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "build_who_is",
    "Build a BACnet/IP Who-Is frame in hex, global broadcast or limited to a device instance range.",
    {
      low_limit: z.number().int().min(0).max(4194303).optional().describe("Lowest device instance for a ranged Who-Is"),
      high_limit: z.number().int().min(0).max(4194303).optional().describe("Highest device instance for a ranged Who-Is"),
    },
    async (a) => {
      try {
        return text(await buildWhoIs(a.low_limit, a.high_limit))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "build_i_am",
    "Build a BACnet/IP I-Am unconfirmed request frame for a device instance with max APDU, segmentation and vendor id.",
    {
      device_instance: z.number().int().min(0).max(4194303).describe("Device instance (0..4194303)"),
      max_apdu: z.number().int().default(1024).describe("Max APDU size: 50, 128, 206, 480, 1024 or 1476 (default 1024)"),
      segmentation: z.number().int().min(0).max(3).default(0).describe("Segmentation support 0..3 (default 0)"),
      vendor_id: z.number().int().min(0).max(65535).default(0).describe("Vendor id (default 0)"),
    },
    async (a) => {
      try {
        return text(await buildIAm(a.device_instance, a.max_apdu, a.segmentation, a.vendor_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "build_read_property",
    "Build a BACnet/IP ReadProperty request frame for an object, instance and property (name or number), with optional array index.",
    {
      object_type: z.string().min(1).describe("Object type name (analog-input, device, ...) or number"),
      instance: z.number().int().min(0).max(4194303).describe("Object instance"),
      property: z.string().min(1).describe("Property name (present-value, units, ...) or number"),
      array_index: z.number().int().min(0).max(4294967295).optional().describe("Optional array index"),
      invoke_id: z.number().int().min(0).max(255).default(1).describe("Invoke id (default 1)"),
    },
    async (a) => {
      try {
        return text(await buildReadProperty(a.object_type, a.instance, a.property, a.array_index, a.invoke_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "build_read_property_multiple",
    "Build a BACnet/IP ReadPropertyMultiple request frame for one object and a list of properties.",
    {
      object_type: z.string().min(1).describe("Object type name or number"),
      instance: z.number().int().min(0).max(4194303).describe("Object instance"),
      properties: z.array(z.string().min(1)).min(1).max(64).describe("Property names or numbers"),
      invoke_id: z.number().int().min(0).max(255).default(1).describe("Invoke id (default 1)"),
    },
    async (a) => {
      try {
        return text(await buildReadPropertyMultiple(a.object_type, a.instance, a.properties, a.invoke_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "build_write_property",
    "Build a BACnet/IP WriteProperty request frame with an application-tagged value and optional priority (1..16).",
    {
      object_type: z.string().min(1).describe("Object type name or number"),
      instance: z.number().int().min(0).max(4194303).describe("Object instance"),
      property: z.string().min(1).describe("Property name or number"),
      value_type: z.enum(["null", "boolean", "unsigned", "signed", "real", "double", "octet-string", "character-string", "enumerated", "object-id"]).describe("Application value type"),
      value: z.string().describe("Value text for the chosen type"),
      priority: z.number().int().min(1).max(16).optional().describe("Optional priority 1..16"),
      invoke_id: z.number().int().min(0).max(255).default(1).describe("Invoke id (default 1)"),
    },
    async (a) => {
      try {
        return text(await buildWriteProperty(a.object_type, a.instance, a.property, a.value_type, a.value, a.priority, a.invoke_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "build_subscribe_cov",
    "Build a BACnet/IP SubscribeCOV request frame; lifetime 0 builds the unsubscribe form.",
    {
      process_id: z.number().int().min(0).max(4294967295).default(1).describe("Subscriber process id (default 1)"),
      object_type: z.string().min(1).describe("Object type name or number"),
      instance: z.number().int().min(0).max(4194303).describe("Object instance"),
      confirmed: z.boolean().default(true).describe("Issue confirmed notifications (default true)"),
      lifetime: z.number().int().min(0).max(4294967295).default(300).describe("Lifetime in seconds; 0 means unsubscribe (default 300)"),
      invoke_id: z.number().int().min(0).max(255).default(1).describe("Invoke id (default 1)"),
    },
    async (a) => {
      try {
        return text(await buildSubscribeCov(a.process_id, a.object_type, a.instance, a.confirmed, a.lifetime, a.invoke_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_bacnet_time",
    "Encode a BACnet time application value (hour, minute, second, hundredths) into tagged hex.",
    {
      hour: z.number().int().min(0).max(23).describe("Hour 0..23"),
      minute: z.number().int().min(0).max(59).describe("Minute 0..59"),
      second: z.number().int().min(0).max(59).describe("Second 0..59"),
      hundredths: z.number().int().min(0).max(99).default(0).describe("Hundredths of a second 0..99 (default 0)"),
    },
    async (a) => {
      try {
        return text(await encodeBacnetTime(a.hour, a.minute, a.second, a.hundredths))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_bacnet_time",
    "Decode a BACnet application-tagged time value from hex into hour, minute, second and hundredths.",
    {
      data: z.string().min(1).describe("Hex bytes of a tagged BACnet time"),
    },
    async (a) => {
      try {
        return text(await decodeBacnetTime(a.data))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_bacnet_date",
    "Encode a BACnet date application value (year, month, day, optional day of week) into tagged hex.",
    {
      year: z.number().int().min(1900).max(2155).describe("Year 1900..2155"),
      month: z.number().int().min(1).max(12).describe("Month 1..12"),
      day: z.number().int().min(1).max(31).describe("Day 1..31"),
      day_of_week: z.number().int().min(1).max(255).default(255).describe("Day of week 1=Monday..7=Sunday, 255 unspecified (default 255)"),
    },
    async (a) => {
      try {
        return text(await encodeBacnetDate(a.year, a.month, a.day, a.day_of_week))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_bacnet_date",
    "Decode a BACnet application-tagged date value from hex into year, month, day and day of week.",
    {
      data: z.string().min(1).describe("Hex bytes of a tagged BACnet date"),
    },
    async (a) => {
      try {
        return text(await decodeBacnetDate(a.data))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_bit_string",
    "Encode a string of 0/1 bits into a BACnet application-tagged bit string (tag 8) with the unused-bits count.",
    {
      bits: z.string().max(512).describe("Bit string of 0 and 1 characters"),
    },
    async (a) => {
      try {
        return text(await encodeBitString(a.bits))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_apdu",
    "Decode a raw BACnet APDU in hex (without BVLC/NPDU): type, flags, max segments/APDU, invoke id and service name.",
    {
      apdu: z.string().min(1).describe("Hex APDU bytes"),
    },
    async (a) => {
      try {
        return text(await decodeApdu(a.apdu))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_npdu",
    "Decode a raw BACnet NPDU in hex: version, control flags, destination/source routing fields, hop count and APDU hex.",
    {
      npdu: z.string().min(1).describe("Hex NPDU bytes"),
    },
    async (a) => {
      try {
        return text(await decodeNpdu(a.npdu))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "property_id_lookup",
    "Look up a BACnet property identifier by name or number and show its id, hex and unsigned tag bytes.",
    {
      property: z.string().min(1).describe("Property name (present-value, units, ...) or number"),
    },
    async (a) => {
      try {
        return text(await propertyIdLookup(a.property))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "object_type_lookup",
    "Look up a BACnet object type by name or number and show its id and an example object identifier.",
    {
      query: z.string().min(1).describe("Object type name or number"),
    },
    async (a) => {
      try {
        return text(await objectTypeLookup(a.query))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}

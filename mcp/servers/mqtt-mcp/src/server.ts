import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { decodeFixedHeader, decodeRemainingLength, encodeAck, encodeConnack, encodeConnect, encodeControl, encodePublish, encodePublishBinary, encodeRemainingLength, encodeSuback, encodeSubscribe, encodeUnsuback, encodeUnsubscribe, matchingSubscriptions, parsePacket, parsePacketStream, topicFilterOverlap, topicMatch, topicTree, topicValidate } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "mqtt-mcp", version: "1.0.0" })
  server.tool(
    "encode_connect",
    "Build an MQTT 3.1.1 CONNECT packet in hex: client id, clean session, keepalive, optional username, password and will.",
    {
      client_id: z.string().min(1).max(200).describe("MQTT client id"),
      clean_session: z.boolean().default(true).describe("Clean session flag (default true)"),
      keepalive: z.number().int().min(0).max(65535).default(60).describe("Keepalive seconds (default 60)"),
      username: z.string().optional().describe("Optional username"),
      password: z.string().optional().describe("Optional password (sent as MQTT binary data)"),
      will_topic: z.string().optional().describe("Optional will topic"),
      will_message: z.string().optional().describe("Optional will message"),
      will_qos: z.number().int().min(0).max(2).default(0).describe("Will QoS 0, 1 or 2 (default 0)"),
      will_retain: z.boolean().default(false).describe("Will retain flag (default false)"),
    },
    async (a) => {
      try {
        return text(await encodeConnect(a.client_id, a.clean_session, a.keepalive, a.username, a.password, a.will_topic, a.will_message, a.will_qos, a.will_retain))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_publish",
    "Build an MQTT 3.1.1 PUBLISH packet in hex: topic, text payload, QoS, retain, dup and packet id.",
    {
      topic: z.string().min(1).max(300).describe("Topic to publish to (no + or # wildcards)"),
      payload: z.string().default("").describe("Text payload (UTF-8)"),
      qos: z.number().int().min(0).max(2).default(0).describe("QoS 0, 1 or 2 (default 0)"),
      retain: z.boolean().default(false).describe("Retain flag (default false)"),
      dup: z.boolean().default(false).describe("DUP flag (default false)"),
      packet_id: z.number().int().min(1).max(65535).default(1).describe("Packet id when QoS is 1 or 2 (default 1)"),
    },
    async (a) => {
      try {
        return text(await encodePublish(a.topic, a.payload, a.qos, a.retain, a.dup, a.packet_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_subscribe",
    "Build an MQTT 3.1.1 SUBSCRIBE packet in hex for one or more topic filters.",
    {
      topics: z.array(z.string()).min(1).describe("Topic filters to subscribe to, e.g. ['sensors/#']"),
      qos: z.number().int().min(0).max(2).default(0).describe("Requested QoS 0, 1 or 2 (default 0)"),
      packet_id: z.number().int().min(1).max(65535).default(1).describe("Packet id (default 1)"),
    },
    async (a) => {
      try {
        return text(await encodeSubscribe(a.topics, a.qos, a.packet_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_unsubscribe",
    "Build an MQTT 3.1.1 UNSUBSCRIBE packet in hex for one or more topic filters.",
    {
      topics: z.array(z.string()).min(1).describe("Topic filters to unsubscribe from"),
      packet_id: z.number().int().min(1).max(65535).default(1).describe("Packet id (default 1)"),
    },
    async (a) => {
      try {
        return text(await encodeUnsubscribe(a.topics, a.packet_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_ack",
    "Build an MQTT 3.1.1 acknowledgement packet in hex: PUBACK, PUBREC, PUBREL or PUBCOMP.",
    {
      type: z.enum(["puback", "pubrec", "pubrel", "pubcomp"]).describe("Acknowledgement packet type"),
      packet_id: z.number().int().min(1).max(65535).default(1).describe("Packet id to acknowledge (default 1)"),
    },
    async (a) => {
      try {
        return text(await encodeAck(a.type, a.packet_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "parse_packet",
    "Parse an MQTT 3.1.1 packet from hex: type, flags, remaining length and fields for CONNECT, CONNACK, PUBLISH, SUBSCRIBE, SUBACK, UNSUBSCRIBE and acks.",
    {
      packet: z.string().min(2).describe("MQTT packet bytes in hex, e.g. '30 07 00 03 61 2F 62 68 69'"),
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
    "topic_match",
    "Check whether an MQTT topic name matches a topic filter with + and # wildcards.",
    {
      filter: z.string().min(1).describe("Topic filter, e.g. 'sensors/+/temp' or 'logs/#'"),
      topic: z.string().min(1).describe("Concrete topic name, e.g. 'sensors/kitchen/temp'"),
    },
    async (a) => {
      try {
        return text(await topicMatch(a.filter, a.topic))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "topic_validate",
    "Validate an MQTT topic name or topic filter: length limit, null characters and wildcard placement rules, with the level count.",
    {
      input: z.string().describe("Topic name or topic filter to validate"),
      kind: z.enum(["name", "filter"]).default("filter").describe("Check as a publish topic name or a subscription filter (default filter)"),
    },
    async (a) => {
      try {
        return text(await topicValidate(a.input, a.kind))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "matching_subscriptions",
    "List which MQTT topic filters from a set match a topic name, with separate matching and non-matching lists.",
    {
      topic: z.string().min(1).describe("Topic name to test"),
      filters: z.array(z.string().min(1)).min(1).max(100).describe("Topic filters to test"),
    },
    async (a) => {
      try {
        return text(await matchingSubscriptions(a.topic, a.filters))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_control",
    "Build an MQTT 3.1.1 PINGREQ, PINGRESP or DISCONNECT packet in hex.",
    {
      type: z.enum(["pingreq", "pingresp", "disconnect"]).describe("Control packet type"),
    },
    async (a) => {
      try {
        return text(await encodeControl(a.type))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_publish_binary",
    "Build an MQTT 3.1.1 PUBLISH packet with a binary payload given as hex, plus QoS, retain and dup flags.",
    {
      topic: z.string().min(1).max(300).describe("Topic to publish to (no wildcards)"),
      payload_hex: z.string().default("").describe("Payload bytes in hex (may be empty)"),
      qos: z.number().int().min(0).max(2).default(0).describe("QoS 0, 1 or 2 (default 0)"),
      retain: z.boolean().default(false).describe("Retain flag (default false)"),
      dup: z.boolean().default(false).describe("Dup flag (default false)"),
      packet_id: z.number().int().min(1).max(65535).default(1).describe("Packet id for QoS above 0 (default 1)"),
    },
    async (a) => {
      try {
        return text(await encodePublishBinary(a.topic, a.payload_hex, a.qos, a.retain, a.dup, a.packet_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "parse_packet_stream",
    "Parse several concatenated MQTT packets from one hex stream and decode each packet with its byte offset.",
    {
      stream: z.string().min(1).describe("Hex stream containing one or more MQTT packets"),
    },
    async (a) => {
      try {
        return text(await parsePacketStream(a.stream))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_fixed_header",
    "Decode an MQTT fixed header: packet type, flags (DUP/QoS/RETAIN for PUBLISH), remaining length and total size.",
    {
      packet: z.string().min(1).describe("Hex packet (at least the fixed header)"),
    },
    async (a) => {
      try {
        return text(await decodeFixedHeader(a.packet))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "topic_filter_overlap",
    "Check whether two MQTT topic filters can both match at least one common topic, including $ topic rules.",
    {
      filter_a: z.string().min(1).describe("First topic filter"),
      filter_b: z.string().min(1).describe("Second topic filter"),
    },
    async (a) => {
      try {
        return text(await topicFilterOverlap(a.filter_a, a.filter_b))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_connack",
    "Build an MQTT 3.1.1 CONNACK packet with session present flag and return code.",
    {
      session_present: z.boolean().default(false).describe("Session present flag (default false)"),
      return_code: z.number().int().min(0).max(5).default(0).describe("CONNACK return code 0..5 (default 0)"),
    },
    async (a) => {
      try {
        return text(await encodeConnack(a.session_present, a.return_code))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_suback",
    "Build an MQTT 3.1.1 SUBACK packet for a packet id and a list of return codes (0, 1, 2 or 128).",
    {
      packet_id: z.number().int().min(1).max(65535).describe("Packet id"),
      codes: z.array(z.number().int()).min(1).max(100).describe("Return codes: 0, 1, 2 or 128"),
    },
    async (a) => {
      try {
        return text(await encodeSuback(a.packet_id, a.codes))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_unsuback",
    "Build an MQTT 3.1.1 UNSUBACK packet for a packet id.",
    {
      packet_id: z.number().int().min(1).max(65535).describe("Packet id"),
    },
    async (a) => {
      try {
        return text(await encodeUnsuback(a.packet_id))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "encode_remaining_length",
    "Encode an MQTT remaining length value (0..268435455) as varint bytes and show how many bytes it uses.",
    {
      value: z.number().int().min(0).max(268435455).describe("Remaining length value"),
    },
    async (a) => {
      try {
        return text(await encodeRemainingLength(a.value))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_remaining_length",
    "Decode an MQTT remaining length varint from hex and show the value, bytes used and trailing bytes.",
    {
      data: z.string().min(1).describe("Hex bytes starting with the remaining length field"),
    },
    async (a) => {
      try {
        return text(await decodeRemainingLength(a.data))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "topic_tree",
    "Build an indented topic tree from a list of MQTT topic filters, marking filter end points.",
    {
      filters: z.array(z.string().min(1)).min(1).max(100).describe("Topic filters to arrange"),
    },
    async (a) => {
      try {
        return text(await topicTree(a.filters))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}

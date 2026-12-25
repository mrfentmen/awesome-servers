import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { encodeConnect, encodePublish, encodeSubscribe, encodeUnsubscribe, encodeAck, parsePacket, topicMatch, topicValidate, matchingSubscriptions, encodeControl, encodePublishBinary, parsePacketStream, decodeFixedHeader, topicFilterOverlap, encodeConnack, encodeSuback, encodeUnsuback, encodeRemainingLength, decodeRemainingLength, topicTree } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const hexOf = (out) => out.match(/Packet \(hex\): (.*)/)[1]

test("encode_connect builds MQTT 3.1.1 CONNECT with flags and payload", () => {
  const out = encodeConnect("client-1")
  assert.equal(hexOf(out), "10 14 00 04 4D 51 54 54 04 02 00 3C 00 08 63 6C 69 65 6E 74 2D 31")
  const full = encodeConnect("c", false, 30, "user", "pass", "will/topic", "bye", 1, true)
  const parsed = parsePacket(hexOf(full))
  assert.ok(parsed.includes("Protocol: MQTT"))
  assert.ok(parsed.includes("Clean session: no"))
  assert.ok(parsed.includes("Keepalive: 30s"))
  assert.ok(parsed.includes("Client id: c"))
  assert.ok(parsed.includes("Will topic: will/topic"))
  assert.ok(parsed.includes("Will QoS: 1"))
  assert.ok(parsed.includes("Will retain: yes"))
  assert.ok(parsed.includes("Will message: bye"))
  assert.ok(parsed.includes("Username: user"))
  assert.ok(parsed.includes("Password: set (4 bytes)"))
  assert.throws(() => encodeConnect(""), /client_id must not be empty/)
  assert.throws(() => encodeConnect("c", true, 70000), /keepalive must be an integer/)
})

test("encode_publish builds QoS 0, 1 and retained packets", () => {
  assert.equal(hexOf(encodePublish("a/b", "hi")), "30 07 00 03 61 2F 62 68 69")
  assert.equal(hexOf(encodePublish("a/b", "hi", 1, false, false, 5)), "32 09 00 03 61 2F 62 00 05 68 69")
  assert.ok(hexOf(encodePublish("a/b", "", 0, true)).startsWith("31 05"))
  const parsed = parsePacket(hexOf(encodePublish("a/b", "hi", 1, false, false, 5)))
  assert.ok(parsed.includes("Type: PUBLISH (3)"))
  assert.ok(parsed.includes("Flags: DUP=0 QoS=1 RETAIN=0"))
  assert.ok(parsed.includes("Topic: a/b"))
  assert.ok(parsed.includes("Packet id: 5"))
  assert.ok(parsed.includes("Payload: hi"))
  assert.throws(() => encodePublish("a/#", "x"), /must not contain wildcards/)
  assert.throws(() => encodePublish("a/b", "x", 1, false, false, 0), /packet_id must be an integer/)
})

test("subscribe, unsubscribe and ack packets encode and parse", () => {
  assert.equal(hexOf(encodeSubscribe(["a/b"], 1, 3)), "82 08 00 03 00 03 61 2F 62 01")
  const sub = parsePacket(hexOf(encodeSubscribe(["a/b", "c/#"], 1, 3)))
  assert.ok(sub.includes("Type: SUBSCRIBE (8)"))
  assert.ok(sub.includes("Topic filter: a/b (QoS 1)"))
  assert.ok(sub.includes("Topic filter: c/# (QoS 1)"))
  assert.equal(hexOf(encodeUnsubscribe(["a/b"], 2)), "A2 07 00 02 00 03 61 2F 62")
  assert.equal(hexOf(encodeAck("pubrel", 5)), "62 02 00 05")
  assert.equal(hexOf(encodeAck("puback", 9)), "40 02 00 09")
  assert.ok(parsePacket("90 04 00 01 00 80").includes("Return code: 128 — Failure"))
  assert.ok(parsePacket("20 02 00 00").includes("Connection accepted"))
  assert.ok(parsePacket("D0 00").includes("Type: PINGRESP (13)"))
  assert.throws(() => encodeAck("connack", 1), /type must be one of/)
  assert.throws(() => encodeSubscribe([], 0), /at least one topic filter/)
})

test("parse_packet rejects malformed and truncated packets", () => {
  assert.throws(() => parsePacket("30 05 00 03 61"), /truncated packet/)
  assert.throws(() => parsePacket("00 00"), /unknown MQTT packet type 0/)
  assert.throws(() => parsePacket("F0 00"), /unknown MQTT packet type 15/)
  assert.throws(() => parsePacket("30 80 80 80 80 00"), /more than 4 bytes/)
  assert.throws(() => parsePacket("zz"), /non-hex/)
  assert.ok(parsePacket("30 07 00 03 61 2F 62 68 69 FF").includes("trailing byte"))
})

test("topic_match applies MQTT wildcard rules", () => {
  assert.ok(topicMatch("sport/tennis/player1/#", "sport/tennis/player1").includes("Match: yes"))
  assert.ok(topicMatch("sport/tennis/player1/#", "sport/tennis/player1/ranking").includes("Match: yes"))
  assert.ok(topicMatch("sport/tennis/player1/#", "sport/tennis/player2").includes("Match: no"))
  assert.ok(topicMatch("sport/+/player1", "sport/tennis/player1").includes("Match: yes"))
  assert.ok(topicMatch("sport/+/player1", "sport/tennis/player2").includes("Match: no"))
  assert.ok(topicMatch("+/+", "a/b").includes("Match: yes"))
  assert.ok(topicMatch("+/+", "a").includes("Match: no"))
  assert.ok(topicMatch("#", "$SYS/broker").includes("Match: no"))
  assert.ok(topicMatch("$SYS/#", "$SYS/broker/load").includes("Match: yes"))
  assert.throws(() => topicMatch("a/#/b", "a/x/b"), /invalid topic filter/)
  assert.throws(() => topicMatch("a/b", ""), /topic must not be empty/)
})
test("topic validation, subscriptions, overlap and tree helpers", () => {
  const ok = topicValidate("sensors/+/temp", "filter")
  assert.ok(ok.includes("Valid: yes"))
  assert.ok(ok.includes("Wildcards: single-level +"))
  const bad = topicValidate("a/#/b", "filter")
  assert.ok(bad.includes("Valid: no"))
  assert.ok(bad.includes("# must be the whole last level"))
  const badName = topicValidate("a/+/c", "name")
  assert.ok(badName.includes("Valid: no"))
  assert.ok(badName.includes("must not contain + or #"))
  assert.ok(topicValidate("", "name").includes("Valid: no"))
  assert.throws(() => topicValidate("a", "bogus"), /kind must be/)
  const m = matchingSubscriptions("a/b/c", ["a/+/c", "a/#", "b/#", "a/b"])
  assert.ok(m.includes("Matching (2):"))
  assert.ok(m.includes("  a/+/c"))
  assert.ok(m.includes("  a/#"))
  assert.ok(m.includes("Not matching (2):"))
  assert.ok(topicFilterOverlap("a/+/c", "a/#").includes("Overlap: yes"))
  assert.ok(topicFilterOverlap("a/b", "a/c").includes("Overlap: no"))
  assert.ok(topicFilterOverlap("#", "$SYS/#").includes("Overlap: no"))
  assert.ok(topicFilterOverlap("+/x", "a/+").includes("Overlap: yes"))
  const tree = topicTree(["a/b/c", "a/+/d", "a/#"])
  assert.ok(tree.includes("  # *"))
  assert.ok(tree.includes("  +"))
  assert.ok(tree.includes("    d *"))
  assert.ok(tree.includes("    c *"))
})

test("packet builders, stream parser, fixed header and length helpers", () => {
  assert.ok(encodeControl("pingreq").includes("Packet (hex): C0 00"))
  assert.ok(encodeControl("pingresp").includes("Packet (hex): D0 00"))
  assert.ok(encodeControl("disconnect").includes("Packet (hex): E0 00"))
  assert.throws(() => encodeControl("connect"), /type must be one of/)
  assert.ok(encodePublishBinary("bin/data", "00 FF 10").includes("Packet (hex): 30 0D 00 08 62 69 6E 2F 64 61 74 61 00 FF 10"))
  assert.ok(encodePublishBinary("a/b", "01", 1, true, false, 7).includes("Packet (hex): 33 08 00 03 61 2F 62 00 07 01"))
  const stream = parsePacketStream("C0 00 30 07 00 03 61 2F 62 68 69")
  assert.ok(stream.includes("Packets: 2"))
  assert.ok(stream.includes("PINGREQ"))
  assert.ok(stream.includes("Topic: a/b"))
  assert.throws(() => parsePacketStream("30 08 00 03 61 2F 62"), /ends early/)
  const fh = decodeFixedHeader("30 07 00 03 61 2F 62 68 69")
  assert.ok(fh.includes("Type: PUBLISH (3)"))
  assert.ok(fh.includes("Flags: 0x0 (DUP no, QoS 0, RETAIN no)"))
  assert.ok(fh.includes("Remaining length: 7 (1 byte)"))
  assert.ok(fh.includes("Total packet size: 9 bytes (9 bytes given)"))
  assert.ok(encodeConnack(false, 0).includes("Packet (hex): 20 02 00 00"))
  assert.ok(encodeConnack(true, 5).includes("Packet (hex): 20 02 01 05"))
  assert.ok(encodeSuback(7, [0, 1, 128]).includes("Packet (hex): 90 05 00 07 00 01 80"))
  assert.ok(encodeSuback(7, [0, 1, 128]).includes("128 — Failure"))
  assert.ok(encodeUnsuback(9).includes("Packet (hex): B0 02 00 09"))
  assert.ok(encodeRemainingLength(0).includes("Hex: 00"))
  assert.ok(encodeRemainingLength(127).includes("Hex: 7F"))
  assert.ok(encodeRemainingLength(128).includes("Hex: 80 01"))
  assert.ok(encodeRemainingLength(321).includes("Hex: C1 02"))
  assert.ok(decodeRemainingLength("C1 02").includes("Value: 321"))
  assert.ok(decodeRemainingLength("C1 02").includes("Bytes used: 2"))
  assert.ok(decodeRemainingLength("C1 02").includes("Trailing bytes: 0"))
  assert.ok(decodeRemainingLength("C1 02 FF").includes("Trailing bytes: 1"))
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
  for (const required of ["encode_connect", "encode_publish", "encode_subscribe", "encode_unsubscribe", "encode_ack", "parse_packet", "topic_match", "topic_validate", "matching_subscriptions", "encode_control", "encode_publish_binary", "parse_packet_stream", "decode_fixed_header", "topic_filter_overlap", "encode_connack", "encode_suback", "encode_unsuback", "encode_remaining_length", "decode_remaining_length", "topic_tree"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

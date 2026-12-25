import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { parseSentence, parseLog, nmeaChecksum, nmeaToDecimal, decimalToNmea, buildSentence, sentenceFieldsText, decodeWind, decodeDepth, decodeHeading, decodeWaterTemperature, nmeaTimeToIso, convertCoordinates, formatDms, dmsToDecimal, distanceBearing, routeSummary, buildGga, buildRmc, compassBearing } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const GGA = "$GPGGA,123519,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,*47"
const RMC = "$GPRMC,123519,A,4807.038,N,01131.000,E,022.4,084.4,230394,003.1,W*6A"

test("parse_sentence decodes GGA with checksum check", () => {
  const out = parseSentence(GGA)
  assert.ok(out.includes("Type: GGA (talker GP)"))
  assert.ok(out.includes("Checksum: ok (47)"))
  assert.ok(out.includes("Time: 12:35:19 UTC"))
  assert.ok(out.includes("Latitude: 48.1173 (N)"))
  assert.ok(out.includes("Longitude: 11.516667 (E)"))
  assert.ok(out.includes("Fix: GPS (1)"))
  assert.ok(out.includes("Satellites: 8"))
  assert.ok(out.includes("HDOP: 0.9"))
  assert.ok(out.includes("Altitude: 545.4 M"))
  const bad = parseSentence(GGA.replace("*47", "*00"))
  assert.ok(bad.includes("Checksum: BAD (got 00, expected 47)"))
  const missing = parseSentence("$GPGGA,123519,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,")
  assert.ok(missing.includes("Checksum: missing (expected 47)"))
  assert.throws(() => parseSentence("GPGGA,123519"), /must start with \$/)
  assert.throws(() => parseSentence("$"), /too short|needs at least/)
})

test("parse_sentence decodes RMC, GSA, GSV, VTG, GLL and ZDA", () => {
  const rmc = parseSentence(RMC)
  assert.ok(rmc.includes("Status: active (A)"))
  assert.ok(rmc.includes("Speed: 22.4 kn (41.48 km/h)"))
  assert.ok(rmc.includes("Course: 084.4° true"))
  assert.ok(rmc.includes("Date: 1994-03-23"))
  assert.ok(rmc.includes("Magnetic variation: 003.1 W"))
  const gsa = parseSentence("$GPGSA,A,3,04,05,,09,12,,,24,,,,,2.5,1.3,2.1*39")
  assert.ok(gsa.includes("Mode: automatic (A)"))
  assert.ok(gsa.includes("Fix type: 3D (3)"))
  assert.ok(gsa.includes("Satellites (PRN): 04, 05, 09, 12, 24"))
  assert.ok(gsa.includes("PDOP: 2.5") && gsa.includes("HDOP: 1.3") && gsa.includes("VDOP: 2.1"))
  const gsv = buildSentence("GSV", ["3", "1", "03", "01", "40", "083", "42", "02", "17", "308", "40"])
  const gsvOut = parseSentence(gsv.match(/Sentence: (.*)/)[1])
  assert.ok(gsvOut.includes("Messages: 3 of 1"))
  assert.ok(gsvOut.includes("PRN 01, elev 40°, az 083°, SNR 42 dB"))
  const vtg = parseSentence(buildSentence("VTG", ["054.7", "T", "054.7", "M", "005.5", "N", "010.2", "K"]).match(/Sentence: (.*)/)[1])
  assert.ok(vtg.includes("Course: 054.7° true"))
  assert.ok(vtg.includes("Speed: 005.5 kn"))
  assert.ok(vtg.includes("Speed: 010.2 km/h"))
  const gll = parseSentence(buildSentence("GLL", ["4916.45", "N", "12311.12", "W", "225444", "A"]).match(/Sentence: (.*)/)[1])
  assert.ok(gll.includes("Latitude: 49.274167 (N)"))
  assert.ok(gll.includes("Longitude: -123.185333 (W)"))
  assert.ok(gll.includes("Status: active (A)"))
  const zda = parseSentence(buildSentence("ZDA", ["124519", "23", "03", "2026", "00", "00"]).match(/Sentence: (.*)/)[1])
  assert.ok(zda.includes("Date: 2026-03-23"))
  assert.ok(zda.includes("Local zone: UTC+00:00"))
})

test("compute_checksum and build_sentence produce verified sentences", () => {
  const cs = nmeaChecksum("GPGGA,123519,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,")
  assert.ok(cs.includes("Checksum: 47"))
  assert.ok(cs.includes(`Sentence: $GPGGA,123519,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,*47`))
  const old = nmeaChecksum(GGA)
  assert.ok(old.includes("Old checksum: 47 (matches)"))
  const built = buildSentence("GGA", ["123519", "4807.038", "N", "01131.000", "E", "1", "08", "0.9", "545.4", "M", "46.9", "M", "", ""])
  assert.equal(built.match(/Sentence: (.*)/)[1], GGA)
  const gl = buildSentence("RMC", ["123519", "A"], "GL")
  assert.ok(gl.includes("Sentence: $GLRMC,123519,A*"))
  assert.throws(() => buildSentence("GGA", ["a,b"]), /without \$/)
  assert.throws(() => buildSentence("TOOLONG", []), /3-character/)
  assert.throws(() => buildSentence("GGA", [], "G"), /two letters/)
  assert.throws(() => nmeaChecksum("$"), /body must not be empty/)
})

test("nmea_to_decimal and decimal_to_nmea convert both ways", () => {
  assert.ok(nmeaToDecimal("4807.038", "N").includes("Decimal degrees: 48.1173"))
  assert.ok(nmeaToDecimal("4807.038", "S").includes("Decimal degrees: -48.1173"))
  assert.ok(nmeaToDecimal("01131.000", "E").includes("Decimal degrees: 11.516667"))
  assert.ok(nmeaToDecimal("01131.000", "W").includes("Decimal degrees: -11.516667"))
  assert.ok(decimalToNmea(48.1173, true).includes("Field: 4807.0380,N"))
  assert.ok(decimalToNmea(-11.516667, false).includes("Field: 01131.0000,W"))
  assert.throws(() => nmeaToDecimal("4807.038", "X"), /hemisphere must be/)
  assert.throws(() => nmeaToDecimal("4860.000", "N"), /below 60/)
  assert.throws(() => decimalToNmea(91, true), /latitude must be between -90 and 90/)
})

test("parse_log summarizes mixed logs and rejects empty ones", () => {
  const GLL = buildSentence("GLL", ["4916.45", "N", "12311.12", "W", "225444", "A"]).match(/Sentence: (.*)/)[1]
  const log = [GGA, "not a sentence", RMC, GLL].join("\n")
  const out = parseLog(log)
  assert.ok(out.includes("Sentences: 4 (valid 3, invalid 1)"))
  assert.ok(out.includes("Types: GGA x1, RMC x1, GLL x1"))
  assert.ok(out.includes("First position: 48.1173, 11.516667"))
  assert.ok(out.includes("Last position: 49.274167, -123.185333"))
  assert.ok(out.includes("First error:"))
  assert.throws(() => parseLog(""), /log must not be empty/)
  assert.throws(() => parseLog("nothing here"), /no valid NMEA sentences/)
})
const sent = (type, fields, talker = "II") => buildSentence(type, fields, talker).match(/Sentence: (\$.*)/)[1]

test("marine sentence decoders read wind, depth, heading and water temperature", () => {
  const wind = decodeWind(sent("MWV", ["054.0", "R", "12.5", "N", "A"]))
  assert.ok(wind.includes("Angle: 54°"))
  assert.ok(wind.includes("Reference: relative (R)"))
  assert.ok(wind.includes("Speed: 12.5 knots"))
  assert.ok(wind.includes("Status: valid (A)"))
  const mwd = decodeWind(sent("MWD", ["180", "184", "10", "5.1"]))
  assert.ok(mwd.includes("Direction true: 180°"))
  assert.ok(mwd.includes("Speed: 10 knots (5.1 m/s)"))
  const dbt = decodeDepth(sent("DBT", ["10.5", "3.2", "5.7", "f"]))
  assert.ok(dbt.includes("Depth: 3.2 m"))
  assert.ok(dbt.includes("Depth: 10.5 ft"))
  const dpt = decodeDepth(sent("DPT", ["3.2", "0.5", "100"]))
  assert.ok(dpt.includes("Offset: 0.5 m"))
  assert.ok(decodeHeading(sent("HDT", ["123.4", "T"])).includes("Heading: 123.4° true"))
  assert.ok(decodeHeading(sent("HDM", ["090.1", "M"])).includes("Heading: 090.1° magnetic"))
  const hdg = decodeHeading(sent("HDG", ["123.4", "0.5", "E", "1.2", "W"]))
  assert.ok(hdg.includes("Deviation: 0.5 E"))
  assert.ok(hdg.includes("Variation: 1.2 W"))
  const t = decodeWaterTemperature(sent("MTW", ["21.5", "C"]))
  assert.ok(t.includes("Celsius: 21.5"))
  assert.ok(t.includes("Fahrenheit: 70.7"))
  assert.throws(() => decodeWind(sent("HDT", ["1", "T"])), /MWV or MWD/)
  assert.throws(() => decodeDepth("$IIDBT"), /DBT needs/)
  assert.throws(() => sentenceFieldsText("$II"), /header/)
  assert.ok(sentenceFieldsText(sent("GGA", ["123519", "4807.038", "N", "01131.000", "E", "1", "08", "0.9", "545.4", "M", "46.9", "M", "", ""])).includes("Fields: 14"))
})

test("coordinate, time, distance and route helpers", () => {
  assert.ok(nmeaTimeToIso("123519.50", "230394").includes("1994-03-23T12:35:19.500Z"))
  assert.ok(nmeaTimeToIso("000000", "010126").includes("2026-01-01T00:00:00Z"))
  assert.throws(() => nmeaTimeToIso("123519", "310226"), /does not exist/)
  assert.throws(() => nmeaTimeToIso("250000", "010126"), /out of range/)
  const batch = convertCoordinates(["4807.038,N", "11431.000,E", "3352.000,S"])
  assert.ok(batch.includes("48.1173"))
  assert.ok(batch.includes("114.516667"))
  assert.ok(batch.includes("-33.866667"))
  assert.throws(() => convertCoordinates(["4807.038"]), /value,hemisphere/)
  const dms = formatDms(48.117722, true)
  assert.ok(dms.includes("DMS: 48° 7′ 3.8″ N"))
  assert.ok(formatDms(-11.516667, false).includes("11° 31′ 0″ W"))
  assert.ok(dmsToDecimal(48, 7, 3.8, "N").includes("Decimal degrees: 48.117722"))
  assert.ok(dmsToDecimal(33, 52, 0, "S").includes("Decimal degrees: -33.866667"))
  assert.throws(() => dmsToDecimal(48, 61, 0, "N"), /minutes/)
  const db = distanceBearing(0, 0, 0, 1)
  assert.ok(db.includes("Distance: 111.2 km (60.04 nm)"))
  assert.ok(db.includes("Initial bearing: 90° (E)"))
  assert.throws(() => distanceBearing(95, 0, 0, 0), /latitude/)
  const route = routeSummary([{ lat: 0, lon: 0 }, { lat: 0, lon: 1 }, { lat: 1, lon: 1 }])
  assert.ok(route.includes("Leg 1: 0, 0 -> 0, 1 — 111.2 km (60.04 nm), bearing 90°"))
  assert.ok(route.includes("Leg 2: 0, 1 -> 1, 1 — 111.2 km (60.04 nm), bearing 0°"))
  assert.ok(route.includes("Total distance: 222.39 km (120.08 nm)"))
  assert.throws(() => routeSummary([{ lat: 0, lon: 0 }]), /at least 2/)
  assert.ok(compassBearing(48).includes("Compass point: NE"))
  assert.ok(compassBearing(350).includes("Compass point: N"))
  assert.ok(compassBearing(90).includes("Compass point: E"))
})

test("GGA and RMC sentence builders produce valid sentences", () => {
  const gga = buildGga("123519", 48.1173, 11.516667, 1, 8, 0.9, 545.4, 46.9)
  assert.ok(gga.includes("$GPGGA,123519,4807.0380,N,01131.0000,E,1,08,0.9,545.4,M,46.9,M,,"))
  assert.ok(gga.includes("Fix quality: 1 (GPS)"))
  assert.ok(parseSentence(gga.match(/Sentence: (\$.*)/)[1]).includes("Checksum: ok"))
  const rmc = buildRmc("123519", "230394", 48.1173, 11.516667, 12.5, 84.4)
  assert.ok(rmc.includes("$GPRMC,123519,A,4807.0380,N,01131.0000,E,12.5,84.4,230394,,,A,"))
  assert.ok(rmc.includes("Date: 1994-03-23"))
  assert.ok(parseSentence(rmc.match(/Sentence: (\$.*)/)[1]).includes("Checksum: ok"))
  assert.throws(() => buildGga("1235", 48, 11), /time must be/)
  assert.throws(() => buildRmc("123519", "230394", 95, 11), /latitude must be/)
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
  for (const required of ["parse_sentence", "parse_log", "compute_checksum", "nmea_to_decimal", "decimal_to_nmea", "build_sentence", "sentence_fields", "decode_wind", "decode_depth", "decode_heading", "decode_water_temperature", "nmea_time_to_iso", "convert_coordinates", "format_dms", "dms_to_decimal", "distance_bearing", "route_summary", "build_gga", "build_rmc", "compass_point"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

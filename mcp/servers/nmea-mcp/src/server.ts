import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { buildGga, buildRmc, buildSentence, compassBearing, convertCoordinates, decimalToNmea, decodeDepth, decodeHeading, decodeWaterTemperature, decodeWind, distanceBearing, dmsToDecimal, formatDms, nmeaChecksum, nmeaTimeToIso, nmeaToDecimal, parseLog, parseSentence, routeSummary, sentenceFieldsText } from "./api.js"

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] })
const fail = (t: string) => ({ content: [{ type: "text" as const, text: t }], isError: true })
const errorMessage = (e: unknown): string => `Error: ${e instanceof Error ? e.message : String(e)}`

export function createServer(): McpServer {
  const server = new McpServer({ name: "nmea-mcp", version: "1.0.0" })
  server.tool(
    "parse_sentence",
    "Parse one NMEA 0183 sentence: verify checksum and decode GGA, RMC, VTG, GLL, GSA, GSV, ZDA or list raw fields for other types.",
    {
      sentence: z.string().min(1).describe("One NMEA sentence, e.g. '$GPGGA,123519,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,*47'"),
    },
    async (a) => {
      try {
        return text(await parseSentence(a.sentence))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "parse_log",
    "Parse a multi-line NMEA log: counts valid and invalid sentences, types, first and last position.",
    {
      log: z.string().min(1).describe("Multiple NMEA sentences, one per line"),
    },
    async (a) => {
      try {
        return text(await parseLog(a.log))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "compute_checksum",
    "Compute the NMEA 0183 XOR checksum for a sentence body and return the full sentence with its *CS suffix.",
    {
      sentence: z.string().min(1).describe("Sentence body or full sentence, with or without $ and *CS"),
    },
    async (a) => {
      try {
        return text(await nmeaChecksum(a.sentence))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "nmea_to_decimal",
    "Convert an NMEA ddmm.mmmm coordinate and hemisphere to decimal degrees.",
    {
      value: z.string().min(1).describe("NMEA coordinate value, e.g. 4807.038"),
      hemisphere: z.string().min(1).max(1).describe("Hemisphere letter: N, S, E or W"),
    },
    async (a) => {
      try {
        return text(await nmeaToDecimal(a.value, a.hemisphere))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decimal_to_nmea",
    "Convert a decimal latitude or longitude to an NMEA ddmm.mmmm value with hemisphere.",
    {
      decimal: z.number().min(-180).max(180).describe("Decimal degrees, e.g. 48.1173 or -11.5167"),
      is_lat: z.boolean().describe("true for latitude (N/S, max 90), false for longitude (E/W, max 180)"),
    },
    async (a) => {
      try {
        return text(await decimalToNmea(a.decimal, a.is_lat))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "build_sentence",
    "Build an NMEA 0183 sentence from a type, talker and field list, with a valid checksum.",
    {
      type: z.string().min(1).max(8).describe("Sentence type, e.g. GGA or RMC"),
      fields: z.array(z.string()).describe("Fields after the header, e.g. ['123519', '4807.038', 'N']"),
      talker: z.string().default("GP").describe("Two-letter talker id (default GP)"),
    },
    async (a) => {
      try {
        return text(await buildSentence(a.type, a.fields, a.talker))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "sentence_fields",
    "Split any NMEA sentence into talker, type, checksum status and a numbered list of all fields.",
    {
      sentence: z.string().min(1).describe("NMEA sentence starting with $"),
    },
    async (a) => {
      try {
        return text(await sentenceFieldsText(a.sentence))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_wind",
    "Decode an MWV or MWD wind sentence: angle, reference, speed, unit, and speed converted to m/s, knots and km/h.",
    {
      sentence: z.string().min(1).describe("MWV or MWD NMEA sentence"),
    },
    async (a) => {
      try {
        return text(await decodeWind(a.sentence))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_depth",
    "Decode a DBT or DPT depth sentence into metres, feet, fathoms, offset and maximum range.",
    {
      sentence: z.string().min(1).describe("DBT or DPT NMEA sentence"),
    },
    async (a) => {
      try {
        return text(await decodeDepth(a.sentence))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_heading",
    "Decode an HDG, HDM or HDT heading sentence with deviation and variation.",
    {
      sentence: z.string().min(1).describe("HDG, HDM or HDT NMEA sentence"),
    },
    async (a) => {
      try {
        return text(await decodeHeading(a.sentence))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "decode_water_temperature",
    "Decode an MTW water temperature sentence and convert between Celsius and Fahrenheit.",
    {
      sentence: z.string().min(1).describe("MTW NMEA sentence"),
    },
    async (a) => {
      try {
        return text(await decodeWaterTemperature(a.sentence))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "nmea_time_to_iso",
    "Convert an NMEA time (hhmmss.ss) and date (ddmmyy) into an ISO 8601 UTC timestamp, checking that the date exists.",
    {
      time: z.string().min(1).describe("NMEA time, hhmmss or hhmmss.ss"),
      date: z.string().min(1).describe("NMEA date, ddmmyy"),
    },
    async (a) => {
      try {
        return text(await nmeaTimeToIso(a.time, a.date))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "convert_coordinates",
    "Convert a batch of NMEA ddmm.mmmm,hemisphere coordinate strings into decimal degrees.",
    {
      coordinates: z.array(z.string().min(1)).min(1).max(200).describe("Coordinate strings such as 4807.038,N"),
    },
    async (a) => {
      try {
        return text(await convertCoordinates(a.coordinates))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "format_dms",
    "Convert a decimal latitude or longitude into degrees, minutes, seconds text with hemisphere.",
    {
      decimal: z.number().describe("Decimal degrees"),
      is_latitude: z.boolean().default(true).describe("True for latitude, false for longitude (default true)"),
    },
    async (a) => {
      try {
        return text(await formatDms(a.decimal, a.is_latitude))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "dms_to_decimal",
    "Convert degrees, minutes, seconds and a hemisphere into decimal degrees.",
    {
      degrees: z.number().describe("Degrees part"),
      minutes: z.number().describe("Minutes part (0..59)"),
      seconds: z.number().describe("Seconds part (0..59)"),
      hemisphere: z.enum(["N", "S", "E", "W"]).describe("Hemisphere"),
    },
    async (a) => {
      try {
        return text(await dmsToDecimal(a.degrees, a.minutes, a.seconds, a.hemisphere))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "distance_bearing",
    "Compute the great-circle distance in km and nautical miles and the initial bearing between two lat/lon points.",
    {
      lat1: z.number().describe("Start latitude"),
      lon1: z.number().describe("Start longitude"),
      lat2: z.number().describe("End latitude"),
      lon2: z.number().describe("End longitude"),
    },
    async (a) => {
      try {
        return text(await distanceBearing(a.lat1, a.lon1, a.lat2, a.lon2))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "route_summary",
    "Compute leg distances, bearings and the total distance for a list of latitude/longitude waypoints.",
    {
      waypoints: z.array(z.object({ lat: z.number(), lon: z.number() })).min(2).max(500).describe("Waypoints as {lat, lon} objects"),
    },
    async (a) => {
      try {
        return text(await routeSummary(a.waypoints))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "build_gga",
    "Build a GGA position sentence from a time, decimal latitude/longitude, fix quality, satellites, HDOP, altitude and geoid separation.",
    {
      time: z.string().describe("UTC time hhmmss or hhmmss.ss"),
      lat: z.number().describe("Latitude in decimal degrees"),
      lon: z.number().describe("Longitude in decimal degrees"),
      quality: z.number().int().min(0).max(8).default(1).describe("Fix quality 0..8 (default 1)"),
      satellites: z.number().int().min(0).max(99).default(8).describe("Satellites used (default 8)"),
      hdop: z.number().min(0).default(1).describe("HDOP (default 1.0)"),
      altitude: z.number().default(0).describe("Altitude in metres (default 0)"),
      geoid_separation: z.number().default(0).describe("Geoid separation in metres (default 0)"),
      talker: z.string().default("GP").describe("Two-letter talker id (default GP)"),
    },
    async (a) => {
      try {
        return text(await buildGga(a.time, a.lat, a.lon, a.quality, a.satellites, a.hdop, a.altitude, a.geoid_separation, a.talker))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "build_rmc",
    "Build an RMC sentence from time, date, decimal position, speed, course, status and mode.",
    {
      time: z.string().describe("UTC time hhmmss or hhmmss.ss"),
      date: z.string().describe("Date ddmmyy"),
      lat: z.number().describe("Latitude in decimal degrees"),
      lon: z.number().describe("Longitude in decimal degrees"),
      speed_knots: z.number().min(0).default(0).describe("Speed in knots (default 0)"),
      course: z.number().min(0).max(360).default(0).describe("Course over ground in degrees (default 0)"),
      status: z.enum(["A", "V"]).default("A").describe("Status A active or V void (default A)"),
      mode: z.enum(["A", "D", "E", "M", "S", "N"]).default("A").describe("Fix mode (default A)"),
      talker: z.string().default("GP").describe("Two-letter talker id (default GP)"),
    },
    async (a) => {
      try {
        return text(await buildRmc(a.time, a.date, a.lat, a.lon, a.speed_knots, a.course, a.status, a.mode, a.talker))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )
  server.tool(
    "compass_point",
    "Convert a bearing in degrees to a normalized bearing, 16-point compass name and sector range.",
    {
      bearing: z.number().describe("Bearing in degrees"),
    },
    async (a) => {
      try {
        return text(await compassBearing(a.bearing))
      } catch (e) {
        return fail(errorMessage(e))
      }
    }
  )

  return server
}

/**
 * Offline smoke test over stdio. No network.
 */
import { spawn } from "node:child_process"

const REQUIRED = ["parse_sentence", "parse_log", "compute_checksum", "nmea_to_decimal", "decimal_to_nmea", "build_sentence", "sentence_fields", "decode_wind", "decode_depth", "decode_heading", "decode_water_temperature", "nmea_time_to_iso", "convert_coordinates", "format_dms", "dms_to_decimal", "distance_bearing", "route_summary", "build_gga", "build_rmc", "compass_point"]
const CASES = [
  {
    "tool": "parse_sentence",
    "args": {
      "sentence": "$GPGGA,123519,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,*47"
    },
    "expect": "Latitude: 48.1173 (N)"
  },
  {
    "tool": "parse_log",
    "args": {
      "log": "$GPGGA,123519,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,*47\n$GPRMC,123519,A,4807.038,N,01131.000,E,022.4,084.4,230394,003.1,W*6A"
    },
    "expect": "Sentences: 2 (valid 2, invalid 0)"
  },
  {
    "tool": "compute_checksum",
    "args": {
      "sentence": "GPGGA,123519,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,"
    },
    "expect": "Checksum: 47"
  },
  {
    "tool": "nmea_to_decimal",
    "args": {
      "value": "4807.038",
      "hemisphere": "N"
    },
    "expect": "Decimal degrees: 48.1173"
  },
  {
    "tool": "decimal_to_nmea",
    "args": {
      "decimal": 48.1173,
      "is_lat": true
    },
    "expect": "Field: 4807.0380,N"
  },
  {
    "tool": "build_sentence",
    "args": {
      "type": "RMC",
      "fields": [
        "123519",
        "A"
      ],
      "talker": "GL"
    },
    "expect": "Sentence: $GLRMC,123519,A*"
  },
  {
    "tool": "sentence_fields",
    "args": {
      "sentence": "$GPGGA,123519,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,*47"
    },
    "expect": "Type: GGA"
  },
  {
    "tool": "decode_wind",
    "args": {
      "sentence": "$IIMWV,054.0,R,12.5,N,A*0A"
    },
    "expect": "Speed: 12.5 knots"
  },
  {
    "tool": "decode_depth",
    "args": {
      "sentence": "$IIDBT,10.5,3.2,5.7,f*2D"
    },
    "expect": "Depth: 3.2 m"
  },
  {
    "tool": "decode_heading",
    "args": {
      "sentence": "$IIHDG,123.4,0.5,E,1.2,W*59"
    },
    "expect": "Deviation: 0.5 E"
  },
  {
    "tool": "decode_water_temperature",
    "args": {
      "sentence": "$IIMTW,21.5,C*15"
    },
    "expect": "Celsius: 21.5"
  },
  {
    "tool": "nmea_time_to_iso",
    "args": {
      "time": "123519.50",
      "date": "230394"
    },
    "expect": "1994-03-23T12:35:19.500Z"
  },
  {
    "tool": "convert_coordinates",
    "args": {
      "coordinates": [
        "4807.038,N",
        "11431.000,E"
      ]
    },
    "expect": "48.1173"
  },
  {
    "tool": "format_dms",
    "args": {
      "decimal": 48.117722,
      "is_latitude": true
    },
    "expect": "48° 7′ 3.8″ N"
  },
  {
    "tool": "dms_to_decimal",
    "args": {
      "degrees": 48,
      "minutes": 7,
      "seconds": 3.8,
      "hemisphere": "N"
    },
    "expect": "48.117722"
  },
  {
    "tool": "distance_bearing",
    "args": {
      "lat1": 0,
      "lon1": 0,
      "lat2": 0,
      "lon2": 1
    },
    "expect": "Initial bearing: 90° (E)"
  },
  {
    "tool": "route_summary",
    "args": {
      "waypoints": [
        {
          "lat": 0,
          "lon": 0
        },
        {
          "lat": 0,
          "lon": 1
        }
      ]
    },
    "expect": "Total distance: 111.2 km (60.04 nm)"
  },
  {
    "tool": "build_gga",
    "args": {
      "time": "123519",
      "lat": 48.1173,
      "lon": 11.516667
    },
    "expect": "$GPGGA,123519,4807.0380,N,01131.0000,E,1,08,1.0,0.0,M,0.0,M,,"
  },
  {
    "tool": "build_rmc",
    "args": {
      "time": "123519",
      "date": "230394",
      "lat": 48.1173,
      "lon": 11.516667
    },
    "expect": "$GPRMC,123519,A,4807.0380,N,01131.0000,E,0.0,0.0,230394,,,A,"
  },
  {
    "tool": "compass_point",
    "args": {
      "bearing": 48
    },
    "expect": "Compass point: NE"
  }
]

const child = spawn(process.execPath, ["dist/index.js"], { stdio: ["pipe", "pipe", "pipe"] })
let stderr = ""
child.stderr.on("data", (d) => {
  stderr += d.toString()
})

let buf = ""
const pending = new Map()
child.stdout.on("data", (d) => {
  buf += d.toString()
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
    const resolve = pending.get(msg.id)
    if (resolve) {
      pending.delete(msg.id)
      resolve(msg)
    }
  }
})

function send(id, method, params) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${method} timed out`)), 60000)
    pending.set(id, (m) => {
      clearTimeout(timer)
      if (m.error) reject(new Error(`${method} failed: ${JSON.stringify(m.error)}`))
      else resolve(m.result)
    })
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n")
  })
}

const fail = (msg) => {
  console.error(`FAIL ${msg}`)
  console.error(stderr.trim())
  child.kill()
  process.exit(1)
}

try {
  const init = await send(1, "initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "smoke", version: "1.0.0" },
  })
  if (!init?.serverInfo?.name) fail("initialize returned no serverInfo")
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized", params: {} }) + "\n")

  const { tools } = await send(2, "tools/list", {})
  const names = (tools ?? []).map((t) => t.name)
  for (const required of REQUIRED) {
    if (!names.includes(required)) fail(`tools/list is missing ${required}`)
  }

  let id = 3
  for (const c of CASES) {
    const call = await send(id++, "tools/call", { name: c.tool, arguments: c.args })
    const out = (call?.content ?? []).map((x) => x.text ?? "").join("\n")
    if (call?.isError) fail(`${c.tool} returned isError: ${out.slice(0, 200)}`)
    if (!out.includes(c.expect)) fail(`${c.tool} output missing "${c.expect}": ${out.slice(0, 200)}`)
    console.log(`PASS ${c.tool} -> ${out.split("\n")[0].slice(0, 80)}`)
  }

  console.log(`PASS tools=${names.length} [${names.join(", ")}]`)
  child.kill()
  process.exit(0)
} catch (e) {
  fail(e.message)
}

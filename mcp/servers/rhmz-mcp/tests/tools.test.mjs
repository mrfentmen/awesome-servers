import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { currentObservations, parseObs, parseWater, riverForecast } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const OBS = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="https://www.w3.org/2005/Atom">
<title>RHMS of Serbia - Data from major meteorological stations 23.12.2026 04:00</title>
<updated>2026-12-23T04:00:05+01:00</updated>
<entry>
  <title>Station: Palić;</title>
  <id>urn:uuid:1</id>
  <summary>Station ID: 13067; Temperature: 5 °C; Pressure: 1004.7 hPa; Wind direction: -; Wind speed: tiho m/s; Humidity: 100 %; Weather description: - ; Weather description ID: 0; </summary>
  <updated>2026-12-23T04:00:01+01:00</updated>
</entry>
<entry>
  <title>Station: Beograd;</title>
  <id>urn:uuid:2</id>
  <summary>Station ID: 13274; Temperature: 7.4 °C; Pressure: 1011.2 hPa; Wind direction: SE; Wind speed: 3 m/s; Humidity: 81 %; Weather description: vedro ; Weather description ID: 1; </summary>
  <updated>2026-12-23T04:00:01+01:00</updated>
</entry>
</feed>`

const WATER = `<?xml version="1.0" encoding="utf-8" ?>
<feed xmlns="https://www.w3.org/2005/Atom">
<title>РХМЗ Srbije - Prognoza vodostaja UTORAK 22.12.2026</title>
<updated>2026-12-22T10:14:12+01:00</updated>
<entry>
<title>Reka: DUNAV - Hidrološka stanica: BEZDAN</title>
<link href='https://www.hidmet.gov.rs/latin/hidrologija/izvestajne/prognoza.php?hm_id=42010' />
<id>urn:uuid:hidmet-prognoza-voda-42010-1797930852</id>
<summary>Vodostaj na dan: 22.12. UTORAK 67 cm; Prognoza vodostaja: 23.12. SREDA 54 cm; 24.12. ČETVRTAK 48 cm; 25.12. PETAK 58 cm; Redovna odbarana: 500 cm; Vanredna odbrana: 700 cm; </summary>
<updated>2026-12-22T10:14:13+01:00</updated>
</entry>
<entry>
<title>Reka: SAVA - Hidrološka stanica: ŠABAC</title>
<link href='https://www.hidmet.gov.rs/latin/hidrologija/izvestajne/prognoza.php?hm_id=42101' />
<id>urn:uuid:hidmet-prognoza-voda-42101-1797930852</id>
<summary>Vodostaj na dan: 22.12. UTORAK 245 cm; Prognoza vodostaja: 23.12. SREDA 230 cm; 24.12. ČETVRTAK 220 cm; Redovna odbrana: 500 cm; Vanredna odbrana: 600 cm; </summary>
<updated>2026-12-22T10:14:13+01:00</updated>
</entry>
</feed>`

let calls = 0
function stubFetch(body, status = 200) {
  calls = 0
  globalThis.fetch = async () => {
    calls += 1
    return new Response(body, { status, headers: { "content-type": "application/atom+xml" } })
  }
}

test("parseObs reads station title and summary fields", () => {
  const out = parseObs(OBS)
  assert.equal(out.title, "RHMS of Serbia - Data from major meteorological stations 23.12.2026 04:00")
  assert.equal(out.stations.length, 2)
  assert.equal(out.stations[0].name, "Palić")
  assert.equal(out.stations[0].stationId, "13067")
  assert.equal(out.stations[0].tempC, 5)
  assert.equal(out.stations[0].pressureHpa, 1004.7)
  assert.equal(out.stations[0].windSpeed, "tiho m/s")
  assert.equal(out.stations[0].humidityPct, 100)
  assert.equal(out.stations[1].name, "Beograd")
  assert.equal(out.stations[1].windDir, "SE")
  assert.equal(out.stations[1].weather, "vedro")
  assert.throws(() => parseObs("<html>nope</html>"), /did not return Atom XML/)
})

test("parseWater reads river, station, current level, daily forecasts and defence levels", () => {
  const out = parseWater(WATER)
  assert.equal(out.rows.length, 2)
  assert.equal(out.rows[0].river, "DUNAV")
  assert.equal(out.rows[0].station, "BEZDAN")
  assert.equal(out.rows[0].current, "22.12. UTORAK 67 cm")
  assert.deepEqual(out.rows[0].forecast, ["23.12. SREDA 54 cm", "24.12. ČETVRTAK 48 cm", "25.12. PETAK 58 cm"])
  assert.equal(out.rows[0].regularDefence, "500 cm")
  assert.equal(out.rows[0].emergencyDefence, "700 cm")
  assert.equal(out.rows[1].river, "SAVA")
  assert.throws(() => parseWater("<x/>"), /did not return Atom XML/)
})

test("currentObservations formats and filters stations", async () => {
  stubFetch(OBS)
  const out = await currentObservations()
  assert.match(out, /^RHMZ Serbia — current observations \(RHMS of Serbia - Data from major meteorological stations 23\.12\.2026 04:00 — updated 2026-12-23T04:00:05\+01:00\)$/m)
  assert.match(out, /^- Palić \(13067\): 5 °C, pressure 1004\.7 hPa, wind - at tiho m\/s, humidity 100%, weather -$/m)
  assert.match(out, /^- Beograd \(13274\): 7\.4 °C, pressure 1011\.2 hPa, wind SE at 3 m\/s, humidity 81%, weather vedro$/m)
  const one = await currentObservations("beo")
  assert.equal(one.split("\n").length, 2)
  assert.match(one, /Beograd/)
  await assert.rejects(() => currentObservations("nowhere"), /No RHMZ station matches "nowhere"/)
})

test("riverForecast formats and filters by river and station", async () => {
  stubFetch(WATER)
  const all = await riverForecast()
  assert.match(all, /^RHMZ Serbia — river level forecast \(РХМЗ Srbije - Prognoza vodostaja UTORAK 22\.12\.2026 — updated 2026-12-22T10:14:12\+01:00, 2 stations\)$/m)
  assert.match(
    all,
    /^- DUNAV \/ BEZDAN: now 22\.12\. UTORAK 67 cm; forecast 23\.12\. SREDA 54 cm \| 24\.12\. ČETVRTAK 48 cm \| 25\.12\. PETAK 58 cm; defence levels 500 cm \/ 700 cm$/m
  )
  assert.match(all, /^- SAVA \/ ŠABAC: now 22\.12\. UTORAK 245 cm; forecast 23\.12\. SREDA 230 cm \| 24\.12\. ČETVRTAK 220 cm; defence levels 500 cm \/ 600 cm$/m)
  const one = await riverForecast("sava")
  assert.match(one, /, 1 stations\)$/m)
  assert.match(one, /SAVA \/ ŠABAC/)
  await assert.rejects(() => riverForecast("nil", undefined), /No RHMZ river forecast matches river "nil"/)
})

test("HTTP errors are clear", async () => {
  stubFetch("down", 502)
  await assert.rejects(() => currentObservations(), /RHMZ responded HTTP 502/)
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

test("server boots and registers its 2 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 2)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["current_observations", "river_forecast"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

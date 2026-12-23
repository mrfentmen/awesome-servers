import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getDish, getSpacecraft, listSpacecraft, listStations, parseDsnXml, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const XML = `<dsn>
\t<station name="gdscc" friendlyName="Goldstone" timeUTC="1797921759000" timeZoneOffset="-28800000.0"/>
\t<dish name="DSS14" azimuthAngle="0" elevationAngle="90" windSpeed="" isMSPA="false" isArray="false" isDDOR="false" activity="Engineering Upgrades">
\t\t<target name="DSN" id="99" uplegRange="-1" downlegRange="-1" rtlt="-1"/>
\t</dish>
\t<dish name="DSS26" azimuthAngle="233" elevationAngle="75" windSpeed="1" isMSPA="false" isArray="false" isDDOR="false" activity="Spacecraft Telemetry, Tracking, and Command">
\t\t<upSignal active="true" signalType="data" dataRate="0" frequency="0" band="X" power="0.2" spacecraft="KPLO" spacecraftID="-155"/>
\t\t<downSignal active="true" signalType="data" dataRate="8500000" frequency="0" band="X" power="-94" spacecraft="KPLO" spacecraftID="-155"/>
\t\t<downSignal active="true" signalType="data" dataRate="8192" frequency="0" band="S" power="-110" spacecraft="KPLO" spacecraftID="-155"/>
\t\t<downSignal active="false" signalType="none" dataRate="999999" frequency="0" band="S" power="-110" spacecraft="KPLO" spacecraftID="-155"/>
\t\t<target name="KPLO" id="155" uplegRange="-1" downlegRange="-1" rtlt="-1"/>
\t</dish>
\t<station name="mdscc" friendlyName="Madrid" timeUTC="1797921759000" timeZoneOffset="3600000.0"/>
\t<dish name="DSS63" azimuthAngle="241" elevationAngle="47" windSpeed="22" isMSPA="false" isArray="false" isDDOR="false" activity="Spacecraft Telemetry, Tracking, and Command">
\t\t<upSignal active="true" signalType="data" dataRate="0" frequency="8400000000" band="X" power="17" spacecraft="JNO" spacecraftID="-61"/>
\t\t<downSignal active="true" signalType="data" dataRate="22000" frequency="0" band="X" power="-130" spacecraft="JNO" spacecraftID="-61"/>
\t\t<target name="JNO" id="61" uplegRange="9000000" downlegRange="12000000" rtlt="70"/>
\t</dish>
\t<timestamp>1797921759000</timestamp>
</dsn>`

let fetchCalls = 0
function stubFetch(body = XML, status = 200) {
  fetchCalls = 0
  globalThis.fetch = async () => {
    fetchCalls += 1
    return new Response(body, { status, headers: { "content-type": "application/xml" } })
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("parseDsnXml reads stations, dishes, targets and signals", () => {
  const snap = parseDsnXml(XML)
  assert.equal(snap.stations.length, 2)
  assert.equal(snap.dishes.length, 3)
  assert.equal(snap.timestamp, 1797921759000)
  const d = snap.dishes.find((x) => x.name === "DSS26")
  assert.equal(d.stationName, "Goldstone")
  assert.equal(d.windSpeed, 1)
  assert.equal(d.upSignals.length, 1)
  assert.equal(d.downSignals.length, 3)
  assert.equal(d.targets[0].name, "KPLO")
  const flat = snap.dishes.find((x) => x.name === "DSS14")
  assert.equal(flat.windSpeed, null)
  assert.throws(() => parseDsnXml("<html>nope</html>"), /did not return DSN XML/)
  assert.throws(() => parseDsnXml("<dsn><dish name=\"DSS1\"/></dsn>"), /dish before any station/)
})

test("list_stations formats stations, dishes, spacecraft and rates", async () => {
  const out = await listStations()
  assert.match(out, /^NASA DSN Now — snapshot 2026-12-22T06:42:39Z$/m)
  assert.match(out, /^Goldstone \(gdscc\) — 2 dishes, 1 tracking$/m)
  assert.match(out, /^- DSS14 — no spacecraft — Engineering Upgrades$/m)
  assert.match(out, /^- DSS26 — KPLO down 8\.51 Mbps up 0 bps — Spacecraft Telemetry, Tracking, and Command$/m)
  assert.match(out, /^Madrid \(mdscc\) — 1 dishes, 1 tracking$/m)
  assert.match(out, /^- DSS63 — JNO down 22\.00 kbps up 0 bps — /m)
})

test("get_dish shows pointing, ranges and signals; rejects bad names", async () => {
  const out = await getDish({ dish_name: "dss63" })
  assert.match(out, /^# DSS63 — Madrid \(mdscc\)$/m)
  assert.match(out, /^Pointing: azimuth 241°, elevation 47° — wind 22$/m)
  assert.match(out, /^Spacecraft: JNO \(id 61\)$/m)
  assert.match(out, /^- JNO: upleg 9000000 km, downleg 12000000 km, RTLT 70 s$/m)
  assert.match(out, /^- downlink — JNO — active, data, X band, 22\.00 kbps, power -130 dBW$/m)
  assert.match(out, /^- uplink — JNO — active, data, X band, 0 bps, power 17 dBW, frequency 8400000000 Hz$/m)
  const kplo = await getDish({ dish_name: "DSS26" })
  assert.match(kplo, /^Signals \(4\):$/m)
  assert.match(kplo, /^- downlink — KPLO — inactive, none, S band, 1000\.00 kbps, power -110 dBW$/m)
  await assert.rejects(() => getDish({ dish_name: "DSS99" }), /DSN dish DSS99 not found\. Known dishes: DSS14, DSS26, DSS63/)
  await assert.rejects(() => getDish({ dish_name: "bad" }), /dish_name must look like DSS26/)
  await assert.rejects(() => getDish({ dish_name: "" }), /must not be empty/)
})

test("list_spacecraft and get_spacecraft aggregate by spacecraft", async () => {
  const list = await listSpacecraft()
  assert.match(list, /^JNO \(id 61\) — DSS63 \(Madrid\) down 22\.00 kbps, up 0 bps$/m)
  assert.match(list, /^KPLO \(id 155\) — DSS26 \(Goldstone\) down 8\.51 Mbps, up 0 bps$/m)
  assert.doesNotMatch(list, /^DSN \(id 99\)/m)

  const one = await getSpacecraft({ name: "kplo" })
  assert.match(one, /^# KPLO \(target id 155\)$/m)
  assert.match(one, /^DSS26 — Goldstone — Spacecraft Telemetry, Tracking, and Command$/m)
  assert.match(one, /^  - downlink — active, data, X band, 8\.50 Mbps, power -94 dBW$/m)
  assert.match(one, /^  - uplink — active, data, X band, 0 bps, power 0\.2 dBW$/m)
  await assert.rejects(() => getSpacecraft({ name: "jw" }), /Spacecraft "jw" is not tracked right now\. Tracked: JNO, KPLO/)
  await assert.rejects(() => getSpacecraft({ name: "" }), /must not be empty/)
  await assert.rejects(() => getSpacecraft({ name: "bad!" }), /may only contain/)
})

test("caching and HTTP errors are clear", async () => {
  await listStations()
  await listStations()
  assert.equal(fetchCalls, 1)
  resetCache()
  stubFetch("down", 503)
  await assert.rejects(() => listStations(), /DSN responded HTTP 503/)
  resetCache()
  globalThis.fetch = async () => {
    throw new Error("network down")
  }
  await assert.rejects(() => listStations(), /DSN request failed: network down/)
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

test("server boots and registers its 4 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 4)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["list_stations", "get_dish", "list_spacecraft", "get_spacecraft"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

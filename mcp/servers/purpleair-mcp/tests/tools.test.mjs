import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getSensor, searchSensors, sensorHistory } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const SENSORS = {
  api_version: "V1.0.11-0.0.49",
  time_stamp: 1694716190,
  data_time_stamp: 1694716154,
  fields: ["sensor_index", "name", "latitude", "longitude", "pm2.5_atm", "humidity", "last_seen"],
  data: [
    [131075, "Elmhurst, IL", 41.9, -87.9, 12.5, 55, 1694716100],
    [131076, "Nearby", null, null, null, 50, null],
  ],
}

const SENSOR = {
  api_version: "V1.0.11-0.0.49",
  time_stamp: 1694716190,
  data_time_stamp: 1694716154,
  sensor: {
    sensor_index: 131075,
    name: "Elmhurst, IL",
    latitude: 41.9,
    longitude: -87.9,
    "pm2.5_atm": 12.5,
    humidity: null,
    last_seen: 1694716100,
  },
}

const HISTORY = {
  api_version: "V1.0.11-0.0.49",
  time_stamp: 1694716190,
  sensor_index: 131075,
  start_timestamp: 1694629740,
  end_timestamp: 1694716140,
  average: 60,
  fields: ["time_stamp", "pm2.5_atm"],
  data: [
    [1694629800, 7.5],
    [1694716200, 8.25],
  ],
}

function withEnv(name, value, fn) {
  const old = process.env[name]
  if (value === undefined) delete process.env[name]
  else process.env[name] = value
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      if (old === undefined) delete process.env[name]
      else process.env[name] = old
    })
}

test("missing PURPLEAIR_API_KEY stops before any network call", async () => {
  let calls = 0
  globalThis.fetch = async () => {
    calls += 1
    return new Response("{}", { status: 200 })
  }
  await withEnv("PURPLEAIR_API_KEY", undefined, async () => {
    await assert.rejects(
      () => searchSensors({ nwLat: 42, nwLon: -88, seLat: 41, seLon: -87 }),
      /PURPLEAIR_API_KEY is not set\. Create a free PurpleAir API read key at https:\/\/develop\.purpleair\.com\//
    )
    await assert.rejects(() => getSensor(131075), /PURPLEAIR_API_KEY is not set/)
    await assert.rejects(() => sensorHistory(131075), /PURPLEAIR_API_KEY is not set/)
  })
  assert.equal(calls, 0)
})

test("search_sensors sends the API key header and bbox params, then formats rows", async () => {
  let seen = null
  globalThis.fetch = async (url, init) => {
    seen = { url: String(url), headers: init?.headers }
    return new Response(JSON.stringify(SENSORS), { status: 200 })
  }
  await withEnv("PURPLEAIR_API_KEY", "test-key", async () => {
    const out = await searchSensors({ nwLat: 42, nwLon: -88, seLat: 41, seLon: -87, limit: 1 })
    assert.match(out, /^PurpleAir — sensors in bbox lat 41\.\.42, lon -88\.\.-87 \(showing 1 of 2\)$/m)
    assert.match(out, /^- 131075: name=Elmhurst, IL, latitude=41\.9, longitude=-87\.9, pm2\.5_atm=12\.5, humidity=55, last_seen=1694716100 \(2023-09-14T18:28:20\.000Z\)$/m)
  })
  assert.equal(seen.headers["X-API-Key"], "test-key")
  const u = new URL(seen.url)
  assert.equal(u.origin + u.pathname, "https://api.purpleair.com/v1/sensors")
  assert.equal(u.searchParams.get("nwlat"), "42")
  assert.equal(u.searchParams.get("nwlng"), "-88")
  assert.equal(u.searchParams.get("selat"), "41")
  assert.equal(u.searchParams.get("selng"), "-87")
  assert.equal(u.searchParams.get("fields"), "name,latitude,longitude,pm2.5_atm,humidity,temperature,last_seen,location_type")

  globalThis.fetch = async (url) => {
    seen = { url: String(url) }
    return new Response(JSON.stringify(SENSORS), { status: 200 })
  }
  await withEnv("PURPLEAIR_API_KEY", "test-key", async () => {
    const out = await searchSensors({ nwLat: 42, nwLon: -88, seLat: 41, seLon: -87, locationType: 0, fields: "name,pm2.5_atm" })
    assert.match(out, /^- 131076: name=Nearby, pm2\.5_atm=n\/a$/m)
  })
  const u2 = new URL(seen.url)
  assert.equal(u2.searchParams.get("location_type"), "0")
  assert.equal(u2.searchParams.get("fields"), "name,pm2.5_atm")
})

test("bbox and field validation", async () => {
  await withEnv("PURPLEAIR_API_KEY", "k", async () => {
    await assert.rejects(() => searchSensors({ nwLat: 41, nwLon: -88, seLat: 42, seLon: -87 }), /nw_lat must be greater than se_lat/)
    await assert.rejects(() => searchSensors({ nwLat: 42, nwLon: -87, seLat: 41, seLon: -88 }), /nw_lon must be less than se_lon/)
    await assert.rejects(() => searchSensors({ nwLat: 95, nwLon: -88, seLat: 41, seLon: -87 }), /nw_lat must be from -90 to 90/)
    await assert.rejects(() => searchSensors({ nwLat: 42, nwLon: -88, seLat: 41, seLon: -87, fields: "name,sensor_index" }), /Do not include sensor_index in fields/)
    await assert.rejects(() => searchSensors({ nwLat: 42, nwLon: -88, seLat: 41, seLon: -87, fields: "name;drop" }), /Invalid PurpleAir field name/)
    const many = Array.from({ length: 21 }, (_, i) => `f${i}`).join(",")
    await assert.rejects(() => searchSensors({ nwLat: 42, nwLon: -88, seLat: 41, seLon: -87, fields: many }), /at most 20 fields/)
    await assert.rejects(() => searchSensors({ nwLat: 42, nwLon: -88, seLat: 41, seLon: -87, limit: 500 }), /limit must be an integer from 1 to 200/)
  })
})

test("empty bbox result is a plain message", async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({ fields: ["sensor_index"], data: [] }), { status: 200 })
  await withEnv("PURPLEAIR_API_KEY", "k", async () => {
    const out = await searchSensors({ nwLat: 42, nwLon: -88, seLat: 41, seLon: -87 })
    assert.equal(out, "PurpleAir — no sensors found in bbox lat 41..42, lon -88..-87.")
  })
})

test("get_sensor formats the sensor object and timestamp fields", async () => {
  let seen = null
  globalThis.fetch = async (url) => {
    seen = String(url)
    return new Response(JSON.stringify(SENSOR), { status: 200 })
  }
  await withEnv("PURPLEAIR_API_KEY", "k", async () => {
    const out = await getSensor(131075, "name,pm2.5_atm,humidity,last_seen")
    assert.equal(
      out,
      "PurpleAir — sensor 131075\n- sensor_index: 131075\n- name: Elmhurst, IL\n- pm2.5_atm: 12.5\n- humidity: n/a\n- last_seen: 1694716100 (2023-09-14T18:28:20.000Z)"
    )
    await assert.rejects(() => getSensor(0), /sensor_index must be a positive integer/)
  })
  const u = new URL(seen)
  assert.equal(u.pathname, "/v1/sensors/131075")
  assert.equal(u.searchParams.get("fields"), "name,pm2.5_atm,humidity,last_seen")
})

test("sensor_history sends a bounded window and formats points", async () => {
  let seen = null
  globalThis.fetch = async (url) => {
    seen = String(url)
    return new Response(JSON.stringify(HISTORY), { status: 200 })
  }
  await withEnv("PURPLEAIR_API_KEY", "k", async () => {
    const out = await sensorHistory(131075, 24, 60, undefined, 1700000000000)
    assert.match(out, /^PurpleAir — sensor 131075 history, last 24h, average 60 min \(2 point\(s\)\)$/m)
    const t0 = new Date(1694629800 * 1000).toISOString()
    const t1 = new Date(1694716200 * 1000).toISOString()
    assert.ok(out.includes(`- ${t0}: pm2.5_atm=7.5`), out)
    assert.ok(out.includes(`- ${t1}: pm2.5_atm=8.25`), out)

    await assert.rejects(() => sensorHistory(131075, 24, 15), /average_minutes must be one of 0, 10, 30, 60, 360 or 1440/)
    await assert.rejects(() => sensorHistory(131075, 800, 0), /With average_minutes=0, PurpleAir returns at most 30 days of history \(hours <= 720\)/)
    await assert.rejects(() => sensorHistory(131075, 0), /hours must be greater than 0/)
  })
  const u = new URL(seen)
  assert.equal(u.pathname, "/v1/sensors/131075/history")
  assert.equal(u.searchParams.get("average"), "60")
  assert.equal(u.searchParams.get("fields"), "pm2.5_atm")
  assert.equal(u.searchParams.get("end_timestamp"), "1699999940")
  assert.equal(u.searchParams.get("start_timestamp"), String(1699999940 - 24 * 3600))
})

test("API error objects are reported with error and description", async () => {
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ error: "InvalidParameterValueError", description: "The fields parameter is invalid" }), { status: 400 })
  await withEnv("PURPLEAIR_API_KEY", "k", async () => {
    await assert.rejects(
      () => getSensor(131075),
      /PurpleAir error: InvalidParameterValueError — The fields parameter is invalid \(HTTP 400\)/
    )
  })
  globalThis.fetch = async () => new Response("bad gateway", { status: 502 })
  await withEnv("PURPLEAIR_API_KEY", "k", async () => {
    await assert.rejects(() => getSensor(131075), /PurpleAir responded HTTP 502: bad gateway/)
  })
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

test("server boots and registers its 3 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 3)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["search_sensors", "get_sensor", "sensor_history"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

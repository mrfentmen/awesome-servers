import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { airportDetails, airportRoutes, parseAirlines, parseAirports, parseRoutes, resetCache, searchAirlines, searchAirports } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const AIRPORTS = `507,London Heathrow Airport,London,United Kingdom,LHR,EGLL,51.4706,-0.461941,83,0,E,Europe/London,airport,OurAirports
3797,John F Kennedy International Airport,New York,United States,JFK,KJFK,40.639801,-73.7789,13,-5,A,America/New_York,airport,OurAirports
1,Goroka,Goroka,Papua New Guinea,GKA,AYGA,-6.081689,145.391881,5282,10,U,Pacific/Port_Moresby,airport,OurAirports
9999,No Codes Field,Nowhere,\\N,\\N,\\N,10.5,20.5,0,0,U,\\N,\\N,\\N
`

const AIRLINES = `3,British Airways,\\N,BA,BAW,SPEEDBIRD,United Kingdom,Y
24,American Airlines,\\N,AA,AAL,AMERICAN,United States,Y
999,Defunct Air,Old Name,\\N,DFX,\\N,\\N,N
`

const ROUTES = `BA,1355,LHR,507,JFK,3797,,0,744
BA,1355,JFK,3797,LHR,507,Y,0,777
AA,24,LAX,3484,JFK,3797,,0,
`

let calls = { airports: 0, airlines: 0, routes: 0 }
function stubFetch() {
  resetCache()
  calls = { airports: 0, airlines: 0, routes: 0 }
  globalThis.fetch = async (url) => {
    const u = String(url)
    if (u.endsWith("/airports.dat")) {
      calls.airports += 1
      return new Response(AIRPORTS, { status: 200 })
    }
    if (u.endsWith("/airlines.dat")) {
      calls.airlines += 1
      return new Response(AIRLINES, { status: 200 })
    }
    if (u.endsWith("/routes.dat")) {
      calls.routes += 1
      return new Response(ROUTES, { status: 200 })
    }
    return new Response("not found", { status: 404 })
  }
}

test("parsers read airports, airlines and routes, mapping \\N to empty", () => {
  const airports = parseAirports(AIRPORTS)
  assert.equal(airports.length, 4)
  assert.equal(airports[0].id, 507)
  assert.equal(airports[0].name, "London Heathrow Airport")
  assert.equal(airports[0].iata, "LHR")
  assert.equal(airports[0].icao, "EGLL")
  assert.equal(airports[0].lat, 51.4706)
  assert.equal(airports[0].alt, 83)
  assert.equal(airports[0].tz, "Europe/London")
  assert.equal(airports[3].country, "")
  assert.equal(airports[3].iata, "")
  assert.throws(() => parseAirports("garbage"), /no rows/)

  const airlines = parseAirlines(AIRLINES)
  assert.equal(airlines.length, 3)
  assert.equal(airlines[0].name, "British Airways")
  assert.equal(airlines[0].alias, "")
  assert.equal(airlines[0].callsign, "SPEEDBIRD")
  assert.equal(airlines[2].country, "")
  assert.throws(() => parseAirlines(""), /no rows/)

  const routes = parseRoutes(ROUTES)
  assert.equal(routes.length, 3)
  assert.equal(routes[0].airline, "BA")
  assert.equal(routes[0].src, "LHR")
  assert.equal(routes[0].dst, "JFK")
  assert.equal(routes[0].equipment, "744")
  assert.equal(routes[1].codeshare, "Y")
  assert.equal(routes[2].codeshare, "")
  assert.throws(() => parseRoutes(""), /no rows/)
})

test("searchAirports filters, ranks exact codes first and caches the file", async () => {
  stubFetch()
  const out = await searchAirports("lhr", 5)
  assert.equal(calls.airports, 1)
  assert.match(out, /^OpenFlights — airports matching "lhr" \(showing 1 of 1\)$/m)
  assert.match(out, /^- LHR: London Heathrow Airport — London, United Kingdom — 51\.4706, -0\.461941$/m)
  const many = await searchAirports("airport", 2)
  assert.equal(calls.airports, 1, "second search uses the cache")
  assert.match(many, /^OpenFlights — airports matching "airport" \(showing 2 of 2\)$/m)
  await assert.rejects(() => searchAirports("zzzz"), /No OpenFlights airport matches "zzzz"/)
  await assert.rejects(() => searchAirports("lhr", 0), /limit must be an integer from 1 to 50/)
  resetCache()
})

test("airport returns full details by IATA or ICAO and validates code", async () => {
  stubFetch()
  const out = await airportDetails("egll")
  assert.match(out, /^OpenFlights — London Heathrow Airport \(LHR \/ EGLL\)$/m)
  assert.match(out, /^Airport ID: 507$/m)
  assert.match(out, /^City: London$/m)
  assert.match(out, /^Country: United Kingdom$/m)
  assert.match(out, /^Coordinates: 51\.4706, -0\.461941$/m)
  assert.match(out, /^Altitude: 83 ft$/m)
  assert.match(out, /^Timezone: UTC\+0 \(Europe\/London\)$/m)
  assert.match(out, /^Type: airport$/m)
  await assert.rejects(() => airportDetails("ZZZZ"), /No OpenFlights airport with IATA\/ICAO code "ZZZZ"/)
  await assert.rejects(() => airportDetails("LHRX1"), /code must be a 3-letter IATA or 4-letter ICAO airport code/)
})

test("searchAirlines formats active status and handles missing codes", async () => {
  stubFetch()
  const out = await searchAirlines("british")
  assert.match(out, /^OpenFlights — airlines matching "british" \(showing 1 of 1\)$/m)
  assert.match(out, /^- BA: British Airways \(ICAO BAW, callsign SPEEDBIRD\) — United Kingdom — active$/m)
  const defunct = await searchAirlines("defunct")
  assert.match(defunct, /^- DFX: Defunct Air — inactive$/m)
  await assert.rejects(() => searchAirlines("zzzz"), /No OpenFlights airline matches "zzzz"/)
})

test("airportRoutes returns both directions, stops, codeshare and validates", async () => {
  stubFetch()
  const out = await airportRoutes("lhr", 10)
  assert.match(out, /^OpenFlights — routes for LHR \(showing 2 of 2\)$/m)
  assert.deepEqual(out.split("\n").slice(1), [
    "- BA: LHR → JFK — 744",
    "- BA: JFK → LHR — 777 (codeshare)",
  ])
  await assert.rejects(() => airportRoutes("ZZZ"), /No OpenFlights routes found for airport "ZZZ"/)
  await assert.rejects(() => airportRoutes("LHR", 0), /limit must be an integer from 1 to 200/)
})

test("HTTP errors are clear and cache resets", async () => {
  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 503 })
  await assert.rejects(() => searchAirports("lhr"), /OpenFlights responded HTTP 503/)
  resetCache()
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
  for (const required of ["search_airports", "airport", "search_airlines", "airport_routes"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

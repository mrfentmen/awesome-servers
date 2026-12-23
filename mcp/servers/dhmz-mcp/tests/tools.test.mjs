import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { countryObservations, dailyForecast, europeObservations, parseForecastXml, parseObservationsXml, parseSeaXml, seaTemperatures } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const HR = `<?xml version="1.0" encoding="UTF-8"?>
<Hrvatska>
<DatumTermin><Datum>23.12.2026</Datum><Termin>04</Termin></DatumTermin>
<Grad autom="0"><GradIme>Zagreb</GradIme><Lat>45.81</Lat><Lon>16.0</Lon><Podatci><Temp> 6.1</Temp><Vlaga>99</Vlaga><Tlak>1016.9</Tlak><TlakTend>+1.7</TlakTend><VjetarSmjer>W</VjetarSmjer><VjetarBrzina> 3.3</VjetarBrzina><Vrijeme>potpuno oblačno</Vrijeme><VrijemeZnak>6</VrijemeZnak></Podatci></Grad>
<Grad autom="0"><GradIme>Split</GradIme><Lat>43.5</Lat><Lon>16.43</Lon><Podatci><Temp>11</Temp><Vlaga>70</Vlaga><Tlak>1018.2</Tlak><TlakTend> 0.0</TlakTend><VjetarSmjer></VjetarSmjer><VjetarBrzina> 2</VjetarBrzina><Vrijeme>vedro</Vrijeme><VrijemeZnak>1</VrijemeZnak></Podatci></Grad>
</Hrvatska>`

const EU = `<Europa><DatumTermin><Datum>23.12.2026</Datum><Termin>03</Termin></DatumTermin>
<Grad><GradIme>Amsterdam</GradIme><Podatci><Temp>6</Temp><Vlaga>94</Vlaga><Tlak>1017.1</Tlak><TlakTend>+1.4</TlakTend><VjetarSmjer>SW</VjetarSmjer><VjetarBrzina>03</VjetarBrzina><Vrijeme>potpuno oblačno</Vrijeme><VrijemeZnak>6</VrijemeZnak></Podatci></Grad>
</Europa>`

const SEA = `<Temperature_mora>
<Datum>22.12.2026</Datum>
<Podatci><Postaja autom="0">Postaja \\ Termin mjerenja</Postaja><Termin>06</Termin><Termin>07</Termin><Termin>10</Termin><Termin>13</Termin></Podatci>
<Podatci><Postaja autom="0">Božava</Postaja><Termin/><Termin>14.8</Termin><Termin/><Termin>14.8</Termin></Podatci>
<Podatci><Postaja autom="1">Crikvenica*</Postaja><Termin/><Termin/><Termin/><Termin/></Podatci>
<Podatci><Postaja autom="1">Dubrovnik</Postaja><Termin>15.3</Termin><Termin>15.3</Termin><Termin>15.4</Termin><Termin>15.5</Termin></Podatci>
</Temperature_mora>`

const FC = `<VW version="1.1" creator="DHMZ-SVAP"><metadata><datatime>231226</datatime><creationtime>Wed Dec 23 00:00:00 2026</creationtime></metadata>
<section name="All"><param name="datum" value="231226"/>
<station name="sredisnja" lon="16.03" lat="45.82"><param name="vrijeme" value="7" /><param name="Tmn" value="3" /><param name="Tmx" value="8" /><param name="wind" value="0" /></station>
<param name="rh_text" value="U unutrašnjosti često niski oblaci."/>
<station name="Zagreb" lon="16.03" lat="45.82"><param name="vrijeme" value="3" /><param name="Tmn" value="4" /><param name="Tmx" value="8" /><param name="wind" value="0" /></station>
<param name="zg_text" value="U Zagrebu oblačno."/>
</section></VW>`

let lastUrl = ""
function stubFetch(body, status = 200) {
  lastUrl = ""
  globalThis.fetch = async (url) => {
    lastUrl = String(url)
    return new Response(body, { status, headers: { "content-type": "application/xml" } })
  }
}

test("parseObservationsXml reads Croatian and European place data", () => {
  const hr = parseObservationsXml(HR)
  assert.equal(hr.date, "23.12.2026")
  assert.equal(hr.hour, "04")
  assert.equal(hr.places.length, 2)
  assert.equal(hr.places[0].name, "Zagreb")
  assert.equal(hr.places[0].tempC, 6.1)
  assert.equal(hr.places[0].humidityPct, 99)
  assert.equal(hr.places[0].pressureHpa, 1016.9)
  assert.equal(hr.places[0].pressureTendency, "+1.7")
  assert.equal(hr.places[0].windSpeed, 3.3)
  assert.equal(hr.places[1].tempC, 11)

  const eu = parseObservationsXml(EU)
  assert.equal(eu.places.length, 1)
  assert.equal(eu.places[0].name, "Amsterdam")
  assert.equal(eu.places[0].lat, null)
  assert.equal(eu.places[0].windSpeed, 3)
  assert.throws(() => parseObservationsXml("<html/>"), /did not return XML/)
})

test("parseSeaXml pairs reading hours with temperatures", () => {
  const sea = parseSeaXml(SEA)
  assert.equal(sea.date, "22.12.2026")
  assert.equal(sea.rows.length, 3)
  assert.equal(sea.rows[0].station, "Božava")
  assert.deepEqual(sea.rows[0].readings, [{ hour: "07", tempC: 14.8 }, { hour: "13", tempC: 14.8 }])
  assert.deepEqual(sea.rows[1].readings, [])
  assert.equal(sea.rows[2].readings[2].hour, "10")
  assert.throws(() => parseSeaXml("<x/>"), /did not return XML/)
})

test("parseForecastXml reads stations and forecast texts", () => {
  const fc = parseForecastXml(FC)
  assert.equal(fc.created, "Wed Dec 23 00:00:00 2026")
  assert.equal(fc.stations.length, 2)
  assert.equal(fc.stations[0].name, "sredisnja")
  assert.equal(fc.stations[0].minC, 3)
  assert.equal(fc.stations[0].maxC, 8)
  assert.equal(fc.stations[1].name, "Zagreb")
  assert.equal(fc.stations[1].weatherCode, "3")
  assert.deepEqual(fc.texts.map((t) => t.name), ["rh_text", "zg_text"])
  assert.throws(() => parseForecastXml("<x/>"), /did not return XML/)
})

test("current and Europe observations format output and filter by place", async () => {
  stubFetch(HR)
  const out = await countryObservations("zag")
  assert.equal(lastUrl, "https://vrijeme.hr/hrvatska_n.xml")
  assert.match(out, /^DHMZ Croatia — current observations \(23\.12\.2026 04 h\)$/m)
  assert.equal(out.split("\n").length, 2)
  assert.match(out, /^- Zagreb \(45\.81, 16\): 6\.1 °C, potpuno oblačno, humidity 99%, pressure 1016\.9 hPa \(\+1\.7\), wind W 3\.3 m\/s$/m)
  await assert.rejects(() => countryObservations("nowhere"), /No DHMZ Croatian station matches "nowhere"/)

  stubFetch(EU)
  const eu = await europeObservations("amster")
  assert.equal(lastUrl, "https://vrijeme.hr/europa_n.xml")
  assert.match(eu, /^DHMZ Croatia — European city observations \(23\.12\.2026 03 h\)$/m)
  assert.match(eu, /^- Amsterdam: 6 °C, potpuno oblačno, humidity 94%, pressure 1017\.1 hPa \(\+1\.4\), wind SW 3 m\/s$/m)
  await assert.rejects(() => europeObservations("nowhere"), /No DHMZ European city matches "nowhere"/)
})

test("seaTemperatures formats latest readings and handles missing data", async () => {
  stubFetch(SEA)
  const out = await seaTemperatures()
  assert.equal(lastUrl, "https://vrijeme.hr/more_n.xml")
  assert.match(out, /^DHMZ Croatia — Adriatic sea temperatures \(22\.12\.2026, showing 3 of 3\)$/m)
  assert.match(out, /^- Božava: 14\.8 °C at 13 h$/m)
  assert.match(out, /^- Crikvenica\*: no reading$/m)
  assert.match(out, /^- Dubrovnik: 15\.5 °C at 13 h$/m)
  const one = await seaTemperatures("dubrovnik")
  assert.match(one, /showing 1 of 3/)
  assert.equal(one.split("\n").length, 2)
  await assert.rejects(() => seaTemperatures("nowhere"), /No DHMZ sea station matches "nowhere"/)
})

test("dailyForecast formats stations and texts and filters by place", async () => {
  stubFetch(FC)
  const out = await dailyForecast()
  assert.equal(lastUrl, "https://prognoza.hr/prognoza_danas.xml")
  assert.match(out, /^DHMZ Croatia — daily forecast \(created Wed Dec 23 00:00:00 2026\)$/m)
  assert.match(out, /^- sredisnja \(45\.82, 16\.03\): weather code 7, min 3 °C, max 8 °C, wind code 0$/m)
  assert.match(out, /^- Zagreb \(45\.82, 16\.03\): weather code 3, min 4 °C, max 8 °C, wind code 0$/m)
  assert.match(out, /^Text \(rh_text\): U unutrašnjosti često niski oblaci\.$/m)
  assert.match(out, /^Text \(zg_text\): U Zagrebu oblačno\.$/m)
  const one = await dailyForecast("zagreb")
  assert.equal(one.split("\n").filter((l) => l.startsWith("- ")).length, 1)
  assert.match(one, /^- Zagreb /m)
  await assert.rejects(() => dailyForecast("nowhere"), /No DHMZ forecast station matches "nowhere"/)
})

test("HTTP errors are clear", async () => {
  stubFetch("down", 503)
  await assert.rejects(() => countryObservations(), /DHMZ responded HTTP 503/)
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
  for (const required of ["current_observations", "europe_observations", "sea_temperatures", "daily_forecast"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

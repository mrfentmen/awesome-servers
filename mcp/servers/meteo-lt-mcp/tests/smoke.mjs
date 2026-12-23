/**
 * Live smoke test against the Lithuanian Hydrometeorological Service (meteo.lt) API.
 */
import {
  hydroObservations,
  latestObservations,
  listHydroStations,
  listPlaces,
  listStations,
  observationsByDate,
  placeForecast,
  placeInfo,
  stationInfo,
} from "../dist/api.js"

const checks = []
const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
const run = async (name, fn, ok) => {
  try {
    const out = await fn()
    checks.push([name, ok(out), out.split("\n")[0]])
  } catch (e) {
    checks.push([name, false, `threw: ${e instanceof Error ? e.message : String(e)}`])
  }
}

await run("list_stations", () => listStations("vilniaus", 5), (o) => /^Meteo\.lt — weather stations \(/.test(o) && /vilniaus-ams/.test(o))
await run("station_info", () => stationInfo("vilniaus-ams"), (o) => /^Meteo\.lt — station vilniaus-ams/.test(o) && /coordinates/.test(o))
await run("latest_observations", () => latestObservations("vilniaus-ams"), (o) => /^Meteo\.lt — latest observations at/.test(o) && /°C/.test(o))
await run("observations_by_date", () => observationsByDate("vilniaus-ams", yesterday), (o) => /^Meteo\.lt — hourly observations at/.test(o) && /records\)/.test(o))
await run("list_places", () => listPlaces("vilnius", 5), (o) => /^Meteo\.lt — forecast places \(/.test(o) && /vilnius/.test(o))
await run("place_info", () => placeInfo("vilnius"), (o) => /^Meteo\.lt — place vilnius/.test(o) && /country/.test(o))
await run("place_forecast", () => placeForecast("vilnius", 6), (o) => /^Meteo\.lt — long-term forecast for/.test(o) && /hourly steps\)/.test(o))
await run("list_hydro_stations", () => listHydroStations("nemajun", 5), (o) => /^Meteo\.lt — hydrological stations \(/.test(o) && /nemajunu-vms/.test(o))
await run("hydro_observations", () => hydroObservations("nemajunu-vms", yesterday), (o) => /^Meteo\.lt — hydrological observations at/.test(o) && /water level/.test(o))

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)

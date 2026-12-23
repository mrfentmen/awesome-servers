/**
 * Live smoke test against the IMGW public data API (Poland).
 */
import {
  hydroStation,
  hydroStations,
  hydrologyWarnings,
  meteoStation,
  meteoStations,
  synopObservations,
  weatherWarnings,
} from "../dist/api.js"

const checks = []
const run = async (name, fn, ok) => {
  try {
    const out = await fn()
    checks.push([name, ok(out), out.split("\n")[0]])
  } catch (e) {
    checks.push([name, false, `threw: ${e instanceof Error ? e.message : String(e)}`])
  }
}

await run("synop_observations", () => synopObservations(), (o) => /^IMGW — synoptic observations \(\d+ stations\)/.test(o) && /°C/.test(o))

let meteoCode = null
await run("meteo_stations", async () => {
  const out = await meteoStations(undefined, 3)
  const m = out.match(/^- (\S+) /m)
  if (m) meteoCode = m[1]
  return out
}, (o) => /^IMGW — meteorological stations \(/.test(o))
await run("meteo_station", () => meteoStation(meteoCode ?? "nope"), (o) => /^IMGW — meteorological station/.test(o) && /coordinates:/.test(o))

let hydroId = null
await run("hydro_stations", async () => {
  const out = await hydroStations(undefined, 3)
  const m = out.match(/^- (\S+) /m)
  if (m) hydroId = m[1]
  return out
}, (o) => /^IMGW — hydrological stations \(/.test(o) && /water level/.test(o))
await run("hydro_station", () => hydroStation(hydroId ?? "nope"), (o) => /^IMGW — hydrological station/.test(o) && /river:/.test(o))

await run("weather_warnings", () => weatherWarnings(), (o) => /^IMGW — meteorological warnings/.test(o))
await run("hydrology_warnings", () => hydrologyWarnings(), (o) => /^IMGW — hydrological warnings/.test(o))

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)

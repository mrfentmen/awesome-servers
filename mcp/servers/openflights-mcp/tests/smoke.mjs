/**
 * Live smoke test against the OpenFlights data files on GitHub.
 */
import { airportDetails, airportRoutes, searchAirlines, searchAirports } from "../dist/api.js"

const checks = []

const airports = await searchAirports("Heathrow", 3)
checks.push(["search_airports", /^OpenFlights — airports matching "Heathrow"/.test(airports) && /LHR/.test(airports), airports.split("\n")[1] ?? airports.split("\n")[0]])

const lhr = await airportDetails("LHR")
checks.push(["airport", /^OpenFlights — London Heathrow Airport/.test(lhr) && /Coordinates: /.test(lhr), lhr.split("\n")[0]])

const airlines = await searchAirlines("British Airways", 3)
checks.push(["search_airlines", /^OpenFlights — airlines matching "British Airways"/.test(airlines) && /British Airways/.test(airlines), airlines.split("\n")[1] ?? airlines.split("\n")[0]])

const routes = await airportRoutes("LHR", 5)
checks.push(["airport_routes", /^OpenFlights — routes for LHR/.test(routes) && /→/.test(routes), routes.split("\n")[1] ?? routes.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)

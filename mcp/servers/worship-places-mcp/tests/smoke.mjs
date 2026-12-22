/**
 * Live smoke test against the real OpenStreetMap Overpass mirrors and Nominatim.
 */
import { geocodePlace, getWorshipPlace, listReligionTags, nearbyWorshipPlaces, searchWorshipPlaces, worshipStats } from "../dist/api.js"

const checks = []

const geo = await geocodePlace("Times Square, New York")
checks.push(["geocode_place", /Times Square/.test(geo.text) && geo.top !== undefined, geo.text.split("\n").slice(0, 3).join(" | ")])

const near = await nearbyWorshipPlaces({ lat: 40.758, lon: -73.9855, radius_m: 1200, limit: 3 })
const nearOk = /Places of worship within 1200 m/.test(near) && /\d\. .+ — \d+ m/.test(near)
checks.push(["nearby_worship_places", nearOk, near.split("\n").slice(0, 3).join(" | ")])

const search = await searchWorshipPlaces({ place: "Brooklyn, New York", radius_m: 1500, religion: "muslim", limit: 3 })
checks.push(["search_worship_places (muslim)", /Around /.test(search) && (/mosque|masjid|islamic|muslim/i.test(search) || /No place of worship matched/.test(search)), search.split("\n").slice(0, 3).join(" | ")])

const stats = await worshipStats({ lat: 40.758, lon: -73.9855, radius_m: 1500 })
checks.push(["worship_stats", /By religion:/.test(stats) && /christian|muslim|jewish/.test(stats), stats.split("\n")[0]])

const idMatch = /(node|way|relation)\/(\d+)/.exec(near.split("\n").slice(4).join("\n") || near)
let placeOk = false
let placeDetail = "no osm id found in nearby result"
if (idMatch) {
  try {
    const place = await getWorshipPlace(idMatch[1], Number(idMatch[2]))
    placeOk = /Tags:/.test(place) || new RegExp(`${idMatch[1]}/${idMatch[2]}`).test(place)
    placeDetail = place.split("\n")[0]
  } catch (e) {
    placeDetail = String(e)
  }
}
checks.push(["get_worship_place", placeOk, placeDetail])

const tags = listReligionTags()
checks.push(["list_religion_tags", /religion= values/.test(tags), tags.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)

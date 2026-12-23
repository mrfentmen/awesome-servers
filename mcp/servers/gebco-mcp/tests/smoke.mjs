/**
 * Live smoke test against the GEBCO WMS and download portal metadata.
 */
import { listFormats, listGrids, listLayers, mapUrl } from "../dist/api.js"

const checks = []

const layers = await listLayers()
checks.push(["list_layers", /^GEBCO — WMS layers/.test(layers) && /GEBCO_LATEST_2/.test(layers), layers.split("\n")[0]])

const grids = await listGrids()
checks.push(["list_grids", /^GEBCO — downloadable grids/.test(grids) && /gebco_2026_global|gebco_2025_global|gebco_2024_global/.test(grids), grids.split("\n")[0]])

const formats = await listFormats()
checks.push(["list_formats", /^GEBCO — download formats/.test(formats) && /NetCDF/.test(formats), formats.split("\n")[0]])

const map = await mapUrl("GEBCO_LATEST_2", 50, -10, 53, -5, 256, 256)
const mapUrlText = map.split("\n")[1]
let mapOk = false
let mapDetail = ""
try {
  const res = await fetch(mapUrlText)
  const ct = res.headers.get("content-type") || ""
  mapOk = res.ok && ct.startsWith("image/")
  mapDetail = `GET ${mapUrlText.slice(0, 60)}... -> HTTP ${res.status} ${ct}`
} catch (e) {
  mapDetail = `GET failed: ${e instanceof Error ? e.message : String(e)}`
}
checks.push(["map_url (live GET)", /^GEBCO — WMS map URL/.test(map) && mapOk, mapDetail])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)

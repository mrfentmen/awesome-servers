/**
 * Live smoke test against the Helioviewer API v2.
 */
import { getClosestImage, getImageHeader, getStatus, listDataSources, resetCache } from "../dist/api.js"

resetCache()
const checks = []

const sources = await listDataSources({ observatory: "SDO", keyword: "AIA", limit: 5 })
checks.push(["list_data_sources", /^Helioviewer data sources — \d+ of \d+ total \(observatory=SDO, keyword="AIA"\)/m.test(sources) && /sourceId 10 — SDO\//.test(sources), sources.split("\n")[2] ?? sources.split("\n")[0]])

const status = await getStatus()
checks.push(["get_status", /^- AIA — .+ — last image .+ \(\d+ s behind, level \d+\)$/m.test(status), status.split("\n")[2] ?? status])

const img = await getClosestImage({ date: "2026-12-01T00:00:00Z", source_id: 10 })
checks.push(["get_closest_image", /^# AIA 171 — image id \d+$/m.test(img) && /^Dimensions: \d+ x \d+ px$/m.test(img), img.split("\n")[1] ?? img])

const idMatch = /image id (\d+)/.exec(img)
const header = await getImageHeader({ id: Number(idMatch[1]) })
checks.push(["get_image_header", /^# JP2 \/ FITS header — image id \d+$/m.test(header) && /^FITS:$/m.test(header) && /^TELESCOP: SDO$/m.test(header), header.split("\n")[3] ?? header.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)

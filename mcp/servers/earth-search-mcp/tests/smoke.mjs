/**
 * Live smoke test against Element 84 Earth Search STAC API.
 */
import { getScene, listCollections, resetCache, searchScenes } from "../dist/api.js"

resetCache()
const checks = []

const cols = await listCollections()
checks.push(["list_collections", /^Earth Search STAC collections — \d+$/m.test(cols) && /^sentinel-2-l2a — /m.test(cols), cols.split("\n")[0]])

const collection = "sentinel-2-l2a"
const scenes = await searchScenes({
  collection,
  west: -74.1,
  south: 40.6,
  east: -73.9,
  north: 40.8,
  start_date: "2026-12-01",
  end_date: "2026-12-20",
  max_cloud_cover: 50,
  limit: 2,
})
const firstId = scenes.match(/^([A-Za-z0-9_.:-]+) — /m)?.[1] ?? ""
checks.push(["search_scenes", /^Earth Search scenes — matched \d+, showing \d+/.test(scenes) && firstId.length > 0, scenes.split("\n")[0]])

let scene = ""
if (firstId) scene = await getScene({ collection, item_id: firstId })
checks.push(["get_scene", /^# /.test(scene) && /^Assets \(\d+\):$/m.test(scene), scene.split("\n")[0] || "(no id)"])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)

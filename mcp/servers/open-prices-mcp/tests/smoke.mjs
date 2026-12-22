/**
 * Live smoke test against the Open Prices API.
 */
import { getPrice, productPrices, resetCache, searchPrices } from "../dist/api.js"

resetCache()
const checks = []

const list = await searchPrices({ product_code: "3017620422003", size: 3 })
const firstId = Number(list.match(/^- #(\d+) — /m)?.[1] ?? 0)
checks.push(["search_prices Nutella", /^Open Prices — total \d+ prices/.test(list) && firstId > 0, list.split("\n")[0]])

let detail = ""
if (firstId) detail = await getPrice({ id: firstId })
checks.push(["get_price", /^# Price #\d+ — /.test(detail) && /^Price: /.test(detail.split("\n")[1] ?? ""), detail.split("\n")[0] || "(no id)"])

const product = await productPrices({ product_code: "3017620422003", size: 2 })
checks.push(["product_prices", /^Open Prices for product 3017620422003 — total \d+ prices/.test(product), product.split("\n")[0]])

let failed = 0
for (const [name, ok, detailText] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detailText}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)

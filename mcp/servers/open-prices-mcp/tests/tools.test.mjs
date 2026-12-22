import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getPrice, productPrices, resetCache, searchPrices } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const NUTELLA = {
  id: 380507,
  product_code: "3017620422003",
  product_name: null,
  price: 4.39,
  currency: "EUR",
  date: "2026-12-14",
  created: "2026-12-20T21:11:17.363597Z",
  updated: "2026-12-20T21:11:17.363597Z",
  price_per: "unit",
  price_is_discounted: false,
  price_without_discount: null,
  category_tag: "en:spreads",
  labels_tags: ["en:no-gluten"],
  origins_tags: ["en:italy"],
  owner: "someone",
  owner_comment: "good",
  location_osm_id: 2385605980,
  location_osm_type: "NODE",
  location: {
    osm_name: "Monoprix",
    osm_display_name: "Monoprix, 12 Rue Houdan, Sceaux, France",
    osm_address_city: "Sceaux",
    osm_address_country: "France",
    osm_type: "NODE",
    osm_id: 2385605980,
  },
  product: {
    code: "3017620422003",
    product_name: "Nutella",
    brands: "Ferrero",
    quantity: "400 g",
    categories_tags: ["en:breakfasts", "en:desserts", "en:spreads"],
  },
}

const UNNAMED = {
  id: 381269,
  product_code: "8809108570086",
  product_name: null,
  price: 19.99,
  currency: "USD",
  date: null,
  created: "2026-12-22T05:37:07.545321Z",
  location_osm_id: null,
  location: null,
  product: { code: "8809108570086", product_name: null },
}

const LIST = { items: [NUTELLA, UNNAMED], page: 1, pages: 9, size: 20, total: 167 }

let fetchCalls = 0
const seenUrls = []
function stubFetch() {
  fetchCalls = 0
  seenUrls.length = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    seenUrls.push(u)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u.startsWith("https://prices.openfoodfacts.org/api/v1/prices/") && !u.includes("?")) {
      const id = u.split("/").pop()
      if (id === "380507") return json(NUTELLA)
      if (id === "999999") return json({ detail: "Not Found" }, 404)
    }
    if (u.startsWith("https://prices.openfoodfacts.org/api/v1/prices?")) {
      if (u.includes("product_code=0000")) return json({ items: [], page: 1, pages: 1, size: 20, total: 0 })
      return json(LIST)
    }
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("search_prices builds query params and formats price rows", async () => {
  const out = await searchPrices({ product_code: "3017620422003", currency: "eur", size: 2 })
  assert.equal(
    seenUrls[0],
    "https://prices.openfoodfacts.org/api/v1/prices?product_code=3017620422003&currency=EUR&order_by=-created&page=1&size=2"
  )
  assert.match(out, /^Open Prices — total 167 prices, page 1 of 9 \(showing 2\)$/m)
  assert.match(out, /^- #380507 — 2026-12-14 — Nutella \(3017620422003\) — 4\.39 EUR — Monoprix, Sceaux — en:spreads$/m)
  assert.match(out, /^- #381269 — 2026-12-22 — \(unnamed product\) \(8809108570086\) — 19\.99 USD — unknown location$/m)
  assert.match(out, /Call get_price with an id/)

  const empty = await searchPrices({ product_code: "0000" })
  assert.match(empty, /^Open Prices — total 0 prices\. No prices match/)

  const withStore = await searchPrices({ location_osm_id: 123, location_osm_type: "node" })
  assert.match(seenUrls.at(-1), /location_osm_id=123&location_osm_type=NODE/)

  await assert.rejects(() => searchPrices({ product_code: "12" }), /product_code must be 4-30/)
  await assert.rejects(() => searchPrices({ location_osm_id: 123 }), /location_osm_id and location_osm_type must be given together/)
  await assert.rejects(() => searchPrices({ location_osm_id: 123, location_osm_type: "NODE", currency: "EURO" }), /currency must be a 3-letter code/)
  await assert.rejects(() => searchPrices({ order_by: "-price" }), /order_by must be -created/)
  await assert.rejects(() => searchPrices({ size: 101 }), /size must be an integer between 1 and 100/)
})

test("get_price formats product, discount, store and tags", async () => {
  const out = await getPrice({ id: 380507 })
  assert.match(out, /^# Price #380507 — Nutella \(3017620422003\)$/m)
  assert.match(out, /^Price: 4\.39 EUR per unit$/m)
  assert.match(out, /^Date: 2026-12-14 · Added: 2026-12-20T21:11:17\.363597Z · Updated: 2026-12-20T21:11:17\.363597Z$/m)
  assert.match(out, /^Product: Nutella \(3017620422003\) — brand: Ferrero — quantity: 400 g$/m)
  assert.match(out, /^Categories: en:breakfasts, en:desserts, en:spreads$/m)
  assert.match(out, /^Location: Monoprix, Sceaux, France$/m)
  assert.match(out, /^Address: Monoprix, 12 Rue Houdan, Sceaux, France$/m)
  assert.match(out, /^OSM: NODE 2385605980$/m)
  assert.match(out, /^Category tag: en:spreads$/m)
  assert.match(out, /^Labels: en:no-gluten$/m)
  assert.match(out, /^Origins: en:italy$/m)
  assert.match(out, /^Source: https:\/\/prices\.openfoodfacts\.org\/api\/v1\/prices\/380507$/m)

  await assert.rejects(() => getPrice({ id: 999999 }), /Open Prices responded HTTP 404/)
  await assert.rejects(() => getPrice({ id: 0 }), /id must be a positive integer/)
})

test("product_prices filters by barcode and validates", async () => {
  const out = await productPrices({ product_code: "3017620422003", size: 1, page: 2 })
  assert.match(seenUrls[0], /^https:\/\/prices\.openfoodfacts\.org\/api\/v1\/prices\?product_code=3017620422003&order_by=-created&page=2&size=1$/)
  assert.match(out, /^Open Prices for product 3017620422003 — total 167 prices, page 1 of 9 \(showing 2\)$/m)
  await assert.rejects(() => productPrices({ product_code: "" }), /product_code must be 4-30/)
})

test("caching and HTTP errors are clear", async () => {
  await searchPrices({ product_code: "3017620422003" })
  await searchPrices({ product_code: "3017620422003" })
  assert.equal(fetchCalls, 1)
  resetCache()
  globalThis.fetch = async () => new Response("nope", { status: 500 })
  await assert.rejects(() => searchPrices({}), /Open Prices responded HTTP 500/)
  resetCache()
  globalThis.fetch = async () => new Response("not json", { status: 200 })
  await assert.rejects(() => searchPrices({}), /Open Prices returned invalid JSON/)
  resetCache()
  globalThis.fetch = async () => {
    throw new Error("offline")
  }
  await assert.rejects(() => searchPrices({}), /Open Prices request failed: offline/)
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

test("server boots and registers its 3 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 3)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["search_prices", "get_price", "product_prices"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

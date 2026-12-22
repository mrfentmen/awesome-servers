import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { checkProduct, getText, listTopics, resetCache, searchKashrut } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const CHAPTER_TEXTS = {
  1: ["Signs of permitted animals: split hoof and chews the cud.", "Signs of permitted fish: fins and scales."],
  6: ["Blood is forbidden."],
  9: ["You shall not cook a kid in its mother's milk.", "Meat and milk cooked together is forbidden."],
}

let fetchCalls = 0
let lastUrl = ""
function stubFetch() {
  fetchCalls = 0
  lastUrl = ""
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    lastUrl = u
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u.startsWith("https://www.sefaria.org/api/v3/texts/")) {
      const ref = decodeURIComponent(u.split("/api/v3/texts/")[1].split("?")[0])
      const m = /^Mishneh Torah, Forbidden Foods\.(\d+)(?:\.(\d+))?$/.exec(ref)
      if (!m) return json({ error: "unknown ref" }, 404)
      const ch = Number(m[1])
      const h = m[2] !== undefined ? Number(m[2]) : undefined
      const items = CHAPTER_TEXTS[ch] ?? [`Chapter ${ch} rule about other foods.`]
      if (h === undefined) return json({ versions: [{ text: items }] })
      if (h < 1 || h > items.length) return json({ error: "not found" }, 404)
      return json({ versions: [{ text: items[h - 1] }] })
    }
    if (u.startsWith("https://world.openfoodfacts.org/api/v2/product/")) {
      const m = /\/product\/(\d+)\.json/.exec(u)
      const code = m ? m[1] : ""
      if (code === "06175700") {
        return json({
          status: 1,
          product: {
            product_name: "Kosher Dill Pickles",
            brands: "Acme",
            labels: "Fair trade, Kosher, Vegetarian",
            labels_tags: ["en:fair-trade", "en:kosher", "en:vegetarian"],
            ingredients_text: "Cucumbers, water, salt.",
            allergens_tags: [],
            categories_tags: ["en:pickles"],
            countries_tags: ["en:united-states"],
            quantity: "500 g",
          },
        })
      }
      if (code === "12345678") {
        return json({ status: 1, product: { product_name: "Plain Crackers", brands: "Beta", labels: "", labels_tags: [] } })
      }
      if (code === "00000000") return json({ status: 0, status_verbose: "no code or invalid code" })
      if (code === "99999999") return json({ error: "boom" }, 500)
      return json({ status: 0 }, 200)
    }
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_topics lists the 17 chapters", () => {
  const out = listTopics()
  assert.match(out, /^Mishneh Torah, Forbidden Foods \(Hilchot Ma'achalot Asurot\) — 17 chapters/m)
  assert.match(out, /^1\. Forbidden species and kosher signs/m)
  assert.match(out, /^9\. Meat and milk/m)
  assert.match(out, /^17\. Kashering utensils/m)
})

test("get_text reads chapters and single halachot, accepts short and full refs", async () => {
  const chapter = await getText({ ref: "9" })
  assert.match(chapter, /^Mishneh Torah, Forbidden Foods — Chapter 9: Meat and milk/m)
  assert.match(chapter, /2 halachot · Meat and milk\./)
  assert.match(chapter, /1\. You shall not cook a kid in its mother's milk\./)
  assert.match(chapter, /2\. Meat and milk cooked together is forbidden\./)
  assert.match(chapter, /https:\/\/www\.sefaria\.org\/Mishneh%20Torah%2C%20Forbidden%20Foods\.9/)
  const halacha = await getText({ ref: "9:1" })
  assert.match(halacha, /^Mishneh Torah, Forbidden Foods 9:1 — Meat and milk/m)
  assert.match(halacha, /You shall not cook a kid in its mother's milk\./)
  assert.doesNotMatch(halacha, /Meat and milk cooked together/)
  const full = await getText({ ref: "Mishneh Torah, Forbidden Foods.9.2" })
  assert.match(full, /^Mishneh Torah, Forbidden Foods 9:2 — Meat and milk/m)
  assert.match(full, /Meat and milk cooked together is forbidden\./)
  await assert.rejects(() => getText({ ref: "abc" }), /ref must look like/)
  await assert.rejects(() => getText({ ref: "18" }), /chapter must be between 1 and 17/)
  await assert.rejects(() => getText({ ref: "0" }), /chapter must be between 1 and 17/)
  await assert.rejects(() => getText({ ref: "9:0" }), /halacha must be a positive integer/)
  await assert.rejects(() => getText({ ref: "9:99" }), /has no English text/)
})

test("search_kashrut searches all 17 chapters, ranks phrases and respects the limit", async () => {
  const out = await searchKashrut({ query: "milk", limit: 5 })
  assert.match(out, /^Matches for "milk" in Mishneh Torah, Forbidden Foods \(17 chapters, 19 halachot\) — showing 2 of 2/m)
  assert.match(out, /- Forbidden Foods 9:1 \(Meat and milk\): "You shall not cook a kid in its mother's milk\."/)
  assert.match(out, /- Forbidden Foods 9:2 \(Meat and milk\):/)
  assert.equal(fetchCalls, 17)
  const phrase = await searchKashrut({ query: "meat and milk", limit: 5 })
  assert.match(phrase, /showing 1 of 1/)
  assert.match(phrase, /Forbidden Foods 9:2/)
  const ranked = await searchKashrut({ query: "forbidden", limit: 5 })
  assert.match(ranked, /showing 2 of 2/)
  const limited = await searchKashrut({ query: "the", limit: 1 })
  assert.match(limited, /showing 1 of \d+/)
  const none = await searchKashrut({ query: "zzzznothing" })
  assert.match(none, /No halachot matched "zzzznothing" in Mishneh Torah, Forbidden Foods \(17 chapters, 19 halachot\)\./)
  await assert.rejects(() => searchKashrut({ query: "a" }), /2 to 80 characters/)
  await assert.rejects(() => searchKashrut({ query: "milk", limit: 50 }), /between 1 and 20/)
})

test("check_product reports kosher labels, missing labels and missing products", async () => {
  const kosher = await checkProduct({ barcode: "06175700" })
  assert.match(kosher, /^Product: Kosher Dill Pickles \(Acme\)/m)
  assert.match(kosher, /^Barcode: 06175700/m)
  assert.match(kosher, /^Kosher label: found \(labels mention "Kosher"\)/m)
  assert.match(kosher, /^All labels: Fair trade, Kosher, Vegetarian/m)
  assert.match(kosher, /^Ingredients: Cucumbers, water, salt\./m)
  assert.match(kosher, /^Categories: pickles/m)
  assert.match(kosher, /^Countries: united states/m)
  assert.match(kosher, /https:\/\/world\.openfoodfacts\.org\/product\/06175700/)
  assert.match(kosher, /not proof of kosher certification/)
  assert.match(lastUrl, /fields=product_name/)
  const plain = await checkProduct({ barcode: "12-345-678" })
  assert.match(plain, /^Product: Plain Crackers \(Beta\)/m)
  assert.match(plain, /^Kosher label: not found in Open Food Facts labels/m)
  assert.match(plain, /^All labels: \(none listed\)/m)
  assert.match(plain, /^Barcode: 12345678/m)
  const missing = await checkProduct({ barcode: "00000000" })
  assert.match(missing, /^Barcode 00000000 was not found in Open Food Facts\./m)
  assert.match(missing, /says nothing about whether it is kosher/)
  await assert.rejects(() => checkProduct({ barcode: "99999999" }), /Open Food Facts responded HTTP 500/)
  await assert.rejects(() => checkProduct({ barcode: "abc" }), /barcode must be 6 to 14 digits/)
  await assert.rejects(() => checkProduct({ barcode: "123456789012345" }), /barcode must be 6 to 14 digits/)
})

test("caching skips repeat Sefaria requests", async () => {
  await getText({ ref: "9" })
  const afterFirst = fetchCalls
  await getText({ ref: "9" })
  assert.equal(fetchCalls, afterFirst)
  await getText({ ref: "9:1" })
  assert.equal(fetchCalls, afterFirst + 1)
  await getText({ ref: "9:1" })
  assert.equal(fetchCalls, afterFirst + 1)
  await searchKashrut({ query: "milk" })
  assert.equal(fetchCalls, afterFirst + 17)
  await searchKashrut({ query: "blood" })
  assert.equal(fetchCalls, afterFirst + 17)
})

test("Sefaria HTTP errors are clear", async () => {
  globalThis.fetch = async () => new Response("nope", { status: 503 })
  await assert.rejects(() => getText({ ref: "1" }), /Sefaria responded HTTP 503/)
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
  for (const required of ["list_topics", "get_text", "search_kashrut", "check_product"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

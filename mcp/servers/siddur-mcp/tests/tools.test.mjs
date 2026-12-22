import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { findPrayer, getPrayer, listSections, resetCache } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const ASHKENAZ_INDEX = {
  title: "Siddur Ashkenaz",
  schema: {
    title: "Siddur Ashkenaz",
    nodes: [
      {
        title: "Weekday",
        nodes: [
          {
            title: "Shacharit",
            nodes: [
              {
                title: "Preparatory Prayers",
                nodes: [{ title: "Modeh Ani" }, { title: "Netilat Yadayim" }, { title: "Empty Prayer" }],
              },
              { title: "Hallel" },
            ],
          },
          { title: "Minchah", nodes: [{ title: "Ashrei" }] },
        ],
      },
      { title: "Shabbat", nodes: [{ title: "Kabbalat Shabbat", nodes: [{ title: "Lecha Dodi" }] }] },
    ],
  },
}

const SEFARD_INDEX = {
  title: "Siddur Sefard",
  schema: {
    title: "Siddur Sefard",
    nodes: [{ title: "Weekday", nodes: [{ title: "Shacharit", nodes: [{ title: "Hodu" }] }] }],
  },
}

const EDOT_INDEX = {
  title: "Siddur Edot HaMizrach",
  schema: {
    title: "Siddur Edot HaMizrach",
    nodes: [{ title: "Shabbat", nodes: [{ title: "Lecha Dodi" }] }],
  },
}

let fetchCalls = 0
function stubFetch() {
  fetchCalls = 0
  globalThis.fetch = async (rawUrl) => {
    fetchCalls += 1
    const u = String(rawUrl)
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
    if (u.includes("/api/index/")) {
      const title = decodeURIComponent(u.split("/api/index/")[1])
      if (title === "Siddur Ashkenaz") return json(ASHKENAZ_INDEX)
      if (title === "Siddur Sefard") return json(SEFARD_INDEX)
      if (title === "Siddur Edot HaMizrach") return json(EDOT_INDEX)
      return json({ error: "not found" }, 404)
    }
    if (u.includes("/api/texts/")) {
      const ref = decodeURIComponent(u.split("/api/texts/")[1].split("?")[0])
      if (ref.endsWith("Modeh Ani")) {
        return json({
          ref,
          text: ["<b>I give thanks</b> before You, living and eternal King&nbsp;who returns my soul to me."],
          he: ["מוֹדֶה אֲנִי לְפָנֶיךָ, מֶלֶךְ חַי וְקַיָּם."],
        })
      }
      if (ref.endsWith("Lecha Dodi")) {
        return json({ ref, text: ["Come, my beloved, to meet the bride."], he: ["לְכָה דוֹדִי לִקְרַאת כַּלָּה."] })
      }
      if (ref.endsWith("Hodu")) {
        return json({ ref, text: ["Give thanks to the Lord, call on His name."], he: ["הוֹדוּ לַיהוָה קִרְאוּ בִשְׁמוֹ."] })
      }
      if (ref.endsWith("Hallel")) return json({ error: "boom" }, 500)
      if (ref.endsWith("Netilat Yadayim")) return json({ ref, text: [], he: [] })
      if (ref.endsWith("Empty Prayer")) return json({ ref, text: [], he: [] })
      return json({ error: "not found" }, 404)
    }
    if (u.includes("/api/v3/texts/")) {
      const ref = decodeURIComponent(u.split("/api/v3/texts/")[1].split("?")[0])
      const version = new URL(u).searchParams.get("version")
      if (ref.endsWith("Hallel")) {
        return json({ versions: [{ text: version === "hebrew" ? ["הַלְלוּיָהּ"] : ["Praise the Lord!"] }] })
      }
      return json({ versions: [] })
    }
    return json({ error: "not found" }, 404)
  }
}

test.beforeEach(() => {
  resetCache()
  stubFetch()
})

test("list_siddur_sections shows top-level sections, counts and sub-sections", async () => {
  const top = await listSections({})
  assert.match(top, /^Siddur Ashkenaz — 6 prayers/m)
  assert.match(top, /- Weekday — 5 prayers/)
  assert.match(top, /- Shabbat — 1 prayers/)
  const weekday = await listSections({ siddur: "ashkenaz", section: "Weekday" })
  assert.match(weekday, /^Siddur Ashkenaz › Weekday — 5 prayers/m)
  assert.match(weekday, /- Shacharit — 4 prayers/)
  assert.match(weekday, /- Minchah — 1 prayers/)
  const deep = await listSections({ siddur: "ashkenaz", section: "Weekday, Shacharit, Preparatory Prayers" })
  assert.match(deep, /^Siddur Ashkenaz › Weekday › Shacharit › Preparatory Prayers — 3 prayers/m)
  assert.match(deep, /- Modeh Ani/)
  assert.match(deep, /- Netilat Yadayim/)
  const leaf = await listSections({ siddur: "ashkenaz", section: "Weekday, Shacharit, Hallel" })
  assert.match(leaf, /is a single prayer, not a section/)
  assert.match(leaf, /Siddur Ashkenaz, Weekday, Shacharit, Hallel/)
  await assert.rejects(() => listSections({ siddur: "ashkenaz", section: "Nope" }), /No section "Nope" under Siddur Ashkenaz\. Available: Weekday, Shabbat/)
  await assert.rejects(() => listSections({ siddur: "bogus" }), /Unknown siddur/)
})

test("find_prayer matches titles and paths, in one siddur or all three", async () => {
  const one = await findPrayer({ query: "modeh", siddur: "ashkenaz", limit: 5 })
  assert.match(one, /^Prayers matching "modeh" in Siddur Ashkenaz — showing 1 of 1/m)
  assert.match(one, /- Siddur Ashkenaz, Weekday, Shacharit, Preparatory Prayers, Modeh Ani/)
  const all = await findPrayer({ query: "lecha dodi", limit: 10 })
  assert.match(all, /^Prayers matching "lecha dodi" in all three siddurim — showing 2 of 2/m)
  assert.match(all, /- Siddur Ashkenaz, Shabbat, Kabbalat Shabbat, Lecha Dodi/)
  assert.match(all, /- Siddur Edot HaMizrach, Shabbat, Lecha Dodi/)
  const pathHit = await findPrayer({ query: "weekday shacharit", siddur: "ashkenaz", limit: 25 })
  assert.match(pathHit, /showing 4 of 4/)
  const none = await findPrayer({ query: "zzzznothing" })
  assert.match(none, /No prayer titles match "zzzznothing" in all three siddurim/)
  await assert.rejects(() => findPrayer({ query: "a" }), /2 to 80 characters/)
  await assert.rejects(() => findPrayer({ query: "modeh", limit: 99 }), /between 1 and 25/)
})

test("get_prayer reads Hebrew and English, cleans HTML and accepts path or full ref", async () => {
  const out = await getPrayer({ ref: "Weekday, Shacharit, Preparatory Prayers, Modeh Ani" })
  assert.match(out, /^# Modeh Ani$/m)
  assert.match(out, /Ref: Siddur Ashkenaz, Weekday, Shacharit, Preparatory Prayers, Modeh Ani/)
  assert.match(out, /Hebrew:\nמוֹדֶה אֲנִי לְפָנֶיךָ, מֶלֶךְ חַי וְקַיָּם\./)
  assert.match(out, /English:\nI give thanks before You, living and eternal King who returns my soul to me\./)
  assert.doesNotMatch(out, /<b>|&nbsp;/)

  const full = await getPrayer({ ref: "siddur ashkenaz, weekday, shacharit, hallel" })
  assert.match(full, /^# Hallel$/m)
  assert.match(full, /English:\nPraise the Lord!/)
  assert.match(full, /Hebrew:\nהַלְלוּיָהּ/)

  const fromPrefix = await getPrayer({ ref: "Siddur Sefard, Weekday, Shacharit, Hodu" })
  assert.match(fromPrefix, /^# Hodu$/m)
  assert.match(fromPrefix, /Give thanks to the Lord/)

  await assert.rejects(() => getPrayer({ ref: "Weekday, Shacharit, Modeh" }), /was not found in Siddur Ashkenaz[\s\S]*Modeh Ani/)
  await assert.rejects(() => getPrayer({ ref: "Weekday, Shacharit, Preparatory Prayers, Netilat Yadayim" }), /has no text indexed for this prayer/)
  await assert.rejects(() => getPrayer({ ref: "ab" }), /3 to 400 characters/)
})

test("caching avoids repeat requests", async () => {
  await getPrayer({ ref: "Weekday, Shacharit, Preparatory Prayers, Modeh Ani" })
  const before = fetchCalls
  const again = await getPrayer({ ref: "Weekday, Shacharit, Preparatory Prayers, Modeh Ani" })
  assert.match(again, /Modeh Ani/)
  assert.equal(fetchCalls, before)
  await findPrayer({ query: "modeh ani", siddur: "ashkenaz" })
  assert.equal(fetchCalls, before)
})

test("Sefaria HTTP errors are reported clearly", async () => {
  globalThis.fetch = async () => new Response("nope", { status: 503 })
  await assert.rejects(() => listSections({ siddur: "ashkenaz" }), /Sefaria responded HTTP 503/)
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
  for (const required of ["list_siddur_sections", "find_prayer", "get_prayer"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { getDataset, parseDetail, parseSearchResult, searchDatasets } from "../dist/api.js"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const LIST = {
  help: "ok",
  success: true,
  result: {
    search_count: 2,
    search_result: [
      {
        nid: 179624,
        title: "自行檢定廠商膜式氣量計資料集",
        agency_name: "經濟部標準檢驗局",
        agency_name_en: "Bureau of Standards Metrology and Inspection, MOEA",
        category_name: "公共資訊",
        content: "提供膜式氣量計自行檢定廠商查詢",
        changed: { date: "2026-12-22 16:48:17.000000", timezone: "Asia/Taipei" },
      },
      { nid: 6564, title: "空氣品質資料", agency_name: "環境部", category_name: "生活安全", content: "", changed: { date: "2026-12-01 08:00:00.000000" } },
    ],
  },
}

const DETAIL = {
  help: "ok",
  success: true,
  result: {
    datasetId: 179624,
    identifier: "179624",
    title: "自行檢定廠商膜式氣量計資料集",
    description: "提供膜式氣量計自行檢定廠商查詢",
    type: "系統介面",
    license: "政府資料開放授權條款-第1版",
    cost: "免費",
    dataProvider: "經濟部標準檢驗局",
    categoryService: "公共資訊",
    categoryDataset: "檔案資料",
    updateFrequency: "不更新",
    publishedDate: "2026-12-22",
    modifiedDate: "2026-12-22",
    keyword: "膜式氣量計, 檢定",
    apiDocUrl: "https://example.gov.tw/swagger",
    relatedUrl: "",
    distribution: [
      {
        resourceFormat: "CSV",
        resourceDescription: "每日凌晨1時更新",
        resourceDownloadUrl: "https://data.gov.tw/datasets/export/csv",
        resourceAmount: 1000,
        resourceField: [{ name: "自檢許可字號", description: "" }, { name: "廠商名稱", description: "" }, "聯絡電話"],
        resourceOasUrl: "https://example.gov.tw/oas",
      },
    ],
  },
}

let lastUrl = ""
function stubFetch(handler) {
  lastUrl = ""
  globalThis.fetch = async (url) => {
    lastUrl = String(url)
    return handler(lastUrl)
  }
}

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })

test("parsers read search results and dataset details", () => {
  const { count, items } = parseSearchResult(LIST.result)
  assert.equal(count, 2)
  assert.equal(items[0].id, "179624")
  assert.equal(items[0].title, "自行檢定廠商膜式氣量計資料集")
  assert.equal(items[0].agency, "經濟部標準檢驗局")
  assert.equal(items[0].updated, "2026-12-22")
  assert.throws(() => parseSearchResult({}), /unexpected response/)

  const d = parseDetail(DETAIL.result)
  assert.equal(d.id, "179624")
  assert.equal(d.category, "公共資訊 / 檔案資料")
  assert.equal(d.resources.length, 1)
  assert.deepEqual(d.resources[0].fields, ["自檢許可字號", "廠商名稱", "聯絡電話"])
  assert.equal(d.resources[0].rows, 1000)
  assert.throws(() => parseDetail({}), /unexpected response/)
})

test("searchDatasets builds the query URL and formats results", async () => {
  stubFetch(() => json(LIST))
  const out = await searchDatasets("空氣", 2, 5)
  assert.equal(lastUrl, "https://data.gov.tw/api/v2/rest/dataset/metadata/list?page_limit=5&page_num=2&key=%E7%A9%BA%E6%B0%A3&agency=&sort=")
  assert.match(out, /^data\.gov\.tw — datasets matching "空氣" \(page 2, showing 2 of 2\)$/m)
  assert.match(out, /^- 179624: 自行檢定廠商膜式氣量計資料集 — 經濟部標準檢驗局 \[公共資訊\] — updated 2026-12-22$/m)

  stubFetch(() => json({ success: true, result: { search_count: 0, search_result: [] } }))
  const none = await searchDatasets("zzzz", 1, 5)
  assert.equal(none, 'data.gov.tw — datasets matching "zzzz" (page 1, 0 results)\nNo datasets found.')
  await assert.rejects(() => searchDatasets(""), /query must be 1 to 100 characters/)
  await assert.rejects(() => searchDatasets("x", 0, 5), /page must be an integer from 1 to 1000/)
  await assert.rejects(() => searchDatasets("x", 1, 0), /limit must be an integer from 1 to 50/)
})

test("getDataset formats metadata and resources", async () => {
  stubFetch(() => json(DETAIL))
  const out = await getDataset("179624")
  assert.equal(lastUrl, "https://data.gov.tw/api/v2/rest/dataset/179624")
  assert.match(out, /^data\.gov\.tw — 自行檢定廠商膜式氣量計資料集 \(id 179624\)$/m)
  assert.match(out, /^Provider: 經濟部標準檢驗局$/m)
  assert.match(out, /^Category: 公共資訊 \/ 檔案資料$/m)
  assert.match(out, /^Type: 系統介面$/m)
  assert.match(out, /^License: 政府資料開放授權條款-第1版$/m)
  assert.match(out, /^Cost: 免費$/m)
  assert.match(out, /^Dates: modified 2026-12-22, published 2026-12-22$/m)
  assert.match(out, /^Resources \(1\):$/m)
  assert.match(out, /^- \[1\] CSV \(1000 rows\): https:\/\/data\.gov\.tw\/datasets\/export\/csv — 每日凌晨1時更新$/m)
  assert.match(out, /^  Fields: 自檢許可字號, 廠商名稱, 聯絡電話$/m)
  assert.match(out, /^  OAS: https:\/\/example\.gov\.tw\/oas$/m)
  await assert.rejects(() => getDataset("abc"), /dataset_id must be a numeric data\.gov\.tw dataset id/)
})

test("API and HTTP errors are clear", async () => {
  stubFetch(() => json({ success: false, help: "Invalid parameter", result: null }))
  await assert.rejects(() => searchDatasets("air"), /data\.gov\.tw request was not successful: Invalid parameter/)
  stubFetch(() => new Response("bad gateway", { status: 502 }))
  await assert.rejects(() => getDataset("1"), /data\.gov\.tw responded HTTP 502/)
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

test("server boots and registers its 2 tools with schemas", async () => {
  const tools = await listTools()
  assert.equal(tools.length, 2)
  const names = new Set(tools.map((t) => t.name))
  for (const required of ["search_datasets", "get_dataset"]) {
    assert.ok(names.has(required), `missing tool ${required}`)
  }
  for (const t of tools) {
    assert.match(t.name, /^[a-z0-9_]+$/)
    assert.ok(t.description.length > 20, `${t.name} description too short`)
    assert.ok(t.inputSchema && typeof t.inputSchema === "object")
  }
})

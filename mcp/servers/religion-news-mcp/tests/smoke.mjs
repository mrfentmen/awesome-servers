/**
 * Live smoke test against the real Religion News Service and Vatican News RSS feeds.
 */
import { getArticle, latestNews, newsByCategory, newsTopics, searchNews, vaticanNews } from "../dist/api.js"

const checks = []

const latest = await latestNews({ limit: 3 })
checks.push(["latest_news", /^Religion News Service — latest 3/.test(latest) && /https:\/\/religionnews\.com/.test(latest), latest.split("\n")[0]])

const search = await searchNews({ query: "pope", limit: 2 })
checks.push(["search_news", /^RNS search "pope"/.test(search) && /religionnews\.com/.test(search), search.split("\n")[0]])

const cat = await newsByCategory({ category: "politics", limit: 2 })
checks.push(["news_by_category", /RNS articles tagged "politics"|No article in the latest/.test(cat), cat.split("\n")[0]])

const topics = await newsTopics()
checks.push(["news_topics", /^RNS topics across the latest \d+ articles/.test(topics), topics.split("\n")[0]])

let articleOk = false
let articleDetail = ""
try {
  const article = await getArticle("Pope Leo cardinals")
  articleOk = /^# /.test(article) && article.length > 400 && /\(RNS\)/.test(article)
  articleDetail = article.split("\n").slice(0, 3).join(" | ")
} catch (e) {
  articleDetail = String(e)
}
checks.push(["get_article", articleOk, articleDetail])

const vat = await vaticanNews({ limit: 2 })
checks.push(["vatican_news", /^Vatican News \(English\) — latest 2/.test(vat) && /vaticannews\.va/.test(vat), vat.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)

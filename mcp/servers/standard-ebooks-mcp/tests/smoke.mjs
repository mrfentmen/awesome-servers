/**
 * Live smoke test against standardebooks.org.
 */
import { getEbook, latestReleases, searchEbooks } from "../dist/api.js"

const checks = []

const latest = await latestReleases(3)
checks.push(["latest_releases", /^Standard Ebooks — new releases/.test(latest) && /https:\/\/standardebooks\.org\/ebooks\//.test(latest), latest.split("\n")[0]])

const search = await searchEbooks("verne", 3)
checks.push(["search_ebooks", /^Standard Ebooks — search "verne"/.test(search) && /https:\/\/standardebooks\.org\/ebooks\//.test(search), search.split("\n")[0]])

const book = await getEbook("/ebooks/jules-verne/robur-the-conqueror/sampson-low-marston-searle-rivington")
checks.push(["get_ebook", /^Standard Ebooks — Robur the Conqueror/.test(book) && /- EPUB: https:\/\//.test(book), book.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)

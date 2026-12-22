/**
 * Live smoke test against New York State Open Data and the UK National Lottery.
 */
import { checkTicket, drawHistory, latestDraw, listGames, resetCache } from "../dist/api.js"

resetCache()
const checks = []

const games = listGames()
checks.push(["list_games", /^powerball — Powerball/m.test(games) && /^euromillions — EuroMillions/m.test(games), games.split("\n")[0]])

const pb = await latestDraw({ game: "powerball" })
checks.push(["latest_draw powerball", /^Powerball — latest draw/.test(pb) && /Numbers: \d{2} \d{2} \d{2} \d{2} \d{2} \| Powerball: \d{2}/.test(pb), pb.split("\n")[0]])

const mm = await latestDraw({ game: "mega-millions" })
checks.push(["latest_draw mega-millions", /^Mega Millions — latest draw/.test(mm) && /Mega Ball: \d{2}/.test(mm), mm.split("\n")[0]])

const em = await latestDraw({ game: "euromillions" })
checks.push(["latest_draw euromillions", /^EuroMillions — latest draw/.test(em) && /Lucky stars: \d{2} \d{2}/.test(em), em.split("\n")[0]])

const uk = await drawHistory({ game: "uk-lotto", limit: 3 })
checks.push(["draw_history uk-lotto", /^UK Lotto — 3 draws/.test(uk) && /Bonus ball: \d{2}/.test(uk), uk.split("\n")[0]])

const ticket = await checkTicket({ game: "powerball", numbers: [1, 2, 3, 4, 5, 6] })
checks.push(["check_ticket powerball", /^Main numbers matched: \d of 5/m.test(ticket) && /^Powerball matched: \d of 1/m.test(ticket), ticket.split("\n")[0]])

let failed = 0
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`)
  if (!ok) failed += 1
}
process.exit(failed === 0 ? 0 : 1)

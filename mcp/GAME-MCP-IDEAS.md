# The game MCP idea list

A giant backlog of MCP servers for video games that **do not exist yet**.
Built so far in this repo: `pcgamingwiki-mcp`, `steamcharts-mcp`, `steam-deals-mcp`, `epic-games-mcp`, `steam-news-mcp`, `steam-appdetails-mcp` (6 of the 6 game servers shipped before this list).

Legend:
- `checked` = the public API answered today (2026-12-05) with no key.
- `key` = needs a free API key or token.
- `?` = source needs checking before anyone builds it.

Names marked free on npm at the time of writing: most of section 1-2 and sections 3-8 were not all checked; only a batch of 18 names were checked.

---

## 1. Steam store, market & stats (40)

1. **steam-market-mcp** — price and sales volume for a Steam market item — `steamcommunity.com/market/priceoverview` — checked, free
2. **steam-players-mcp** — live player count for any app — `ISteamUserStats/GetNumberOfCurrentPlayers` — checked, free
3. **steam-achievements-mcp** — global achievement percentages — `ISteamUserStats/GetGlobalAchievementPercentagesForApp` — checked, free
4. **steamspy-mcp** — owners, tags and genre stats — `steamspy.com/api.php` — checked, free
5. **steam-reviews-mcp** — review score and recent reviews — `store.steampowered.com/appreviews` — ?
6. **steam-tags-mcp** — store tags and tag search — Steam store — ?
7. **steam-workshop-mcp** — workshop items and collections — `ISteamRemoteStorage` — ?
8. **steam-inventory-mcp** — public inventory items as JSON — `steamcommunity.com/inventory` — ?
9. **steam-screenshots-mcp** — screenshots per app — `appdetails` — free
10. **steam-trailers-mcp** — trailers and movie URLs per app — `appdetails` — free
11. **steam-dlc-mcp** — DLC list and prices per app — `appdetails` — free
12. **steam-bundles-mcp** — bundles containing a game — `appdetails` — free
13. **steam-metacritic-mcp** — metacritic score and recommendations — `appdetails` — free
14. **steam-languages-mcp** — supported languages per app — `appdetails` — free
15. **steam-franchise-mcp** — franchise/series pages — Steam store — ?
16. **steam-demos-mcp** — demos and playtests — Steam store — ?
17. **steam-deck-compat-mcp** — Steam Deck verified status list — Deck compat pages — ?
18. **steam-curators-mcp** — curator lists and reviews — Steam store — ?
19. **steam-festivals-mcp** — next fests and demo events — Steam store — ?
20. **steam-top-sellers-mcp** — top sellers per region — `featuredcategories` — free
21. **steam-new-releases-mcp** — new releases per region — `featuredcategories` — free
22. **steam-coming-soon-mcp** — upcoming releases — `featuredcategories` — free
23. **steam-store-genres-mcp** — browse by genre — Steam store — ?
24. **steam-history-prices-mcp** — historical sale prices — SteamDB pages — ?
25. **steamdb-mcp** — app snapshot pages as data — SteamDB — ?
26. **steam-achievement-schema-mcp** — per-game achievement schema — `ISteamUserStats/GetSchemaForGame` — key
27. **steam-partner-events-mcp** — partner events and sales calendar — Steam — ?
28. **steam-app-news-rss-mcp** — all app news via public RSS — `store.steampowered.com/feeds` — free
29. **steam-store-search-mcp** — storewide search endpoint on its own — `storesearch` — free
30. **steam-release-calendar-mcp** — calendar of releases by month — Steam — ?
31. **steam-age-gates-mcp** — required age and content notes — `appdetails` — free
32. **steam-platform-support-mcp** — Windows/mac/Linux support matrix — `appdetails` — free
33. **steam-user-reviews-combined-mcp** — review counts and score mix — `appreviews` — ?
34. **steam-friend-activity-mcp** — public friend activity — steamcommunity — key
35. **steam-profile-mcp** — public profile summary — `steamcommunity.com/id/.../?xml=1` — free
36. **steam-id-resolver-mcp** — vanity URL to 64-bit ID — steamcommunity — free
37. **steam-badges-mcp** — badge and level pages — steamcommunity — ?
38. **steam-groups-mcp** — groups and member lists — steamcommunity — ?
39. **steam-gifts-mcp** — public gift history — steamcommunity — ?
40. **steam-trade-offers-mcp** — trade offer and inventory links — steamcommunity — ?

## 2. Steam prices outside Steam, bundles & giveaways (20)

41. **cheapshark-deals-mcp** — deals across 30+ stores — `cheapshark.com/api/1.0` — checked, free
42. **isthereanydeal-mcp** — price history across stores — isthereanydeal — key
43. **humble-bundle-mcp** — current Humble bundles and choice — Store page — ?
44. **fanatical-deals-mcp** — star deals and bundles — Fanatical — ?
45. **greenmangaming-deals-mcp** — daily deals — Green Man Gaming — ?
46. **gog-deals-mcp** — GOG sale prices and wishlists — GOG — ?
47. **epic-store-deals-mcp** — Epic sale and coupons — Epic store — ?
48. **ea-app-deals-mcp** — EA app sales — EA — ?
49. **microsoft-store-deals-mcp** — Xbox/Microsoft store prices — Microsoft — ?
50. **playstation-store-deals-mcp** — PS Store sale prices — PS Store — ?
51. **nintendo-eshop-mcp** — eShop prices per region — Nintendo — ?
52. **xbox-store-deals-mcp** — Xbox store sales — Xbox — ?
53. **deku-deals-mcp** — Switch sale history — Deku Deals — ?
54. **g2a-mcp** — marketplace prices — G2A — key
55. **kinguin-mcp** — marketplace prices — Kinguin — key
56. **eneba-mcp** — marketplace prices — Eneba — key
57. **allkeyshop-mcp** — key price comparison — AllKeyShop — ?
58. **gamerpower-mcp** — free key giveaways — `gamerpower.com/api` — checked, free
59. **giveaway-aggregator-mcp** — giveaways across sites — many — ?
60. **steam-gift-cards-mcp** — gift card region prices — many — ?

## 3. Esports (30)

61. **liquipedia-mcp** — tournaments, teams and results for many games — `liquipedia.net/api.php` — ?
62. **hltv-mcp** — CS2 matches, results and rankings — HLTV — ?
63. **pandascore-mcp** — esports schedule and odds-free stats — PandaScore — key
64. **vlr-mcp** — Valorant esports results — vlr.gg — ?
65. **lolesports-mcp** — LoL esports schedule — `esports-api.lolesports.com` — ?
66. **aligulac-mcp** — StarCraft II ratings and match history — `aligulac.com` — free
67. **startgg-mcp** — fighting game tournaments and brackets — start.gg — key
68. **smashgg-mcp** — Smash tournaments — start.gg — key
69. **speedrun-races-mcp** — live speedrun races — speedrun.com — free
70. **esports-schedule-mcp** — combined tournament calendar — many — ?
71. **esports-rosters-mcp** — roster changes across games — Liquipedia — ?
72. **esports-rankings-mcp** — world rankings across games — Liquipedia — ?
73. **esports-prize-pools-mcp** — prize pool tracker — Liquipedia — ?
74. **esports-transfers-mcp** — player transfers — Liquipedia — ?
75. **esports-majors-mcp** — majors and championship dates — Liquipedia — ?
76. **esports-vods-mcp** — VOD links per match — Liquipedia/YouTube — key
77. **esports-odds-mcp** — bookmaker odds — The Odds API — key
78. **dota-pro-matches-mcp** — pro matches and live games — OpenDota — free
79. **dota-pro-teams-mcp** — pro teams and players — OpenDota — free
80. **dota-leagues-mcp** — leagues and standings — OpenDota — free
81. **cs2-rankings-mcp** — CS2 world ranking — HLTV — ?
82. **cs2-matches-mcp** — matches and results — HLTV — ?
83. **cs2-major-hub-mcp** — major hub data — HLTV — ?
84. **cs2-player-stats-mcp** — player stats per event — HLTV — ?
85. **lol-ranked-mcp** — ranked ladder — Riot — key
86. **valorant-ranked-mcp** — ranked leaderboard — `valorant-api.com` — checked, free
87. **chess-live-mcp** — lichess games and ratings — Lichess — free
88. **ootp-baseball-mcp** — baseball sim data — OOTP — ?
89. **fpl-mcp** — fantasy football data — FPL — free
90. **sports-esports-scores-mcp** — live scores for esports — many — ?

## 4. Dota 2 (15)

91. **dota-heroes-mcp** — hero list, stats and abilities — OpenDota — free
92. **dota-items-mcp** — items and costs — OpenDota — free
93. **dota-matches-mcp** — one match, full detail — OpenDota — free
94. **dota-players-mcp** — player stats and heroes — OpenDota — free
95. **dota-constants-mcp** — dotaconstants JSON bundle — GitHub — free
96. **dota-meta-mcp** — hero meta by bracket — OpenDota — free
97. **dota-matchups-mcp** — hero counters and synergy — OpenDota — free
98. **dota-benchmarks-mcp** — pro benchmarks per hero — OpenDota — free
99. **dota-records-mcp** — pro match records — OpenDota — free
100. **dota-scenarios-mcp** — item timings per hero — OpenDota — free
101. **dota-parsed-matches-mcp** — parsed replay data — OpenDota — free
102. **dota-wiki-mcp** — hero lore and mechanics — Fandom API — free
103. **dota-patch-mcp** — patch notes — Dota blog RSS — free
104. **dota-ti-mcp** — The International data — Liquipedia — ?
105. **dota-leaderboards-mcp** — leaderboard and ranks — OpenDota — free

## 5. Counter-Strike 2 (15)

106. **cs2-items-mcp** — skins, cases and stickers — ByMykel CSGO-API — free
107. **cs2-prices-mcp** — skin price feeds — ByMykel prices — free
108. **cs2-collections-mcp** — collections and crates — ByMykel — free
109. **cs2-maps-mcp** — maps and callouts — ByMykel — free
110. **cs2-agents-mcp** — agents and patches — ByMykel — free
111. **cs2-music-kits-mcp** — music kits — ByMykel — free
112. **cs2-stickers-mcp** — stickers — ByMykel — free
113. **cs2-graffiti-mcp** — graffiti and patches — ByMykel — free
114. **cs2-keys-mcp** — keys and souvenir crates — ByMykel — free
115. **cs2-loadouts-mcp** — weapon loadout presets — ByMykel — free
116. **cs2-patch-notes-mcp** — patch notes — Counter-Strike blog RSS — free
117. **cs2-tournaments-mcp** — tournaments — HLTV — ?
118. **cs2-teams-mcp** — teams — HLTV — ?
119. **cs2-demos-mcp** — demo and watch links — HLTV — ?
120. **cs2-servers-mcp** — public server browser — Steam servers API — key

## 6. League of Legends, Riot & Valorant (15)

121. **lol-champions-mcp** — champion data — Data Dragon — free
122. **lol-items-mcp** — item data — Data Dragon — free
123. **lol-runes-mcp** — runes — Data Dragon — free
124. **lol-spells-mcp** — summoner spells — Data Dragon — free
125. **lol-skins-mcp** — skins — CommunityDragon — free
126. **lol-abilities-mcp** — ability details — CommunityDragon — free
127. **lol-patch-notes-mcp** — patch notes — Riot — free
128. **lol-live-games-mcp** — featured spectator games — Riot — free
129. **tft-mcp** — Teamfight Tactics data — Data Dragon — free
130. **lor-cards-mcp** — Legends of Runeterra cards — `dd.b.pvp.net` — free
131. **wild-rift-mcp** — Wild Rift data — CommunityDragon — ?
132. **valorant-api-mcp** — agents, maps, weapons, ranks — `valorant-api.com` — checked, free
133. **valorant-skins-mcp** — skins and bundles — `valorant-api.com` — checked, free
134. **valorant-maps-mcp** — maps and callouts — `valorant-api.com` — checked, free
135. **riot-keys-mcp** — account and region EUW/NA status — Riot status — free

## 7. Live-service and MMO games (35)

136. **warframe-status-mcp** — world state, alerts, fissures — `api.warframestat.us` — free
137. **warframe-market-mcp** — item prices — `warframe.market` — ?
138. **poe-ninja-mcp** — currency and item prices — `poe.ninja/api` — ?
139. **poe-leagues-mcp** — leagues and ladders — Path of Exile — ?
140. **poe-trade-mcp** — trade search — Path of Exile — ?
141. **poe2-mcp** — Path of Exile 2 data — Path of Exile — ?
142. **osrs-prices-mcp** — GE prices — `prices.runescape.wiki` — ?
143. **osrs-hiscores-mcp** — player hiscores — OSRS hiscores — ?
144. **osrs-wiki-mcp** — items and quests — OSRS wiki API — free
145. **rs3-prices-mcp** — RS3 GE prices — Weird Gloop — ?
146. **rs3-wiki-mcp** — RS3 wiki data — `runescape.wiki/api.php` — free
147. **gw2-api-mcp** — items, prices, bosses — `api.guildwars2.com` — endpoint answered, ids need checking
148. **eve-esi-mcp** — characters, market and corps — `esi.evetech.net` — free
149. **eve-market-mcp** — regional market orders — ESI — free
150. **albion-api-mcp** — market prices — Albion API — ?
151. **ffxiv-xivapi-mcp** — items and recipes — XIVAPI v2 — ?
152. **ffxiv-wiki-mcp** — FFXIV wiki — Fandom — free
153. **wow-api-mcp** — WoW data — Blizzard — key
154. **wow-token-mcp** — token prices — Blizzard — key
155. **wow-pvp-mcp** — PvP leaderboards — Blizzard — key
156. **destiny2-manifest-mcp** — manifest and vendors — Bungie — key
157. **destiny2-stats-mcp** — activity stats — Bungie — key
158. **diablo4-mcp** — Diablo IV news and seasons — Blizzard — ?
159. **fallout76-mcp** — atomic shop and patch notes — Bethesda — ?
160. **eso-api-mcp** — ESO data — ESO API — key
161. **swtor-mcp** — server status and news — SWTOR — ?
162. **new-world-mcp** — server status — Amazon — ?
163. **lost-ark-mcp** — market and calendar — Lost Ark — ?
164. **black-desert-mcp** — marketplace — BDO — ?
165. **tarkov-api-mcp** — items, quests, maps — `api.tarkov.dev` — endpoint flaky today
166. **hunt-showdown-mcp** — maps and news — Crytek — ?
167. **apex-legends-mcp** — map rotation and status — MozambiqueHe.re — key
168. **fortnite-api-mcp** — cosmetics and shop — fortnite-api.com — key
169. **the-finals-mcp** — news and patch notes — Embark — ?
170. **helldivers2-mcp** — major orders and war status — community API — ?

## 8. Minecraft and sandbox (20)

171. **minecraft-server-mcp** — live server status — `api.mcsrvstat.us` — checked, free
172. **minecraft-profile-mcp** — UUID and skin — `api.mojang.com` — free
173. **minecraft-versions-mcp** — version manifest — Mojang — free
174. **minecraft-skin-mcp** — skin renders and history — mc-heads — ?
175. **modrinth-mods-mcp** — mod search — `api.modrinth.com` — checked, free
176. **modrinth-project-mcp** — project and version files — Modrinth — free
177. **thunderstore-mods-mcp** — mods for Lethal Company, RoR2, Valheim — Thunderstore — ?
178. **curseforge-mods-mcp** — mod search — CurseForge — key
179. **factorio-mods-mcp** — mod portal — `mods.factorio.com/api` — ?
180. **minecraft-recipe-mcp** — crafting recipes — Minecraft wiki — free
181. **minecraft-block-mcp** — block data — Minecraft wiki — free
182. **minecraft-biome-mcp** — biome and seed data — Minecraft wiki — free
183. **minecraft-news-mcp** — patch notes and snapshots — Mojang — free
184. **hypixel-mcp** — Hypixel player and guild stats — `api.hypixel.net` — key
185. **fivem-servers-mcp** — FiveM server list — `servers-frontend.fivem.net` — free
186. **redm-servers-mcp** — RedM server list — same — free
187. **mta-servers-mcp** — Multi Theft Auto servers — MTA — ?
188. **samp-servers-mcp** — SA-MP servers — SA-MP — ?
189. **minecraft-mods-cn-mcp** — Chinese mod hub — Mcbbs — ?
190. **terraria-wiki-mcp** — items and bosses — Fandom — free

## 9. Game databases, ratings & reviews (30)

191. **igdb-mcp** — games, covers and release dates — IGDB — key
192. **rawg-mcp** — games, ratings and stores — RAWG — key
193. **mobygames-mcp** — releases and platforms — MobyGames — key
194. **giantbomb-mcp** — games and characters — Giant Bomb — key
195. **thegamesdb-mcp** — titles and artwork — TheGamesDB — key
196. **hltb-mcp** — how long to beat — HowLongToBeat — ?
197. **opencritic-mcp** — review scores — OpenCritic — key
198. **metacritic-mcp** — scores and reviews — Metacritic — ?
199. **vgchartz-mcp** — sales numbers — VGChartz — ?
200. **wikidata-games-mcp** — metadata from Wikidata — Wikidata — free
201. **steam-review-scores-mcp** — review score history — Steam — ?
202. **game-awards-mcp** — award winners — Wikipedia/Wikidata — free
203. **game-sales-mcp** — sales tracking — many — ?
204. **games-radar-mcp** — reviews and news — RSS — free
205. **ign-games-mcp** — reviews — IGN — ?
206. **eurogamer-mcp** — reviews and news — RSS — free
207. **pcgamer-mcp** — reviews and news — RSS — free
208. **rockpapershotgun-mcp** — news — RSS — free
209. **vg247-mcp** — news — RSS — free
210. **gematsu-mcp** — news — RSS — free
211. **nintendolife-mcp** — news — RSS — free
212. **pushsquare-mcp** — PlayStation news — RSS — free
213. **purexbox-mcp** — Xbox news — RSS — free
214. **gameinformer-mcp** — archive — Wayback — free
215. **gamefaqs-mcp** — guides and answers — GameFAQs — ?
216. **strategywiki-mcp** — walkthroughs — StrategyWiki API — free
217. **fandom-mcp** — any game wiki page — Fandom API — free
218. **gamepedia-mcp** — wiki mirror — Fandom — free
219. **launchbox-mcp** — metadata for emulators — LaunchBox — ?
220. **screenscraper-mcp** — retro metadata and art — ScreenScraper — key

## 10. Platform stores & console games (20)

221. **playstation-trophies-mcp** — trophy lists — PSN — ?
222. **xbox-achievements-mcp** — achievement lists — Xbox — key
223. **nintendo-switch-games-mcp** — game database — Nintendo — ?
224. **roblox-games-mcp** — game stats and thumbnails — `games.roblox.com` — ?
225. **roblox-servers-mcp** — public servers — Roblox — ?
226. **roblox-users-mcp** — user stats — Roblox — ?
227. **roblox-groups-mcp** — groups — Roblox — ?
228. **roblox-catalog-mcp** — avatar items — Roblox — ?
229. **roblox-badges-mcp** — badges — Roblox — ?
230. **roblox-universe-mcp** — universe data — Roblox — key
231. **epic-store-games-mcp** — game catalog — Epic — ?
232. **gog-games-mcp** — catalog — GOG — ?
233. **itch-games-mcp** — games search — itch.io — key
234. **gamejolt-games-mcp** — games — GameJolt — key
235. **newgrounds-games-mcp** — games — Newgrounds — key
236. **kongregate-games-mcp** — games — Kongregate — ?
237. **ludum-dare-mcp** — jam entries — `ldjam.com` — ?
238. **game-jams-mcp** — jams across platforms — itch/Ludum — ?
239. **github-game-jams-mcp** — jam repos — GitHub — key
240. **tigsource-mcp** — indie dev news — RSS — free

## 11. Rhythm games (12)

241. **beatsaver-mcp** — Beat Saber maps — `api.beatsaver.com` — free
242. **scoresaber-mcp** — ranked scores — ScoreSaber — free
243. **beatleader-mcp** — leaderboards — BeatLeader — free
244. **osu-beatmaps-mcp** — beatmaps — osu! API v2 — key
245. **osu-scores-mcp** — scores and ranks — osu! — key
246. **quaver-maps-mcp** — maps — Quaver — ?
247. **etterna-mcp** — packs and scores — Etterna — ?
248. **stepmania-mcp** — packs — StepMania — ?
249. **clone-hero-mcp** — songs — Chorus — ?
250. **rhythia-mcp** — scores — Rhythia — ?
251. **arcaea-mcp** — song list — Arcaea — ?
252. **maimai-mcp** — song list — maimai — ?

## 12. Racing and sports games (15)

253. **f1-data-mcp** — race and lap data — Jolpica F1 API — ?
254. **f1-live-mcp** — live timing — Formula 1 — ?
255. **iracing-mcp** — series and results — iRacing — key
256. **wrc-mcp** — rally results — WRC — ?
257. **nba-2k-mcp** — NBA player data — balldontlie — ?
258. **ea-fc-mcp** — football data — football-data.org — key
259. **football-manager-mcp** — FM database — FM — ?
260. **madden-mcp** — NFL data — ESPN — free
261. **mlb-the-show-mcp** — MLB stats — MLB — free
262. **nhl-mcp** — NHL stats — NHL — free
263. **rocket-league-stats-mcp** — match stats — ballchasing — key
264. **trackmania-maps-mcp** — maps and records — TrackMania — key
265. **nascar-mcp** — race results — NASCAR — ?
266. **gt7-cars-mcp** — Gran Turismo car list — community — ?
267. **forza-cars-mcp** — Forza car list — community — ?

## 13. Streaming and creators (10)

268. **twitch-api-mcp** — streams and games — Twitch — key
269. **kick-api-mcp** — streams — Kick — ?
270. **youtube-gaming-mcp** — gaming videos — YouTube — key
271. **steam-broadcasts-mcp** — live Steam broadcasts — Steam — ?
272. **vods-mcp** — VOD search across sites — many — ?
273. **esports-highlights-mcp** — highlight clips — many — ?
274. **speedrun-videos-mcp** — runs with video links — speedrun.com — free
275. **game-trailer-db-mcp** — trailers per game — many — ?
276. **streamer-stats-mcp** — viewership stats — Twitch — key
277. **clip-finder-mcp** — clips per game — Twitch — key

## 14. Misc game services (24)

278. **steam-server-browser-mcp** — public servers — `ISteamApps/GetServersAtAddress` — key
279. **source-query-mcp** — source engine server info — server query protocol — free
280. **battlemetrics-mcp** — server status across games — BattleMetrics — key
281. **game-status-mcp** — is the game down? — many status pages — free
282. **steam-status-mcp** — Steam online status — `steamstat.us` — free
283. **psn-status-mcp** — PSN status — Sony — free
284. **xbox-status-mcp** — Xbox Live status — Microsoft — free
285. **nintendo-status-mcp** — eShop status — Nintendo — free
286. **epic-status-mcp** — Epic online services — Epic — free
287. **riot-status-mcp** — Riot server status — Riot — free
288. **game-codes-mcp** — active promo codes — many — free
289. **hoyolab-mcp** — Genshin, HSR, ZZZ codes and events — HoYoLAB — ?
290. **gacha-mcp** — banners and currency — many — ?
291. **game-events-mcp** — live service events calendar — many — ?
292. **season-pass-mcp** — season pass contents — many — ?
293. **game-pass-mcp** — Game Pass catalog — Microsoft — key
294. **ps-plus-mcp** — PS Plus catalog — Sony — ?
295. **ea-play-mcp** — EA Play catalog — EA — ?
296. **ubisoft-plus-mcp** — Ubisoft+ catalog — Ubisoft — ?
297. **xbox-game-pass-leaving-mcp** — leaving soon list — Microsoft — ?
298. **steam-keys-mcp** — key redemption and region info — Steam — key
299. **game-news-aggregator-mcp** — one feed for all outlets — many RSS — free
300. **game-release-radar-mcp** — what is launching this week — many stores — free

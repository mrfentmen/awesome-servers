# Missing MCP servers — research log (public; 68 monetizable servers live in the published snapshot since 2026-09-24)

Living list of MCP servers that do **not** exist yet (verified against the MCP
registry, npm, GitHub and the web), plus what was checked and skipped and why.

Updated: 2026-12-24. Repo count at time of writing: 1088 published packages, 319 with source.

Keyless research 2026-12-23: [IDEAS-2026-12-23.md](./IDEAS-2026-12-23.md) — 610 reachable unmatched candidates.

Built 2026-12-23 from that research, a 128-server keyless wave (local `mcp/servers/`, not yet published; no gate, no key):
`brasilapi-mcp` (8 tools), `camara-mcp` (8), `canada-holidays-mcp` (5), `uk-parliament-bills-mcp` (7), plus 124 Socrata open-data portal servers `socrata-<portal>-mcp` (5 tools each: `search_datasets`, `get_dataset`, `dataset_columns`, `dataset_info`, `query_rows`). All 128 build, pass unit tests and passed live smoke calls on 2026-12-23.

Plus built 2026-12-23, a 65-server keyless CKAN open-data wave (local `mcp/servers/`, not yet published; no gate, no key):
`ckan-<portal>-mcp` servers (65 live CKAN portals, e.g. `ckan-open-canada-ca-mcp`, `ckan-qld-gov-au-mcp`, `ckan-alberta-ca-mcp`, `ckan-comune-milano-it-mcp`, `ckan-gov-gr-mcp`), 5 tools each: `search_datasets`, `get_dataset`, `dataset_resources`, plus `query_rows` on 47 portals with a Datastore and one or two directory tools (`list_organizations`, `list_groups`, `list_tags`). All 65 build, pass unit tests and passed live smoke calls on 2026-12-23.

Plus built 2026-12-23, a 13-server keyless public-API wave (local `mcp/servers/`, not yet published; no gate, no key):
`boe-mcp` (7 tools), `bclaws-mcp` (5), `auregistre-mcp` (6), `senegal-221-mcp` (7), `calendrier-tempo-mcp` (5), `cyclecalcs-mcp` (6), `codecogs-mcp` (5), `opensensemap-mcp` (5), `fmi-open-data-mcp` (6), `squiggle-mcp` (5), `thenetworkery-mcp` (7), `vantaspec-mcp` (6), `healthyfastfood-mcp` (5). 75 tools total; all 13 build, pass unit tests (98 tests) and passed live smoke calls on 2026-12-23.

Plus built 2026-12-24, a 9-server keyless offline wave (local `mcp/servers/`; no gate, no key):
`modbus-mcp` (20 tools), `mqtt-mcp` (20), `nmea-mcp` (20), `bacnet-mcp` (20), `cbor-mcp` (20), `protobuf-wire-mcp` (20), `epub-mcp` (20), `exif-mcp` (20), `elf-pe-mcp` (20). Offline format and protocol toolkits: no network calls, local files or hex/JSON input only. 180 tools total; all 9 build, pass unit tests (74 tests) and passed local smoke calls on 2026-12-24.

Plus built 2026-10-27, a 50-server keyless wave (all on npm and in `published/`, no gate, no key):
`hgnc-mcp`, `cbioportal-mcp`, `gdc-mcp`, `ncbi-datasets-mcp`, `metabolights-mcp`, `emdb-mcp`, `jsonschema-mcp`, `ucsc-genome-mcp`, `pathway-commons-mcp`, `astronomy-mcp`, `ghcn-mcp`, `soilgrids-mcp`, `hashid-mcp`, `spaceweather-mcp`, `smk-mcp`, `tfl-mcp`, `f1-mcp`, `nasdaq-mcp`, `jsonc-mcp`, `osrs-ge-mcp`, `tcgdex-mcp`, `potterdb-mcp`, `dogceo-mcp`, `catfact-mcp`, `brewery-mcp`, `patch-mcp`, `ical-mcp`, `vcard-mcp`, `x509-mcp`, `iban-mcp`, `totp-mcp`, `unit-convert-mcp`, `timezone-mcp`, `jsondiff-mcp`, `sql-format-mcp`, `password-mcp`, `btc-address-mcp`, `ini-mcp`, `xml-mcp`, `hexdump-mcp`, `endian-mcp`, `base58-mcp`, `float-mcp`, `combinatorics-mcp`, `primes-mcp`, `dns-mcp`, `npm-registry-mcp`, `http-check-mcp`, `crc-mcp`, `qr-mcp`.
Plus built 2026-10-28, a 19-server keyless wave across gaps the registry had no
wrappers for: `ripestat-mcp` (routing), `peeringdb-mcp` (interconnect),
`aviationweather-mcp` (aviation), `celestrak-mcp` (satellites),
`launchlibrary-mcp` (launches), `deezer-mcp` (music), `openlibrary-mcp` (books),
`artic-mcp` (museum), `propublica-nonprofits-mcp` (nonprofit finance),
`fema-disasters-mcp` (emergency management), `gleif-mcp` (legal entities),
`cheapshark-mcp` (game prices), `water-quality-portal-mcp` (water quality),
`nasa-sbdb-mcp` (asteroids), `bart-mcp` (transit), `grid-carbon-mcp` (power grid),
`tvmaze-mcp` (TV), `itunes-mcp` (media catalogue), `usaspending-mcp` (procurement).

Plus built 2026-10-28, a 28-server keyless infrastructure wave (17 new, 11
existing servers expanded past five tools), all on npm and mirrored into
`published/`:
new — `amtrak-mcp` (rail stations), `drinking-water-mcp` (EPA SDWIS),
`hts-tariff-mcp` (US tariff lines), `ofac-sanctions-mcp` (sanctions screening),
`usace-water-mcp` (reservoir levels), `drug-shortages-mcp` (FDA shortages),
`fda-510k-mcp` (device clearances), `clinical-codes-mcp` (LOINC + ICD-10-CM),
`census-geocode-mcp` (address and geography lookup), `submarine-cables-mcp`
(telecom cable routes), `energy-charts-mcp` (EU generation mix and prices),
`opensky-mcp` (live aircraft and tracks), `gbfs-mcp` (bike-share feeds),
`library-of-congress-mcp`, `rail-infrastructure-mcp` (crossings and railroad
bridges), `port-throughput-mcp` (BTS cargo volumes), `bridges-mcp` (NY and NYC
bridge conditions);
expanded — `cftc-mcp`, `fdic-mcp`, `npi-registry-mcp`, `snotel-mcp`,
`drought-mcp`, `usgs-water-mcp`, `tides-mcp`, `tfl-mcp`, `nyc311-mcp`,
`ourairports-mcp`, `epa-echo-mcp`.

Checked and rejected for this wave: National Inventory of Dams API (a single
state CSV is 69 MB), FCC broadband map (403), CalFire incident feed (403),
OpenSky flight history for anonymous callers (403 — live state and tracks work),
USDM current-statistics endpoint (404 — state and county statistics work).


## Verified missing — build next

(none pending — all 10 below built 2026-09-22: `weatherbit-mcp`, `marketstack-mcp`,
`kucoin-mcp`, `bitwarden-mcp`, `suunto-mcp`, `netatmo-mcp`, `switchbot-mcp`,
`doppler-mcp`, `infisical-mcp`, `youtrack-mcp`. Scoped on npm: bitwarden, suunto,
youtrack — plain names were taken. Plus built 2026-09-23: `ns-mcp` (NS Dutch
Railways, Ocp-Apim key), `knmi-mcp` (KNMI open data, raw-key auth), `eccc-mcp`
(Canada GeoMet, keyless), `bom-mcp` (Australia BOM, keyless + geohash encoder),
`seoul-mcp` (Seoul air quality), `tdx-mcp` (Taiwan transport, OAuth). Plus built
2026-09-23: `mgm-mcp` (Turkey keyless + Origin header), `bmkg-mcp` (Indonesia
keyless), `kma-mcp` (Korea data.go.kr key), `bkk-mcp` (Budapest Futar key),
`chmi-mcp` (Czech open-data browser, keyless). Plus built overnight: `statuscake-mcp`,
`pingdom-mcp`, `ohdear-mcp`, `dpla-mcp`, `odysee-mcp` (Lighthouse), `delinea-mcp`,
`cyberark-mcp`, `openpanel-mcp`, `swetrix-mcp`, `split-mcp`, `goatcounter-mcp`,
`deviantart-mcp`, `nanoleaf-mcp`.) Plus built overnight: `ackee-mcp`, `shynet-mcp`,
`rybbit-mcp`, `beaconchain-mcp`, `coinmetrics-mcp`, `hikingproject-mcp`,
`energinet-mcp`, `wpengine-mcp`, `appveyor-mcp`, `isbndb-mcp`, `literal-mcp`,
`synoptic-mcp`, `doab-mcp`, `fingrid-mcp`, `stormglass-mcp`, `quip-mcp`,
`simplecast-mcp`, `blubrry-mcp`, `spreaker-mcp`, `shootproof-mcp`, `turbosquid-mcp`, `cgtrader-mcp`, `playcanvas-mcp`, `seafile-mcp`, `docspell-mcp`, `teedy-mcp`, `filerun-mcp`, `owncloud-mcp`, `pydio-mcp`, `prx-mcp`, `savvycal-mcp`, `commafeed-mcp`, `supernotes-mcp`, `guru-mcp`, `godot-mcp`, `kopia-mcp`, `hermes-mcp`, `chanel-mcp`,
`louisvuitton-mcp`, `gucci-mcp`, `prada-mcp`, `rolex-mcp`, `cartier-mcp`,
`dior-mcp`, `saintlaurent-mcp`, `balenciaga-mcp`, `fendi-mcp`,
`bottegaveneta-mcp`, `icebox-mcp`, `traxnyc-mcp`, `kith-mcp`, `stadiumgoods-mcp`,
`glossier-mcp`, `aimeleondore-mcp`.)

**Luxury brand servers (built 2026-09-24, Fashionphile + Rebag public Shopify JSON;
upgraded to 7 tools: search/list/get/price-overview/compare/find-deals/overview,
with condition/color/material parsing from Rebag data):**
hermes, chanel, louisvuitton, gucci, prada, rolex, cartier, dior,
saintlaurent, balenciaga, fendi, bottegaveneta (all `-mcp`). Brand-owned
sites excluded: edge bot-walls (LV Akamai 403, Hermès Cloudflare 403,
Gucci fingerprint-drop), no public APIs.

**Vendor-API sweep (built 2026-10-23, web research + vendor docs + npm check
before each build):** `ipdata-mcp` (ipdata.co IP intelligence: geolocation,
carrier, ASN, company, threat/VPN — free key, EU endpoint option),
`neverbounce-mcp` (NeverBounce/ZoomInfo email verification: single/check,
account credits, job status/results/delete — `secret_xxx` key from a Custom
Integration App), `docraptor-mcp` (DocRaptor HTML→PDF/XLSX, Basic auth with
the key as username, test mode default). Checked clean the same day: no
first-party MCP servers from ipdata (org ships client libraries only),
NeverBounce, or DocRaptor, and no npm MCP packages under those plain names.

Skipped in the same sweep — covered: USPS (our own `usps-mcp` already in published snapshot), Ticketmaster Discovery (@delorenj/mcp-server-ticketmaster +
@pipeworx/mcp-ticketmaster), 17TRACK (mcp-server-17track), Geocodio
(@pipeworx/mcp-geocodio), Ecwid (usefulapi hosted MCP), Clover + Braintree
(multiple community servers each).

**Wave 2 of the vendor-API sweep (2026-10-23, same day, npm + registry +
web checks before each build):** `collegefootballdata-mcp` (CollegeFootball
Data.com CFBD API — free Bearer key; 20 tools over conferences, venues,
teams, games, scoreboard, box scores, betting lines, weather, polls,
player game/season stats, advanced stats, player search, recruiting,
coaches, SP+, SRS, calendar) and `stadiamaps-mcp` (Stadia Maps — free-tier
key; 12 tools over Pelias geocoding/search/autocomplete/reverse/structured,
Valhalla directions/isochrones/route-matrix/elevation, timezone lookup).
Degraded-fork angle checked and skipped honestly: the near-candidates all
turn out covered — OpenLigaDB (@pipeworx + our own openligadb-soccer-mcp),
Visual Crossing (@pipeworx), SeatGeek (our own seatgeek-mcp in the published snapshot),
Fastly (@fastly/mcp official), Regulations.gov (pipeworx + @blen + cyanheads).
OpenUV is genuinely uncovered on npm but ships only two real endpoints —
logged as a thin target rather than padded to 10 tools.

**Gaming sweep (built 2026-10-23, npm + GitHub checks before each build):**
`vgchartz-mcp` — VGChartz game-sales data had zero MCPs on npm or GitHub
(checked 2026-10-23; the closest community work is scrapers, not MCP servers).
Built as a Python standalone at
[`mrfentmen/vgchartz-mcp`](https://github.com/mrfentmen/vgchartz-mcp):
15 tools over the gamedb search (keyword/platform/publisher/developer filters,
platform-name→code mapping), per-game sales splits (total/NA/Europe/Japan/others),
game details + summaries, sales comparison, plus the weekly, yearly and
pre-order charts with their indexes. 15 unit tests and every tool smoke-tested
live against vgchartz.com.

**Keyless open-data sweep (built 2026-10-23, live-probed each API before
building; npm + PyPI + GitHub checked per candidate):**
- `crtsh-mcp` — crt.sh certificate-transparency search, zero MCPs anywhere
  (8 tools: search/subdomains/issuers/cert-detail/expiring/expired/history/
  wildcards; cert detail pages are HTML-only, parsed with regex slicing).
  14 tests, all tools live. [`mrfentmen/crtsh-mcp`](https://github.com/mrfentmen/crtsh-mcp)
- `adsbdb-mcp` — adsbdb.com open aviation database, zero MCPs (5 tools:
  aircraft by registration, callsign→airline+origin+destination, airline
  lookup, mode-s→registration, one-shot flight overview). 14 tests, all live.
  [`mrfentmen/adsbdb-mcp`](https://github.com/mrfentmen/adsbdb-mcp)
- `pskreporter-mcp` — PSK Reporter ham-radio propagation reports, zero MCPs
  (5 tools: who heard a sender, what a receiver heard, propagation summary
  with Maidenhead-locator distance math, active monitors, best-frequency
  recommender). 21 tests; 4/5 tools live-verified, the receiver-direction
  tool shares the verified fetch path (API rate-limits ~5 queries/min, so
  the server spaces live queries 30s and caches 90s).
  [`mrfentmen/pskreporter-mcp`](https://github.com/mrfentmen/pskreporter-mcp)

- `erddap-mcp` — ERDDAP ocean-data *protocol* server, zero MCPs for the
  protocol itself (GitHub probed 2026-10-23: every "ocean" MCP wraps one
  single API; none speak ERDDAP, which hundreds of servers use). 5 tools:
  list_servers (5 curated keyless servers), keyword catalogue search,
  dataset metadata+coverage+variable list, tabledap queries (time range,
  lat/lon box, `!=NaN`-style constraints, dedup, row cap), griddap queries
  (latest-grid default, stride + 20k-cell guard). 29 tests; all tools
  live-verified against coastwatch + gliders servers (real SST grids and
  buoy temps returned). [`mrfentmen/erddap-mcp`](https://github.com/mrfentmen/erddap-mcp)

Checked and skipped in the 2026-10-23 second pass (already covered):
NOAA CO-OPS tides (`cyanheads/noaa-marine-mcp-server`), aviation METAR/TAF
(5+ servers incl. cyanheads), OpenAlex (6+ servers), GWAS Catalog (official
`gwas-catalog/mcp`), USGS streamflow (`pipeworx-io/mcp-usgswater`),
Common Crawl CDX (`arturseo-geo/mcp-common-crawl`, SEO-angle). ERDDAP was
the last unclaimed keyless ocean-data layer.

Checked and skipped same day (already covered): NOAA SWPC space weather
(`space-weather-mcp` on npm), NDBC ocean buoys (`ndbc-buoy-mcp` npm +
`ndbc-mcp` PyPI), 7Timer astro weather (`@pipeworx/mcp-7timer`), OONI
(`@pipeworx/mcp-ooni`), IODA outages (`mcp-internet-outages`), iNaturalist
(3 MCPs), TheSpaceDevs launches (`spacedevs-mcp`), met.no (`yr-metno-mcp`),
Wayback Machine (`mcp-wayback-machine`), GTFOBins/LOLBAS
(living-off-the-land-lolbins-mcp-server).

## Skipped — already a thing

Do not build; covered by others or by this repo.

- itch.io — z27fang/itch-io-mcp-ts, itch-community, Vinkius, Apify
- Epic Games Store — pixfishx / meethuhu epic-free-games
- Pirate Weather — pipeworx-io/mcp-pirate-weather
- Tomorrow.io — pipeworx-io/tomorrow-io
- TfNSW — piddlingtuna alerts, danhussey stops/departures, maxim75 trip planner
- HSL Helsinki — devusvulgaris/mcp-hsl (also on npm)
- Xbox — 312-dev/xbox-mcp via OpenXBL
- Raydium — official docs MCP (docs.raydium.io/mcp), kukapay launchlab tools
- Sorare — AnythingMCP 18-tool adapter (bcrypt auth, needs user account)
- Shyft — covered by Shyft's own MCP directory
- Telegram, Strava, Fitbit, Last.fm, OpenLibrary, Brave, Neon (official), ClickHouse (official), Home Assistant (official ha-mcp), Metaplex, SNCF, Stocktwits, Sleeper, OpenWeatherMap (official), Eurostat, StatCan, AccuWeather, AEMET, EODHD — all have registry servers
- bible — this repo (`bible-mcp`) + vineverse, midvash and others
- torah — this repo (`torah-mcp`); JonathanB555/torah-mcp also exists
- Exchanges: Binance, Bybit (mcp-dir/bybit-mcp), and all local ones (coinbase, kraken, okx, bitstamp, gemini, bitfinex, mexc, gateio, bitget, upbit, bithumb, deribit)
- PM/work: Linear (official), Notion, Jira, Confluence, Airtable (official), Asana, ClickUp, Monday (official), Smartsheet, Coda (official + community), Redmine, Shortcut, Bugzilla (kud, 12 tools)
- Fitness: Garmin, Whoop, Oura, Withings, Polar
- Smart home: Home Assistant (official), Shelly, Govee, Tuya (official platform + PyPI), Homey Pro (60 tools)
- Analytics/flags: PostHog (official), Mixpanel (local), Amplitude (official), Matomo, GrowthBook (official), Plausible, Umami, Unleash (official), Flagsmith (official), LaunchDarkly, Statsig (official), Checkly, Honeybadger (official)
- Uptime: UptimeRobot (official), Better Stack
- Incidents: PagerDuty (official), incident.io (official remote MCP), FireHydrant (official), Squadcast, Rootly
- Secrets: 1Password, Vault (official)
- Rail/transit: Deutsche Bahn (3x community), ÖBB, Amtrak (pipeworx), TfNSW (3x), HSL (devusvulgaris), PTV (malamutemayhem), NS (this repo), SBB, GBFS (Gnist hosted), BKK (this repo)
- Weather: FMI (pipeworx), AEMET, Met Office (this repo), HKO (imjac0b + pongiotdevelop), JMA (pipeworx + sasonoda), NEA Singapore (vdineshk), IMGW (bartosz-kuc), KNMI (this repo), MGM (this repo), BMKG (this repo), KMA (this repo), CHMI (this repo), ECCC (this repo), BOM (this repo)
- Games/anime/comics: RAWG (pipeworx/Pipedream), IGDB (official + bielacki), GiantBomb (pipeworx), AniList (smithery), ComicVine (pipeworx), Jikan + MangaDex + OpenBrewery (this repo), Kitsu (official docs MCP + pipeworx)
- Books/music/podcasts: Google Books (pipeworx/Vinkius), Hardcover (3x), Listen Notes (pipeworx/Pipedream/Composio), AcoustID (Vinkius/cynosure), setlist.fm (chrischall/pipeworx), Bandsintown (pipeworx), TVMaze (cyanheads), CocktailDB (pipeworx)
- Energy: EIA (cyanheads + GSA-TTS + missionsquad)
- Space: Launch Library (official + pipeworx)
- Hosting: Vercel (official), Netlify (official), Render (official), Railway (official), Fly.io (official flyctl), Heroku, DigitalOcean, Hetzner, OVH, Scaleway, Linode (takashito), Vultr (rsp2k, 335 tools), Jenkins (kud 38 tools + official plugin), Drone CI (3x), TeamCity (Daghis), Bamboo (hmdmph), CircleCI (official), SonarQube (official), Bitrise (official), Azure DevOps
- HR: HiBob (official), Deel (official), BambooHR, Personio (gyopiazza), Fathom (fathomdx), Linear (official), Notion, Jira, Confluence, Airtable (official), Asana, ClickUp, Monday (official), Smartsheet, Coda (official), Redmine, Shortcut, Bugzilla (kud), YouTrack (this repo)
- Analytics: PostHog (official), Mixpanel (local), Amplitude (official), Matomo, GrowthBook (official), Plausible, Umami, Unleash (official), Flagsmith (official), LaunchDarkly, Statsig (official), Checkly, Honeybadger (official), StatusCake (this repo via Composio alt), Pingdom (this repo via Composio alt), Oh Dear (this repo)
- Secrets: Vault (official), 1Password, Bitwarden (this repo), Doppler (this repo), Infisical (this repo), Akeyless (community RTA)
- Video/social: Odysee (this repo; Apify/oanor alts), Tumblr (viaSocket/Zapier/Bright Data), Rumble (no API), Flickr (local), Vimeo (pipeworx), Twitch (local), YouTube (no verified local)
- Patents: EPO (pipeworx/navisbio/JIBSN), USPTO (cyanheads+), WIPO (no public REST found)
- Culture: Gallica (Galica-MCP), Coursera (3x), Papers Past (API uncertain)

## Dropped — no usable public API or dead endpoints

- Underdog Fantasy / PrizePicks — no public API
- Drift Protocol — api.drift.trade unreachable, no documented public REST
- SMHI — metfcst point endpoint 404s (API shape changed, needs re-research)
- Hellomoon — rest.hellomoon.io unreachable
- Kagi — API requires a paid plan
- Auckland Transport — api.at.govt.nz routes unverifiable from here (portal docs are JS-driven, no swagger found)
- Trafiklab/SL — api.sl.se + dev.trafiklab.se unreachable from here
- DMI Denmark — dmigw.govcloud.dk + api.dmi.dk unreachable from here
- Météo-France — public API base unverified (404)
- Tado / Hue / VIA Rail / Indian Railways / DSB — unofficial, pairing-gated, or no public API
- Counter.dev, Bucket.co — API hosts dead
- Maze.co, WIPO, Papers Past — API shapes unverifiable
- Rumble, Contra, Zumper, Remote.com (ambiguous squat) — no usable API or unclear ownership
- Shynet, Rybbit, Ackee — self-hosted API schemas need instance docs to verify
- Daikin, Viessmann, NIBE — vendor hosts unreachable from here, retry later
- Marvel API — RETIRED by Marvel, unusable
- JPL Horizons — ssd.jpl.nasa.gov unreachable from here (5 attempts; other .gov works, so likely bot-filtering)
- Copernicus (marine/climate) — guessed paths 404, needs account + docs
- Auckland Transport — api.at.govt.nz routes unverifiable from here (portal docs are JS-driven, no swagger found)

## To research (untouched territory)

Covered by the Build backlog below — this section retired 2026-09-23.

## Build backlog (fresh leads, free APIs known — verify then build)

Auth = free key unless noted keyless. Verify registry+npm+web before building.

**Verified missing on registry (local also missing) — prime build queue:**
- Secrets/flags: Delinea, CyberArk, Split.io, Harness.io, Bucket.co
- Analytics: GoatCounter, Ackee, Shynet, OpenPanel, Rybbit, Fathom Analytics, Counter.dev, Swetrix
- Uptime: OhDear, StatusCake, Pingdom
- Hosting/dev: Render.com, Railway.com, Fly.io, Vercel, Netlify, Linode, Vultr, Coveralls, DeepSource, Jenkins CI, Drone CI, Harness.io (OFFICIAL harness/mcp-server, skip), Maze.co, DPLA, edX
- Jobs/HR: HiBob, Deel, Remote.com, Oyster, Zumper, Personio HR API, Contra
- Legal: CaseLaw Access Project (cap.law)
- Social/video: Rumble, Odysee, DeviantArt
- Registries/IoT: Maven Central, crates.io, CRAN, Daikin, Viessmann, NIBE, Nanoleaf
- Patents: WIPO PATENTSCOPE
- Oceans: OBIS
- Outdoors: Trailforks
- Culture: Gallica BnF, Papers Past NZ, Coursera, BBC (Nitro keys staff/partners only, skip), NPR (Story API retired; CDS gated to members, skip), Radiotopia (PRX network — covered by prx-mcp, no separate API)
- Programs (genres 1-12 sweep): Quip (built), Simplecast (built), Gab (Cloudflare-walled, drop), Dreamwidth (host dead, drop), plus unverified backlog below

**Still to verify (registry not yet probed):**
- Docs/notes: Guru (built), HedgeDoc (taken 3x, skip), RemNote (backend REST disabled, plugin SDK only, skip), SuperNotes (built), Craft (OFFICIAL MCP mcp.craft.do + community craft-mcp, skip), CommaFeed (built)
- Podcast: Podbean (taken), Libsyn (no public podcast API — status-page API + cookie-scrape only, skip), Blubrry (built), Spreaker (built), RedCircle (api base 404, skip), RSS.com (Express 404 on guessed paths, skip), Acast (host blocked 000, skip), Restream (OFFICIAL MCP at developers.restream.io/mcp-server, skip), Zencastr (no public API, skip), BBC, Radiotopia, PRX (built)
- Photo: Zenfolio (SOAP .asmx API only, skip), Pixieset (unofficial only, skip), ShootProof (built), PicTime (no public API — Zapier/partners only, skip)
- 3D: TurboSquid (built — Token header required on all calls), CGTrader (built), Godot assets (built, scoped @mrfentmen — plain name taken), PlayCanvas (built), Verge3D (JS engine API only, no REST, skip), Vectary (embed postMessage API only, no REST, skip)
- EDA: OSH Park (API access by support request only, skip), Aisler (Part API key on request via form, no public docs, skip), SnapEDA/SnapMagic (API on request via form, no public docs, skip), Ultra Librarian (enterprise CAD-vendor integrations only, no public API, skip), SamacSys/CSE (subscription API + community pcbparts-mcp, skip)
- Self-hosted docs: Docspell (built), Teedy (built), FileRun (built), ownCloud (built), Seafile (built), Pydio (built), Resilio (Connect API enterprise-licensed, Sync no API, skip), Kopia (built)
- NYC/monetization research (2026-09-24): Socrata TAKEN (cyanheads 6-tool + pipeworx cityofnewyork pack + our nyc311-mcp) — skip; NYT contested (jeffmm, pipeworx, cooking — all ~1 star) — low priority; KITH/Stadium/Glossier/ALD WIDE OPEN (no npm/registry/GitHub hits, Shopify JSON live) — BUILD; MoMA open but API key-gated/unclear (/collection errors, home page exists) — secondary; B&H no self-serve API (affiliate-gated; scraper actors exist) — skip; Adorama/TodayTix/Warby no public API found — skip.
- Marketplace validity fix (2026-09-24): all 70 published packages republished locally w/ repository.url=awesome-servers.git (npm metadata fixed; 68 OK 0 FAIL). Remaining: listing GitHub URLs must be published snapshot tree paths + EXACT npm names (scoped where scoped: @mrfentmen/ashby, beehiiv, coinbase, etsy, greenhouse, helius, job-search, loops, mixpanel, pinterest, steam, wise, yfinance, youtrack, alphavantage + twilio-mcp-server) then rescan. CI on published snapshot is scheduler-blocked (even hello-world fails; billing/quota?) — publishing done locally via ~/.npmrc. Mapping: /tmp/listing-map.csv (regenerate if needed).
- Research: Mendeley (taken), SciFlow (enterprise, skip), Curvenote (CLI only, skip), PubPub (SDK only, skip)
- Scheduling: Amie (OFFICIAL MCP, skip), Ellie (first-party MCP beta, skip), Sunsama (no official API, unofficial wrappers only, skip), SavvyCal (built)
- Design/social: Penpot (paths uncertain, skip), Canva (official, skip), VK (taken 2x, skip), Minds (no official public API — session/XSRF only, skip), Framer (dead host, skip)
- CAD remainder (SketchUp, Rhino, Tekla, VectorWorks, BricsCAD, DraftSight, Shapr3D): desktop programs, no public cloud APIs — skip batch

**Still to verify (registry not yet probed):**
- Health/edu: CDC WONDER, NCES, GreatSchools, ISBNdb, Literal
- Patents: J-PlatPat, KIPRIS, IP Australia, CIPO, EUIPO, Lens.org
- Standards: ETSI, W3C, OGC, FIDO, OpenID, FHIR servers
- Oceans: PSMSL, IOOS, Argo, GEBCO, EMODnet, Observation.org, Movebank, Motus
- Outdoors: Hiking Project, Outdooractive, ABRP, Tronity, evcc
- Space data: Earthdata CMR, NSIDC, GHCN, MesoWest
- Auto: Carfax (no), Copart (member), IAAI, BringATrailer (no API), Classic.com
- Classifieds: Craigslist RSS, OLX (no), Mercari (no), Poshmark (no), Depop (no), Vinted (no), ThredUp (no)
- Logistics: Global Fishing Watch, SeaRates, project44, FourKites
- Universities: QS, THE, ARWU, Study.eu
- Lotteries: Powerball, Mega Millions, EuroMillions, UK Lotto
- Social: YouTube (key), TikTok (approval), 500px, Dribbble, BeReal, Nextdoor, Viber, Line, Kakao, ArtStation (no API), Behance (no API)
- Music: Apple Music, Tidal, Qobuz, Napster, Pandora, SiriusXM, Libby, Hoopla, Kanopy
- Smart home: Tapo/Kasa/Wyze/Eufy/Ring (unofficial), Resideo, LG ThinQ (unofficial)
- Salaries/others: Levels.fyi (no API), Glassdoor (partner-only), PayScale (no API), Zoopla (member), Idealista (paid), Justia (no API), Toptal (no API)
- Transit: VIA Rail, Indian Railways (no public API found yet — recheck)

## Monetization playbook (2026-09-24, $0 budget)
- SELL WHERE: mcp-marketplace.io = only true marketplace (15% commission, keep 85%, Stripe Connect payouts, ~24h approval, free+paid tiers). Smithery = free listing + free 50K RPC hosting, NO revenue share (bring own billing; MCP Hive offers per-response metering). Free directories: official registry (done via CI, crawled by mcp.directory/Glama/PulseMCP), mcpservers.org (free form), mcp.so (free w/ review), LobeHub (free CLI but aggressive GitHub OAuth — caution), Awesome MCP Servers PR. Glama skipped (costs). PulseMCP paused.
- EARN HOW: (1) marketplace paid tiers via Stripe (free account + payment links), (2) affiliate tags on shopping-server product URLs, (3) DEV article per server (free distribution; proven pattern: npm -> Smithery -> Stripe -> article).
- A2A: no central marketplace found (agent cards + awesome lists only) — sell via same direct channels.
- ACP = two protocols: Zed Agent Client Protocol (registry via GitHub PR, free, curated, auth required) vs IBM BeeAI ACP (self-hosted /agents + BeeAI Platform). Confirm which before listing.
- NEXT BUILDS (demand cats): jobs wave (Greenhouse/Lever/Ashby/SmartRecruiters public keyless ATS APIs), sports odds (The Odds API free NBA+MLB / BetStack free-forever), MoMA (gated, secondary), more Shopify streetwear (Supreme/Flight Club/Ben Baller unchecked).
- Wave-2 money move (2026-09-24): 34 more to published snapshot (crypto/data, dev SaaS, monitoring, analytics, validation, books, business SaaS, security, podcast hosting). Public 727 -> 693, premium 70 -> 104. All republished w/ premium repo URLs (34 OK 0 FAIL).

## Wave 187 - 52 keyless servers built 2026-10-27

Each server below was checked before the build: its npm name (plain and `@mrfentmen/`) was
free on the registry, the upstream source answered a live keyless request during the smoke
run, and both the official MCP registry and this repo's own `published/` tree were searched
for the same domain first.

- research and life sciences: `orcid-mcp`, `openaire-mcp`, `kegg-mcp`, `ncbi-taxonomy-mcp`,
  `geo-mcp` (NCBI GEO), `proteins-mcp` (EBI Proteins), `pride-mcp`, `biostudies-mcp`,
  `obis-mcp` (OBIS marine), `worms-mcp`, `hpo-mcp`, `ols-mcp`, `quickgo-mcp`, `icd10-mcp`,
  `cwe-mcp`, `epss-mcp`, `inspire-hep-mcp`
- money and state: `fiscaldata-mcp` (US Treasury), `cftc-mcp`, `ecb-mcp`, `unstats-mcp`,
  `brreg-mcp` (Norway), `mfapi-mcp` (AMFI NAVs), `ourairports-mcp`, `usno-mcp`
- live feeds: `adsb-mcp` (adsb.lol), `adsbdb-mcp`, `metar-mcp` (NOAA Aviation Weather),
  `chronam-mcp` (Library of Congress), `epa-echo-mcp` (EPA ECHO plus Envirofacts),
  `raiderio-mcp`
- local compute, no network: `ip-subnet-mcp`, `ulid-mcp`, `isbn-mcp`, `morse-mcp`,
  `truth-table-mcp`, `graph-algorithms-mcp`, `matrix-mcp`, `statistics-mcp`,
  `finance-calc-mcp`, `date-math-mcp`, `toml-mcp`, `jsonpath-mcp`, `useragent-mcp`,
  `maze-mcp`, `poker-mcp`, `nonogram-mcp`, `game-of-life-mcp`, `colorblind-mcp`,
  `locale-format-mcp`

Also completed in the same session: `punycode-mcp` (ACE/Unicode conversion, checked by
round-tripping real internationalised domains) and `color-contrast-mcp` (contrast
suggestions search for the smallest change that reaches the target ratio). Both were
smoke-run before publication and are in the snapshot with the wave.

`toml-mcp` carries the only hand-written parser in the wave. Its reader and writer were
checked against Python's `tomllib` on 33 documents - 11 parse cases, 4 emitter round-trips,
10 edge cases and 8 rejection cases - and agree on every one.

Overlap worth knowing: `aviation-weather-mcp` already sat in the snapshot with two stub
tools; `metar-mcp` implements the same NOAA Aviation Weather data for real. The stub
package was left untouched.

## Wave 188 - 50 keyless servers built 2026-10-27

Each server wraps a live public source or a small local computation. Every tool was
smoke-run before publication: the upstream answered a live keyless request during the run
(or the local input was exercised end to end), and both the official MCP registry and this
repo's own `published/` tree were searched for the same domain first.

- research and life sciences: `chembl-mcp` (bioactivity), `clinvar-mcp` (variant
  interpretations), `dailymed-mcp` (FDA drug labels), `ensembl-mcp` (genomes),
  `interpro-mcp` (protein families), `mygene-mcp` (gene annotations), `ncbi-gene-mcp`
  (NCBI Gene), `pubchem-compound-mcp` (compounds), `string-db-mcp` (interaction
  networks), `npi-registry-mcp` (CMS providers), `haveibeenpwned-mcp` (breach catalogue)
- money and state: `bls-mcp` (US labor statistics), `sec-edgar-mcp` (filings and XBRL),
  `eurostat-mcp` (EU statistics), `fdic-mcp` (US banks), `uk-parliament-mcp` (members and
  bills), `unhcr-mcp` (displacement statistics)
- earth, weather and space: `carbon-intensity-mcp` (UK grid), `drought-mcp` (US Drought
  Monitor), `nasa-power-mcp` (climate series), `nasa-neo-mcp` (near-Earth asteroids),
  `ndbc-mcp` (ocean buoys), `snotel-mcp` (snowpack), `volcano-mcp` (Smithsonian GVP),
  `nominatim-mcp` (OSM geocoding), `zippopotam-mcp` (postal codes)
- fun and culture: `bible-api-mcp`, `dadjoke-mcp`, `jokeapi-mcp`, `lorcana-mcp`,
  `open5e-mcp` (D&D 5e SRD), `openbeautyfacts-mcp`, `openligadb-mcp` (German football),
  `poetrydb-mcp`, `quran-mcp`, `randomuser-mcp`, `rickandmorty-mcp`, `scryfall-mcp` (MTG),
  `fruityvice-mcp`, `lichess-stats-mcp`, `blockchain-info-mcp`, `dictionary-mcp`
- local compute, no network: `cron-schedule-mcp`, `csv-tools-mcp`, `hash-mcp`, `jwt-mcp`,
  `numbers-mcp`, `semver-mcp`, `text-diff-mcp`, `uri-mcp`

`semver-mcp` re-implements range semantics for the wave; its parser was checked against a
corpus of `^`, `~`, hyphen and `||` ranges and the two edge cases it got wrong were fixed
before publication.

Overlap worth knowing: 23 of these slugs share their domain with an older, higher-versioned
package already in the snapshot (`bls-mcp`, `blockchain-info-mcp`, `carbon-intensity-mcp`,
`chembl-mcp`, `clinvar-mcp`, `dadjoke-mcp`, `dailymed-mcp`, `dictionary-mcp`, `ensembl-mcp`,
`eurostat-mcp`, `fdic-mcp`, `fruityvice-mcp`, `interpro-mcp`, `jokeapi-mcp`, `mygene-mcp`,
`nasa-power-mcp`, `nominatim-mcp`, `open5e-mcp`, `quran-mcp`, `randomuser-mcp`, `scryfall-mcp`,
`semver-mcp`, `string-db-mcp`). Sixteen of those older packages still answer a tool with
`Not yet implemented`; the campaign to implement them in place is separate, so those
packages were left untouched here.

## Research-paper sweep — 2026-11-06

Screened the scholarly-search space again, because the brief was "which paper sites
still have no community MCP". Result up front: almost none. arXiv, PubMed/PMC,
Europe PMC, Semantic Scholar, OpenAlex, Crossref, Google Scholar, DBLP, DOAJ, CORE,
OpenAIRE, BASE, CiteSeerX, Zenodo, Figshare, OSF, PLOS, Papers with Code, IEEE
Xplore, ACM (via CrossRef), SSRN, OpenReview and INSPIRE-HEP all already have
community servers, most with several.

Checked and rejected (no usable public surface or already covered):
- ChemRxiv — public API answers 403 behind a Cloudflare challenge.
- J-STAGE — search API answers `ERR_012` without account registration.
- ResearchGate, Academia.edu, JSTOR — no public API; terms forbid scraping, so a
  server would be a terms violation rather than a wrapper.
- ScienceDirect, Scopus, Dimensions, Lens, Web of Science — licensed APIs only.
- Papers with Code, OSF, Figshare, PLOS — servers already exist.

Two genuinely uncovered, keyless surfaces were built:
- `acl-anthology-mcp` — 100k+ computational-linguistics papers. Dedicated npm
  package name was free; ACL coverage elsewhere exists only as a sub-tool inside
  larger academic aggregators. Uses the Anthology's published per-paper BibTeX and
  its static archive pages; no search API exists, so title search is per-volume.
- `scielo-mcp` — 567k+ open-access articles from Latin America, Spain, Portugal and
  South Africa. No SciELO server found on npm, GitHub or the registries. Uses the
  public ArticleMeta API; it has no full-text search endpoint, so browsing is by
  collection with an indexing-date window.

Both keyless, both 5 tools, both with a live stdio smoke test (`npm test`).

## NTRS — built 2026-11-06

`ntrs-mcp` wraps NASA's Technical Reports Server (`ntrs.nasa.gov/api/citations`).
Keyless, no signup, 500 requests per rate-limit window.

Why it was a gap: NTRS has a clean public JSON API over a very large report
corpus, yet every NASA server found on npm and GitHub covers imagery, APOD,
EONET, NeoWs, POWER, SBDB or TLE. None touch the report archive itself.

API notes worth keeping:
- Search accepts `q`, `page.size` (100 works, 200 too), `page.number`, `center`
  and `stiType`. No other filter parameter tested changed the total.
- Sort parameters (`sortBy`, `sortOrder`, `sort.field`, `sort.order`) are
  accepted and silently ignored — result order never changed. No sort option is
  exposed, rather than pretending one works.
- There is no working date-range filter: `startDate`, `endDate`, `from`,
  `publicationDate.from`, `dateFrom`, `distributionDateFrom` all returned the
  unfiltered total.
- `aggregations` on the search response carries real facet buckets for center,
  stiType, subjectCategory, keyword, published, author and organization, capped
  at 20 buckets each. That backs the `facets` tool.
- `GET /api/citations/<id>` returns one record; unknown ids answer 404 JSON.
- `downloads[].links.pdf` / `.original` are relative paths, resolved against
  `https://ntrs.nasa.gov`. The `.txt` fulltext link is an XHTML wrapper around a
  PDF text dump, so only file URLs are surfaced — no fake text extraction.

3 tools: `search`, `record`, `facets`. Live stdio smoke test covers all three.

## OSTI — built 2026-11-06

`osti-mcp` wraps the US DOE Office of Scientific and Technical Information
(`osti.gov/api/v1`). Keyless, 5,176,741 records, no signup.

Why it was a gap: OSTI is the main index of US government energy and physical
science research, but the science servers already published cover arXiv,
OpenAlex, Crossref, PubMed and DataCite. DOE lab reports, technical reports and
patents only live in OSTI.

API notes worth keeping:
- `GET /records` returns a bare array; the match count is only in the
  `x-total-count` response header.
- `GET /records/<id>` also returns an array (one item). Unknown ids fall through
  to the website and answer HTML with status 200, so content-type is checked.
  Some ids that appear in search results (e.g. 3818549) have no record page.
- Working filters: `q`, `title`, `author`, `subject`, `product_type`,
  `research_org`, `sponsor_org`, `osti_id`, `publication_date_start/end`.
  `accession_number` is ignored.
- Date filters accept a bare year or `MM/DD/YYYY`. A `YYYY-MM-DD` value returns
  HTTP 500, so ISO dates are converted before the call.
- Sorting does not work: `sort=`, `order=`, `sort=-field` all return the same
  order as an unsorted request.
- No facets: `/api/v1/facets` and `/api/v1/records/facets` both 404.
- `rows` accepts 2000 in one call; the tool caps at 100.
- Links come as `{rel, href}` pairs; `fulltext` is the `/servlets/purl/` copy.

2 tools: `search`, `record`. Live stdio smoke test covers both.

## DataONE — built 2026-11-06

`dataone-mcp` wraps the DataONE Solr index (`cn.dataone.org/cn/v2/query/solr/`).
Keyless, 3,704,461 indexed objects.

Why it was a gap: the science servers already published index papers (arXiv,
OpenAlex, Crossref, OSTI) but not the data behind them. DataONE is the shared
index for NCEI, PANGAEA, LTER, DRYAD and others.

API notes worth keeping:
- One endpoint does everything: `q`, `rows`, `start`, `fl`, `facet=true`.
- `fl` is required in practice: without it each row carries the full indexed
  text and a two-row page is 121 KB.
- `facet.field` accepts several fields at once; formatType, datasource and
  keywords all return real buckets.
- Sorting is rejected: `sort=datePublished desc` answers HTTP 400.
- Field queries work only for some fields: `title:climate` and
  `keywords:oceanography` work, `datasource:urn:node:NCEI` is a 400.
- A record is fetched with `q=id:"<pid>"`; unknown pids return numFound 0.
- PIDs are long: `sha256:<64 hex>`.

3 tools: `search`, `record`, `facets`.

## theses.fr — built 2026-11-06

`theses-fr-mcp` wraps the French doctoral thesis registry
(`theses.fr/api/v1/theses/recherche/`). Keyless.

Why it was a gap: servers exist for arXiv, OpenAlex, Crossref, DOAJ and OSTI,
but nothing covered French doctoral theses, which theses.fr holds with
supervisors, jury, doctoral school and Rameau subjects.

API notes worth keeping:
- One endpoint only, with `q`, `nombre`, `debut`. A blank `q` returns 0 hits.
- No per-record route: `/api/v1/theses/<id>` and every variant tried answers
  404. A single thesis is fetched by searching its id and requiring an exact
  match on `id` or `nnt`.
- Both id forms work as search terms: `s431762` (in progress) and
  `2016REN1S112` (NNT).
- No filters: `annee`, `discipline`, `status`, `etablissement`, and the
  `filtres` JSON parameter (raw or percent-encoded) leave totalHits unchanged.
- No sorting: `tri=pertinence|date|dateSoutenance` all return the same order.
- No facets: the response has only `totalHits`, `took` and `theses`.
- Dates arrive as DD/MM/YYYY strings; `dateSoutenance` is null for theses in
  progress.

2 tools: `search`, `record`.

## MCP gap research — 2026-11-06

Asked: find 50 companies with no official or community MCP server, then build
them. Answer: 50 does not exist in that shape.

Method: 197 candidate services were checked against this repo's server list and
against the npm registry search API (`<name> mcp`). Anything that looked open was
re-checked, twice, to rule out network noise from the first pass.

Result: 164 of the 197 already have a server here or on npm. Of the 33 that
looked open, 13 turned out to have an npm MCP package on the second pass, 2 were
dead APIs and 1 was my own wrong path:
  - restcountries v3.1 returns a deprecation stub (`success:false`), not data
  - worldtimeapi resets the connection on every request
  - Nager's `/Countries` is 404; the real path is `/AvailableCountries`

That leaves roughly 20 genuine gaps, not 50.

Verified open gaps and why they are not all built:
  key required: abstractapi, tradingeconomics, springer, wiley, elsevier,
                base-search, ballotpedia, charity-nav, clearbit, fullcontact,
                entsoe, himalayas, recruitee
  overlaps an existing server: cveawg (nvd-cve-mcp covers CVE lookup)
  thin or unclear API: mpc, stooq, favqs, internetarchive

Built from that list: `nager-date-mcp` and `opencitations-mcp`. Both keyless,
both covered by live smoke tests.

## MCP gap research — 2026-12-21

Religious-MCP gap report: the 5 gaps with live keyless data were built.

Built: `hymnal-mcp` (Open Hymnal JSON, 300 hymns), `gurpurab-mcp`
(api.gurpurab.com Sikh calendar), `worship-places-mcp` (OpenStreetMap Overpass
+ Nominatim), `zoroastrian-mcp` (avesta.org texts, 25 works),
`religion-news-mcp` (RNS + Vatican News RSS). All keyless, unit tested and
covered by live smoke tests.

## MCP gap research — 2026-12-21 (2)

Scouted the four main religion areas — Islam, Judaism, Christianity, Catholicism —
against the MCP registry, npm, GitHub and live keyless APIs. Five genuine gaps were
built (all keyless, no gate, unit tested + live smoke):

- `mass-readings-mcp` — Catholic Mass readings (Ordinary Form + 1962 Traditional),
  liturgical day, holy days of obligation, 8 calendars (thedailymissal.com JSON + iCal).
- `lectionary-mcp` — Revised Common Lectionary, Episcopal, Roman Catholic and BCP Daily
  Office readings, church calendar and search (lectio-api.org).
- `islamic-calendar-mcp` — Hijri/Gregorian conversion, Islamic holidays, Hijri month,
  Qibla direction and the 99 Names of Allah (api.aladhan.com).
- `catechism-mcp` — Catechism of the Catholic Church paragraphs 1–2865, ranges, full-text
  search, table of contents and sections (vatican.va archive).
- `saints-mcp` — Saint of the Day, saints on a date, biographies, feast-day calendar
  (catholic.org) and name search (Vatican News saints RSS).

Judaism needed no build: already covered on npm/registry/repo by `torah-mcp`,
`sefaria-mcp`, `hebcal-mcp`, official `io.github.hebcal/hebcal`, `site.zmanim/zmanim`,
`io.github.ariroffe72/zmanim-mcp-server`, `xyz.kolsgo.torah/torah-library`,
`org.torahlm/torahlm`, `io.github.GoodTurnStudio/talmud`. Only siddur (prayer book) and
kashrut (kosher) have no MCP and no clean keyless API — left alone.

Islam's Quran, hadith, tafsir, prayer times and qibla were already covered
(`quran-mcp`, `alquran-mcp`, `aladhan-mcp`, npm `hadith-mcp`, registry
`tafsircenter/tafsir-mcp`, `ai.quran/mcp`, `app.awwab/qibla`, `com.asksakina/islamic-knowledge`);
only the calendar/Hijri holidays side was missing.

Christianity's Bible, hymnal and news were covered; lectionary had zero MCPs on npm or
the registry. Catholicism had only narrow registry entries (Desert Road Catholic, Catholic
Greatness, Catholic Library, liturgical-calendar-mcp); no npm MCP for Mass readings,
Catechism or saints.

## MCP gap research — 2026-12-21 (3)

Filled the 8 remaining religious-text gaps from the (2) report. All 8 are keyless
(no gate, no env vars), have unit tests and live smoke tests, and are published on npm
as `@mrfentmen/<name>@1.0.0`:

- `gurbani-mcp` — Sikh scripture: Sri Guru Granth Sahib and Dasam Granth angs, shabads,
  lines and the daily Hukamnama (api.gurbaninow.com). No search tool: the upstream search
  endpoints returned zero results or HTTP 500 during probes.
- `vedic-scripture-mcp` — Hindu scripture: Bhagavad Gita chapters and verses with
  translations, 108 Upanishads (vedicscriptures.github.io), Rig Veda hymns and scripture
  search (urantia.dev).
- `chinese-classics-mcp` — Taoist and Confucian classics: Tao Te Ching, Analects,
  Chuang Tzu and the Book of Documents, with search (urantia.dev).
- `shinto-mcp` — Kojiki and Shinto Oracles texts with search (urantia.dev), plus Shinto
  shrine lookup by coordinates or place name (OpenStreetMap Overpass + Nominatim).
- `siddur-mcp` — Jewish prayer book: Siddur Ashkenaz, Siddur Sefard and Siddur Edot
  HaMizrach sections, title search and bilingual prayers (Sefaria index + texts).
- `kashrut-mcp` — Jewish dietary law: Mishneh Torah Forbidden Foods (17 chapters) read
  and search (Sefaria v3), plus food-label lookup by barcode (Open Food Facts).
- `rosary-mcp` — Catholic rosary: mysteries by weekday, prayers and a full rosary guide
  (static content, no network).
- `canon-law-mcp` — Code of Canon Law (1983): 7 books, 43 sections and 1752 canons from
  the Vatican archive; read one canon, a range (up to 25) or search the cached pages.

Correction to the (2) note: siddur (prayer book) and kashrut (kosher) are now covered;
Sefaria and Open Food Facts provide clean keyless data for both.

## MCP gap research — 2026-12-21 (4)

Filled 5 more gaps from the (3) report with keyless servers. All 5 are keyless (no gate,
no env vars), have unit tests and live smoke tests, and are published on npm as
`@mrfentmen/<name>@1.0.0`:

- `buddhist-scripture-mcp` — Dhammapada (F. Max Müller, 26 chapters, search) from urantia.dev,
  plus SuttaCentral sutta lists (`dn`, `mn`, `sn`, `an`, `kn`, `dhp`) and English suttas
  by id in Bhikkhu Sujato's translation (urantia.dev + SuttaCentral API).
- `book-of-mormon-mcp` — The Book of Mormon (1830 edition), all 15 books and 239 chapters,
  with verse search (urantia.dev).
- `ancient-scriptures-mcp` — Poetic Edda, Prose Edda, Egyptian Book of the Dead, Aztec
  hymns (Rig Veda Americanus), Hesiod and the Homeric Hymns, with search (urantia.dev).
- `hadith-tafsir-mcp` — 10 hadith collections in English (Bukhari, Muslim, Abu Dawud,
  Tirmidhi, Nasai, Ibn Majah, Malik, Nawawi, Qudsi, Dehlawi) from the fawazahmed0
  hadith-api CDN, plus English Quran tafsirs from quran.com API v4 (Ibn Kathir Abridged
  default; 3 English tafsirs listed).
- `hindu-epics-mcp` — Ramayana (Griffith, 6 books / 494 cantos) and Mahabharata
  (Ganguli, 18 books with numbered sections) from the Wikisource API; browse books, list
  cantos or sections, and read them.

Still open from the (3) list, and why:
- I Ching — no clean full English text API found: Wikisource has only hexagrams 1–32 of
  Legge's translation (`Sacred Books of the East/Volume 16/Hexagram N`; pages 33–64 are
  missing); sacred-texts.com answers 403 (Cloudflare); ctext.org API requires
  registered-IP authentication.
- Jain, Baháʼí, Eastern Orthodox — no clean keyless full-text API found. The Baháʼí
  Reference Library offers per-work XHTML downloads, but internal heading structure is
  inconsistent between works (some have no sections), so it was left alone rather than
  half-built.
- Sikh search — unchanged: gurbaninow.com search endpoints still return zero results or
  HTTP 500; Japji is already inside Sri Guru Granth Sahib angs 1–8 in `gurbani-mcp`
  (urantia.dev also carries a standalone `japji` work).

## MCP gap research — 2026-12-21 (5)

Closed all 5 remaining gaps from the (4) report with keyless servers. All are keyless (no
gate, no env vars), have unit tests and live smoke tests, and are published on npm as
`@mrfentmen/<name>@1.0.0` (plus `gurbani-mcp` bumped to 1.1.0):

- `iching-mcp` — I Ching (Book of Changes): all 64 hexagrams in James Legge's 1882
  translation (hexagram, judgment, image, lines, commentary) from a pinned jsDelivr copy of
  the public-domain bibliomantic-mcp dataset; list, read one by number or name, search.
- `jain-mcp` — Jain texts in English from the Wikisource API: Dravyasamgraha (complete),
  Âkârâṅga Sûtra (Book 1, Lecture 1 — the portion transcribed on Wikisource), The Heart of
  Jainism (17 sections) and Outlines of Jainism (15 sections); list texts, list sections,
  read a section.
- `bahai-mcp` — 32 Baháʼí works in English from the official Baháʼí Reference Library XHTML
  downloads (Kitáb-i-Aqdas, Hidden Words, Gleanings, Kitáb-i-Íqán, Some Answered Questions,
  Paris Talks, God Passes By, prayers, and more). Splits works at headings and numbered
  Gleanings, splits long sections into parts; list works, list sections, read a section,
  search a work. All 32 works validated live.
- `orthodox-mcp` — Eastern Orthodox calendar, readings and saints from orthocal.info for
  the gregorian, julian, greek-gregorian and greek-julian calendars; day, verse-text
  readings, saints with lives, and a month overview.
- `gurbani-mcp` 1.1.0 — adds `search_gurbani` via the BaniDB v2 search API (English word,
  romanized word, Gurmukhi word, first-letter variants, Ang), with paging.

Note on Jain coverage: Wikisource has the Dravyasamgraha and the two classic studies in
full, but only the first lecture of the Âkârâṅga Sûtra from Sacred Books of the East
volume 22; the remaining lectures are not yet transcribed there.

No open religious-text gaps remain from the (4) list.

## MCP gap research — 2026-12-21 (6)

Built the 6 new category gaps plus the 2 adjacent data gaps. All 8 are keyless (no gate,
env vars), have unit tests and live smoke tests, and are published on npm as
`@mrfentmen/<name>@1.0.0`:

- `case-law-mcp` — US case law from the Caselaw Access Project static files
  (`static.case.law`): 401 reporters, volumes (e.g. `us` = U.S. Reports, 572 volumes),
  cases in a volume, and full opinion text. Tools: `list_reporters`, `list_volumes`,
  `list_cases`, `get_case`.
- `lottery-mcp` — results for 6 games: Powerball and Mega Millions (New York State Open
  Data Socrata), UK Lotto, EuroMillions, Thunderball and Set for Life (UK National
  Lottery draw-history pages). Tools: `list_games`, `latest_draw`, `draw_history`,
  `check_ticket`. US history goes back to 2010 (Powerball) / 2002 (Mega Millions); UK
  pages carry the latest 50–100 draws.
- `sea-level-mcp` — PSMSL tide gauges (1,653 stations): station search by name/country,
  station summary, monthly/annual RLR records (mm), nearest stations by coordinates.
  Tools: `list_stations`, `get_station`, `get_tide_gauge_data`, `nearby_stations`.
- `bathymetry-mcp` — EMODnet Bathymetry WMS (`emodnet:mean`): depth/elevation at a
  point, up to 12 points, or a 2–20 sample great-circle transect. Tools: `depth_at`,
  `depth_at_many`, `depth_transect`. Coverage is European seas and nearby waters only;
  outside the grid returns "no data". Global ocean profiles (Argo etc.) are left to the
  existing ERDDAP-based server (`erddap.ifremer.fr`).
- `college-scorecard-mcp` — US Department of Education College Scorecard: search by
  name/state/ownership, school details, compare 2–5 schools. Tools: `search_schools`,
  `get_school`, `compare_schools`. Uses data.gov `DEMO_KEY` by default; optional
  `SCORECARD_API_KEY` env var for higher rate limits.
- `recalls-mcp` — CPSC consumer product recalls (`saferproducts.gov` REST API): list by
  date range, keyword search (local filter, all words), full recall details. Tools:
  `list_recalls`, `search_recalls`, `get_recall`. CPSC returns a whole date range in one
  response, so a query is capped at 366 days.
- `callsign-mcp` — US amateur radio callsigns from FCC licence data via callook.info:
  one callsign, 2–10 in a batch, and great-circle distance + bearing between two valid
  callsigns. Tools: `lookup_callsign`, `lookup_callsigns`, `callsign_distance`.
- `w3c-mcp` — W3C technical reports (`w3.org/TR`): list/filter 1,244 reports by text
  and/or maturity status, read a report as clean text (shortname or URL), search inside
  a report. Tools: `list_specs`, `get_spec`, `search_spec`. Note: the TR index now
  labels W3C Recommendations as `Standard` (with a `maturity-level--highlighted` span).

Npm note: all 8 scoped names already carried a `0.0.0-stage` placeholder version on the
registry (so they were not free); `1.0.0` was published as `latest` next to it.

Stub-package correction: wave 188 referred to "sixteen older snapshot packages", but
the `published/INDEX.md` snapshot actually lists 435 packages whose `dist/server.js`
returns `Not yet implemented` (60 scoped `@mrfentmen/*`, 375 plain; 78 ship a `src/`
folder in the snapshot, 74 have a directory under `mcp/servers`, 20 have
`mono/<slug>/src`, 344 have neither). Not fixed in this section — needs a scope
decision (fix all 435 vs. the 20 with `mono` sources vs. only those with real API
code to wire up).

## MCP gap research — 2026-12-22 (7)

Built the next 8 keyless gaps (no API key, no env vars, no gate), each with unit tests
and a live smoke test, published on npm as `@mrfentmen/<name>@1.0.0`:

- `nwps-mcp` — NOAA National Water Prediction Service (NWPS) v1: river gauges in a
  bounding box, gauge details (status, flood stages, historic crests), observed/forecast
  stage and flow points, and upstream/downstream river links. Tools: `list_gauges`,
  `get_gauge`, `get_stage_flow`, `get_river_links`. Rate limit is 10 requests / 5 minutes
  per IP.
- `earth-search-mcp` — Element 84 Earth Search STAC API (AWS open data): Sentinel-2,
  Landsat C2 L2, Sentinel-1, NAIP and Copernicus DEM collections, scene search by
  bbox/date/cloud cover, and one scene with its assets. Tools: `list_collections`,
  `search_scenes`, `get_scene`.
- `gwosc-mcp` — Gravitational Wave Open Science Center event API: 18 catalogs and 772
  events with GPS time (UTC approx), masses, SNR, distance and redshift. Tools:
  `list_catalogs`, `list_events`, `get_event`.
- `openssf-scorecard-mcp` — OpenSSF Scorecard REST API for GitHub repos: overall score,
  one check (loose name match, details and docs), and 2–5 repo comparison with weak
  checks. Tools: `get_scorecard`, `get_check`, `compare_repos`.
- `fsis-recalls-mcp` — USDA FSIS meat/poultry recall and public health alert API (about
  2,000 records): list/filter by class, establishment, state and year; local keyword
  search; full recall with cleaned summary, products and distribution. Tools:
  `list_recalls`, `search_recalls`, `get_recall`.
- `open-prices-mcp` — Open Prices (Open Food Facts) open price database: recent
  prices filtered by product barcode, currency, location and page; one price; all prices
  for a product (paginated). Tools: `search_prices`, `get_price`, `product_prices`.
- `safecast-mcp` — Safecast radiation measurements: list by date range, device, unit
  and page; recent readings with bogus future timestamps filtered; device list. Tools:
  `list_measurements`, `recent_measurements`, `list_devices`.
- `statcan-mcp` — Statistics Canada WDS API (8,269 tables): search cubes by title,
  CANSIM ID or product id; cube metadata with dimensions and members; latest data points
  for 1–10 vectors. Tools: `search_cubes`, `get_cube_metadata`, `get_series_data`.

Remaining 3 verified gaps (absent from the repo, npm and the official MCP registry)
left for the next batch:

- NASA DSN Now (`eyes.nasa.gov/dsn/data/dsn.xml`) — live Deep Space Network antenna
  and spacecraft status XML.
- Mushroom Observer (`mushroomobserver.org/api2`) — fungal observations, names, images.
- UK Office for National Statistics Beta API (`api.beta.ons.gov.uk/v1`) — UK datasets,
  timeseries and release calendar.

Checked this round and not added: keyed or blocked sources — Xeno-canto (API key, 401),
FAOSTAT (401), HEPData (Cloudflare 403), NOAA geomag declination (key), BOLD (404),
OpenPrescribing (Cloudflare 403), ReliefWeb (needs approved appname). Already covered by
an existing server (skipped): Macrostrat, HDX, HathiTrust, Tatoeba, deps.dev, PVGIS,
caniuse, Datamuse, World Bank, drought, OpenStates, CDC, lobbying, EU tenders,
crystallography, Simbad, Homebrew, Bundlephobia, Tor Onionoo, FDSN, UNHCR, NASA POWER,
avalanche, tsunami, MedlinePlus, FMCSA, FAA NAS, NCEI, FBI crime, Cricsheet, cricket,
UNESCO, GDELT, Nobel, Spaceflight News, dev.to, Remotive, Wiktionary, Open Library,
UK Land Registry (`uk-land-registry-mcp`). The 435 old stub packages were not touched.

Npm note: all 8 scoped names were free (HTTP 404 before publish); no placeholder versions.

## MCP gap research — 2026-12-22 (8)

Built the next 10 keyless gaps (no API key, no env vars, no gate), each with unit tests
and a live smoke test, published on npm as `@mrfentmen/<name>@1.0.0`:

- `nasa-dsn-mcp` — NASA Deep Space Network Now XML feed: stations and dishes with
  tracking and rates, one dish with pointing and signals, tracked spacecraft and signal
  details. Tools: `list_stations`, `get_dish`, `list_spacecraft`, `get_spacecraft`.
- `noaa-gml-mcp` — NOAA Global Monitoring Laboratory greenhouse gas trends (CO2, CH4,
  N2O, SF6): gas list, latest values with changes, recent monthly and annual series.
  Tools: `list_gases`, `latest`, `monthly`, `annual`.
- `iaea-livechart-mcp` — IAEA LiveChart of Nuclides CSV API: ground-state properties
  and Q-values, energy levels, gamma transitions, decay radiation by type. Tools:
  `get_ground_state`, `get_levels`, `get_gammas`, `get_decay_radiation`.
- `metabolomics-workbench-mcp` — Metabolomics Workbench REST API: search studies, study
  metadata and analysis, study metabolites, RefMet name lookup, compound lookup by
  formula or regno. Tools: `search_studies`, `get_study`, `get_study_analysis`,
  `get_study_metabolites`, `lookup_metabolite`, `lookup_compound`.
- `nextstrain-mcp` — Nextstrain Charon API: list datasets, dataset metadata with tip
  count, date range and colorings, list/filter tips by coloring value and decimal
  years. Tools: `list_datasets`, `get_dataset`, `list_tips`.
- `helioviewer-mcp` — Helioviewer API: data sources, instrument status, closest image
  to a date, JP2 image header. Tools: `list_data_sources`, `get_status`,
  `get_closest_image`, `get_image_header`.
- `pdg-mcp` — Particle Data Group API: API info, built-in index of 36 common particles,
  summaries, listings with measurement flags and related data. Tools: `get_info`,
  `search_particles`, `get_summary`, `get_listing`.
- `nist-constants-mcp` — NIST CODATA 2022 fundamental constants (355 rows from
  `allascii.txt`): search, exact/substring lookup, paged listing. Tools:
  `search_constants`, `get_constant`, `list_constants`.
- `zooniverse-mcp` — Zooniverse API: search projects, project by id or slug, workflows,
  subject sets. Tools: `search_projects`, `get_project`, `list_workflows`,
  `list_subject_sets`.
- `world-spider-catalog-mcp` — World Spider Catalog daily CSV export (54,412 entries,
  139 families): search species by name, author, family or distribution; species record
  by WSC id; family list with counts. Tools: `search_species`, `get_species`,
  `list_families`. The public JSON API needs a login, so this uses the public CSV
  export linked from `wsc.nmbe.ch/dataresources`.

Skipped 4 gaps (not buildable keyless):

- AlgaeBase — paid licence.
- AmphibiaWeb — Cloudflare Turnstile.
- The Reptile Database — no API and a no-scraping notice.
- MycoBank — JS-only SPA with no API.

Correction to section (7): Mushroom Observer (`@pondlog/mcp-mushroomobserver`) and the
UK Office for National Statistics (`@pipeworx/mcp-uk-ons`) already exist in the repo
and npm, so they are not gaps. The 435 old stub packages were not touched.

Npm note: all 10 scoped names were free (HTTP 404 before publish); registry
`dist-tags.latest` is `1.0.0` for each.

## MCP gap research — 2026-12-22 (9) — marketplace sweep

Swept 171 candidate domains (98 + 73) on 2026-12-22. Sources checked per candidate:
npm search (and exact names), the official MCP Registry API, Glama, GitHub repo
search, this repo's own `mcp/servers` + `published` trees, and 4 curated lists
(punkpeye/awesome-mcp-servers, wong2/awesome-mcp-servers, modelcontextprotocol/servers,
docker/mcp-registry = 327 server names).

Not reachable from this machine: Smithery registry, PulseMCP (403), mcp.so (timeout).
"Missing" below means not found in the sources above; an unchecked marketplace could
still list one. Access notes are leads, not verified credentials.

### Verified missing (27) — status after 2026-12-22 build wave

| Domain | What it would wrap | Access lead (verify) | What was found | Status |
|---|---|---|---|---|
| PSMSL | global sea level records | keyless data/API | 0 hits | covered — `sea-level-mcp` already exists |
| GreatSchools | US school ratings | partner API key | only a fictional hackathon demo agent (`HarryZ66/greatschools-guided-agent`); no real data server | not built — partner API key, no free access |
| GEBCO | ocean bathymetry | keyless WMS / download | no MCP; `@basemaps/bathymetry` is a map style package | built — `gebco-mcp` |
| Observation.org | biodiversity observations | API key | 0 hits | not built — API key required |
| Motus | wildlife tracking network | API to verify | only unrelated motus names (notary, FMCSA, SDKs) | not built — no usable public endpoint |
| Outdooractive | hiking and outdoor routes | partner API key | 0 hits | not built — partner API key |
| Mindat | minerals and localities | API key | 0 hits | not built — API access blocked |
| GLODAP | ocean carbon data | keyless data files | 0 hits | not built — no usable public endpoint |
| IUCN Red List | species conservation status | API token | npm SDK `iucn-red-list` only, not MCP | dropped — v3 retired 2025-03; v4 returns 403 (Cloudflare), new account needed |
| BioGRID | protein interactions | free API key | 0 hits | built — `biogrid-mcp` (needs `BIOGRID_API_KEY`) |
| PurpleAir | air quality sensors | API key | Homebridge plugin only | built — `purpleair-mcp` (needs `PURPLEAIR_API_KEY`) |
| Tronity | EV telemetry | OAuth client | `iobroker.tronity` only | not built — OAuth client, no public access |
| evcc | EV charging control | local API (self-hosted) | npm libs and ioBroker only | not built — local self-hosted API only |
| Resideo | thermostats | partner API | Homebridge plugins only | not built — partner API |
| Realtor.com | US real estate listings | partner API | 0 hits | not built — partner API |
| Met Éireann | Irish weather | keyless forecast API | 0 hits | built — `met-eireann-mcp` |
| Eurocontrol | European air traffic | API/partner | 0 hits | not built — DNS did not resolve |
| PatentsView | US patent data | free API key | 0 hits | not built — `search.patentsview.org` DNS did not resolve |
| Geekbench | CPU benchmarks | no public API known | 0 hits | not built — no public API known |
| 500px | photography community | API key | 0 hits | not built — API access blocked |
| Case.law | Caselaw Access Project | keyless API | 0 hits (CourtListener MCP covers opinions separately) | covered — `case-law-mcp` already exists |
| Icelandic Met Office | Iceland weather | keyless API | 0 hits | built — `iceland-met-mcp` |
| Standard Ebooks | free ebooks | keyless data | 0 hits (Project Gutenberg MCP exists, different library) | built — `standard-ebooks-mcp` |
| Sherpa Romeo | journal open-access policies | keyless API | 0 hits | not built — no working public API verified |
| Toptal | freelance network | no public API known | only `@toptal/*` dev packages | not built — no public API known |
| PayScale | salary data | no public API known | only `eslint-config-payscale` | not built — no public API known |
| Levels.fyi | salary data | no public API known | 0 hits | not built — no public API known |

Keyless/free-key build leads first: PSMSL, GEBCO, GLODAP, Standard Ebooks, Sherpa Romeo,
Met Éireann, Icelandic Met Office, PatentsView, BioGRID, IUCN Red List, PurpleAir, Case.law.
The last 3 rows have no known public API; keep them on the list but do not build yet.
Built in the 2026-12-22 wave: `gebco-mcp`, `standard-ebooks-mcp`, `met-eireann-mcp`,
`iceland-met-mcp`, `biogrid-mcp`, `purpleair-mcp`. PSMSL and Case.law were already covered.

### Partial or adjacent only — dedicated server still missing

- ThredUp — only `thredup-sell-guide-mcp` (selling guide, no listing data).
- PassMark — no dedicated server; `filipemoritz/specmatch-mcp` mentions PassMark inside
  a Brazilian hardware retail MCP.
- FHFA — `callmeyz174a/figuredeck-mcp` covers 2026 conforming loan limits only;
  `vestmap-mcp` is general real-estate data.
- OMIM — `@pipeworx/mcp-mydisease` maps OMIM ids through MyDisease.info; no direct OMIM
  gateway.

### Checked and found — not gaps (do not rebuild)

- Public data and IP: CDC WONDER (`hesscl/wonder-mcp`), NCES (`com.olyport/nces-education`),
  IP Australia (`@pipeworx/mcp-ip-australia`), CIPO (`@pipeworx/mcp-cipo`), J-PlatPat
  (`yamayued/j-platpat-mcp`), KIPRIS (`kipris-mcp-server`), Lens.org
  (`@pipeworx/mcp-lens-org`), FBI Crime (`@cyanheads/fbi-crime-mcp-server`), FCC
  Broadband (`@cyanheads/fcc-broadband-mcp-server`), FAA Aircraft Registry
  (`@cyanheads/faa-aircraft-registry-mcp-server`).
- Ocean, earth, biology: Argo floats + EMODnet (`AQUAVIEW-DAH/mcp`, hosted and keyless),
  Movebank (`muffinfrost/elsewhere-mcp`), eBird (`@pipeworx/mcp-ebird`), Xeno-canto
  (`woodcreeper/birding-buddy-mcp`), FishBase (`lundgrenalex/mcp-fishbase`),
  Paleobiology (`@cyanheads/paleobiology-mcp-server`), Macrostrat (`macrostrat-mcp`),
  PANGAEA, Dryad, WorldPop, Copernicus CDS (`@pipeworx/mcp-*`), Orphanet
  (`berntpopp/orphanet-link`), JASPAR (`theluckystrike/jaspar-transcription-factors-mcp`),
  GTEx (`@pipeworx/mcp-gtex`), BindingDB (`@pipeworx/mcp-bindingdb`), WikiPathways
  (`@pipeworx/mcp-wikipathways`), WHO GHO, RxNorm, ICD-11.
- Weather, air, transport, energy: MesoWest (covered by this repo's `published/synoptic-mcp`
  via Synoptic), MeteoSwiss, ENTSO-E, CAISO, ERCOT, AEMO, MET Norway (`yr-metno-mcp`),
  IPMA Portugal (`ipma-mcp`), Sensor.Community (Glama: `theluckystrike/sensor-community-air-quality-mcp`),
  AirNow (`@pipeworx/mcp-airnow`), OpenChargeMap (`openchargemap-mcp`), NREL AFDC
  (`stuchapin909/open-charge-finder`), FlightAware, MarineTraffic, ABRP
  (`Casperjuel/abrp-mcp`), Copart + IAAI (`apiauto-space/apiauto-mcp`).
- Money, law, state: BEA (`@pipeworx/mcp-bea-gov`), Bank of England (`@pipeworx/mcp-boe-uk`),
  Bank of Japan (`@cyanheads/bank-of-japan-mcp-server`), RBA (`pipeworx-io/mcp-rba`),
  OpenFIGI, SAM.gov, Grants.gov, legislation.gov.uk, EUR-Lex, CourtListener,
  OpenCorporates, Companies House, UNESCO, IMF, OECD, UN Comtrade, USDA FoodData Central,
  ReliefWeb, UCDP, GDELT, OpenFDA.
- Consumer, home, culture, fun, dev: Zillow, Redfin, Rightmove, Glassdoor, Zoopla,
  Idealista, Powerball, Mega Millions, UK Lotto + EuroMillions (`OAL-Logic/p4lottery`
  MCP covers 222 games including United Kingdom Lotto and EuroMillions), Qobuz
  (`@kud/mcp-qobuz`), Apple Music, Craigslist, Tapo (`io.github.mihai-dinculescu/tapo-mcp`),
  Kasa (`@sandeepraju/kasa-mcp`), LG ThinQ (`thinq-connect/thinqconnect-mcp`), Roborock
  (Glama: `Sathishkumar1805/roborock-mcp`), SimpliSafe (`chrischall/simplisafe-mcp`),
  Vivint (`bradmb/vivint-mcp`), Ring (this repo), Wyze (`The-Wyze/MCP`), Eufy
  (`thefiredev-cloud/eufy-camera-mcp`), BoardGameGeek (`boardgamegeek-mcp`), Discogs,
  MusicBrainz, Project Gutenberg (`gutenberg-mcp`), Smithsonian, Europeana, DataCite,
  Unpaywall, DOAJ, MITRE ATT&CK, Exploit-DB, PyPI, crates.io, Maven Central, CRAN,
  NuGet, RubyGems, Packagist, Docker Hub, Stack Exchange, Hacker News, Open VSX,
  Codeberg, deps.dev, CISA KEV, urlscan.io, RDAP, Open Trivia DB, TheMealDB, xkcd,
  SWAPI, Trakt, Genius, OMDb, Codeforces, Chess.com, Kaggle, LeetCode, Overpass,
  Product Hunt, Dribbble.

## MCP gap research — 2026-12-22 (10) — industries and countries

Second sweep on 2026-12-22: 147 more candidate domains (73 industry, weather and
international bodies + 74 country statistics, central banks, exchanges, open-data
portals, IP offices and national weather services). Same sources as section (9): npm,
official MCP Registry, Glama, GitHub, this repo, the 4 curated lists and the Docker
registry. Smithery, PulseMCP and mcp.so still did not answer from here. 318 domains
swept in total so far.

### Verified missing — industry and global (31) — status after 2026-12-22 build wave

| Domain | Field | What it would wrap | Access lead (verify) | What was found | Status |
|---|---|---|---|---|---|
| FAO AQUASTAT | water and farming | global water and agriculture data | API to verify | 0 hits | not built — no working public API verified |
| Census Building Permits | construction | US building permits | Census API key | 0 hits | built — `census-building-permits-mcp` (needs `CENSUS_API_KEY`; data comes from `resconst`) |
| World Population Prospects | demography | UN population projections | keyless data files | 0 hits | built — `un-wpp-mcp` (data tools need `UN_POPULATION_TOKEN`) |
| Corruption Perceptions Index | governance | country corruption scores | keyless data | 0 hits | built — `cpi-mcp` |
| Human Development Report | development | UN human development data | keyless data | 0 hits | built — `hdr-mcp` |
| NAIC | insurance | US insurance regulator data | API to verify | 0 hits | not built — no working public API verified |
| Freightos | logistics | sea freight rates | API key | only JS/i18n packages, no MCP | not built — API key required |
| UN/LOCODE | logistics | UN port and place codes | keyless data | 0 hits | built — `unlocode-mcp` |
| CarQuery | automotive | car specifications | keyless API | 0 hits | not built — SSL errors made it unusable from here |
| IMO ship number | maritime | ship identification numbers | API to verify | 0 hits (AIS tracking is covered) | not built — no working public API verified |
| TikTok Creative Center | advertising | ad trends and creatives | unofficial API | only the `@apicity/tiktok-creative-center` provider | not built — unofficial API only |
| IAEA PRIS | nuclear energy | power reactor data | API/data to verify | 0 hits | built — `iaea-pris-mcp` |
| Baker Hughes rig count | oil and gas | drilling rig counts | data to verify | 0 hits | not built — Akamai denied requests (403) |
| American Community Survey | demography | US demographic estimates | Census API key | 0 hits | built — `census-acs-mcp` (needs `CENSUS_API_KEY`) |
| Bureau of Justice Statistics | justice | US crime and justice statistics | API to verify | 0 hits | not built — no public API found |
| ADS-B Exchange | aviation | live flight tracking | paid API key | 0 hits (free ADS-B exists via `adsb-mcp`) | not built — paid API key |
| OpenFlights | aviation | airline route data | keyless data | only data libraries, no MCP (airports covered by OurAirports MCP) | built — `openflights-mcp` |
| INPI Brazil | patents | Brazil patents and trademarks | API to verify | 0 hits | not built — DNS did not resolve |
| IP India | patents | India patents and trademarks | API to verify | 0 hits | not built — API blocked / unusable |
| IPOS Singapore | patents | Singapore patents and trademarks | API to verify | 0 hits | not built — API blocked / unusable |
| DMI Denmark | weather | Denmark weather | API to verify | 0 hits | built — `dmi-mcp` |
| DHMZ Croatia | weather | Croatia weather | API to verify | 0 hits | built — `dhmz-mcp` |
| RHMZ Serbia | weather | Serbia weather | API to verify | 0 hits | built — `rhmz-mcp` |
| HNMS Greece | weather | Greece weather | API to verify | 0 hits | not built — no working public API verified |
| Israel Meteorological Service | weather | Israel weather | API to verify | 0 hits | built — `israel-ims-mcp` |
| MetMalaysia | weather | Malaysia weather | API to verify | 0 hits | not built — 503 / token required |
| UAE National Center of Meteorology | weather | UAE weather | API to verify | 0 hits | not built — no working public API verified |
| SAWS South Africa | weather | South Africa weather | API to verify | 0 hits | built — `saws-mcp` |
| SMN Argentina | weather | Argentina weather | API to verify | 0 hits | not built — service returned 503 |
| NCHMF Vietnam | weather | Vietnam weather | API to verify | 0 hits | built — `nchmf-mcp` |
| PMD Pakistan | weather | Pakistan weather | API to verify | 0 hits | not built — no working public API verified |

### Verified missing — countries and international bodies (19) — status after 2026-12-22 build wave

| Body | Country / scope | What it would wrap | Access lead (verify) | What was found | Status |
|---|---|---|---|---|---|
| Stats SA | South Africa | national statistics | API to verify | 0 hits | not built — no working public API verified |
| Nigeria NBS | Nigeria | national statistics | API to verify | 0 hits | not built — no working public API verified |
| Central Bank of Kenya | Kenya | exchange rates and monetary data | API to verify | only an exchange-rate client library | not built — no working public API verified |
| KNBS | Kenya | national statistics | API to verify | 0 hits | not built — no working public API verified |
| KOSTAT | South Korea | national statistics | API to verify | 0 hits | not built — no working public API verified |
| NBS China | China | national statistics | API to verify | 0 hits | not built — 403 blocked |
| MAS Singapore | Singapore | central bank data | API to verify | only an exchange-rate client library | not built — maintenance page / no API |
| ASX | Australia | stock exchange data | API to verify | 0 hits | built — `asx-mcp` (keyless directory CSV: 2,064 listed companies, search by name/code, GICS industry groups; quotes not included) |
| TSX | Canada | stock exchange data | API to verify | 0 hits | not built — API blocked / unusable |
| JSE South Africa | South Africa | stock exchange data | API to verify | 0 hits | not built — API blocked / unusable |
| Bolsa Mexicana | Mexico | stock exchange data | API to verify | only the `bmv-stocks` scraper library | not built — API blocked / unusable |
| dados.gov.br | Brazil | open-data portal | CKAN API to verify | 0 hits | not built — 401 / empty responses |
| data.gov.tw | Taiwan | open-data portal | keyless API to verify | 0 hits | built — `data-gov-tw-mcp` |
| India IMD | India | national weather | API key to verify | 0 hits | not built — 500 / IP whitelist |
| World Justice Project | global | rule of law index | data to verify | 0 hits | built — `wjp-mcp` |
| WTO | global | world trade statistics | API to verify | 0 hits | not built — 401, key required |
| IEA | global | energy statistics | API to verify | only the `@international-energy-agency/vue-ui` package | built — `iea-mcp` |
| OPEC | global | oil market data | API to verify | 0 hits | not built — no working public API verified |
| ITU | global | telecom statistics | API to verify | only the `e118-iin-list` data package | not built — no response |

Hunt priority (keyless or free key): World Population Prospects, Corruption Perceptions
Index, Human Development Report, UN/LOCODE, Census Building Permits, American Community
Survey, Bureau of Justice Statistics, Baker Hughes rig count, IAEA PRIS, DMI Denmark,
SMN Argentina, DHMZ Croatia, dados.gov.br, data.gov.tw, India IMD, World Justice Project.
Built from this list in the 2026-12-22 wave: World Population Prospects, CPI, HDR,
UN/LOCODE, Census Building Permits, American Community Survey, IAEA PRIS, DMI Denmark,
DHMZ Croatia, data.gov.tw, World Justice Project, IEA, plus RHMZ, Israel IMS, SAWS and
NCHMF; also `openflights-mcp`.

### Partial or adjacent only — dedicated server still missing

- IDEAM (Colombia) — one 0-star prototype (`CristianCaro-portfolio/upstream-watch`)
  exposes Cauca river gauges through MCP; no general IDEAM server.
- WRI Aqueduct — `Mkatika37/climategpt-performance-enhancement` exposes Aqueduct 4.0
  indicators as MCP tools in a research demo; no standalone water-risk server.
- NFIP flood claims — covered by `@cyanheads/fema-mcp-server` (OpenFEMA).
- ICAO / IATA — airport code data is covered by `@cyanheads/ourairports-mcp-server`
  and `aircodes`; no dedicated agency data server.
- CNIPA (China) — covered indirectly by `patsnap/patent-literature-search-mcp`.
- PAGASA (Philippines) — weather tools are in `xmpuspus/ph-civic-data-mcp`.
- MetService NZ — only CAP alerts (`j6js/metservice-cap-mcp`); no full forecast server.

### Checked and found — not gaps (new, do not rebuild)

- Industry, labor, politics, health and science: USDA NASS Quick Stats, FAOSTAT, OSHA,
  MSHA, EEOC (`Nathaniel-Xu/eeoc-explore-mcp`), FEC (`@pipeworx/mcp-open-fec`),
  OpenSecrets, ILOSTAT, UNICEF, HUD (`@pipeworx/mcp-hud`), US NRC ADAMS
  (`hyeongkis/nrc-adams-mcp`), Global Forest Watch, NIH RePORTER, Meta Ad Library,
  Google Ads Transparency, SIPRI, ACLED, FEMA/OpenFEMA, NFIP via FEMA.
- Transport, weather and energy: vPIC, Flightradar24 (`@flightradar24/fr24api-mcp`),
  VesselFinder (`@pipeworx/mcp-vesselfinder`), AISStream (`tools-mcp/vessel-traffic-mcp`),
  Autobahn API (`@pipeworx/mcp-autobahn-de`), Indian Railways (`irctc-mcp`), JR East
  delays (`tinjyuu/mcp-jr-east-delay`), China 12306, MTA/NYC subway
  (`hardparking/nyc-subway-mcp-server`), RATP (`Paneed/ratp_mcp`), BVG Berlin
  (`berlin-bvg-mcp`), NOTAM (`gsa-mcp-hackathon/notam-watch-mcp`), EDINET
  (`japan-edinet-mcp`), INMET (`@pipeworx/mcp-inmet-br`), SMHI (`@pipeworx/mcp-smhi-se`),
  JMA (`@pipeworx/mcp-jma`), CWA Taiwan (`lwsinclair/roc-cwa-mcp`), TMD Thailand
  (`zartre/tmd-mcp-server`), SENAMHI Peru (`danyneyra/garua`), MetService CAP
  (`j6js/metservice-cap-mcp`), PAGASA via `xmpuspus/ph-civic-data-mcp`.
- Countries: ABS Australia (`@statsmcp/abs`), Stats NZ (`@pipeworx/mcp-stats-nz`),
  IBGE, INEGI, Banco Central do Brasil (`bcb-br-mcp`), Banxico, INDEC (`indec-mcp`),
  BCRA (`@pipeworx/mcp-bcra-ar`), SARB (`@pipeworx/mcp-sarb-za`), Central Bank of
  Nigeria (`Zfinix/cbn_mcp`), e-Stat Japan (`@pipeworx/mcp-estat-japan`), SingStat,
  data.gov.sg (`data-gov-sg-mcp`), HKMA, NBP Poland (`nbp-mcp`), CNB Czech (`cnb-mcp`),
  MNB Hungary (`@pipeworx/mcp-mnb-hu`), Statistics Sweden (`@statsmcp/scb`),
  Statistics Norway (`@statsmcp/ssb`), Statistics Finland (`@statsmcp/statfin`),
  Statistics Denmark (`@statsmcp/dst`), Destatis (`@pipeworx/mcp-destatis`), INSEE
  (`@pipeworx/mcp-insee`), ISTAT (`@pipeworx/mcp-istat-it`), INE Spain
  (`@pipeworx/mcp-ine-es`), CBS Netherlands (`@statsmcp/cbs`), Statbel
  (`@statsmcp/statbel`), Statistics Austria (`DV155/Statistik-Austria-MCP-Server`),
  Statistics Poland (`@statsmcp/bdl`), TÜİK (`orhoncan/tuik-mcp`), Israel CBS
  (`@pipeworx/mcp-cbs-il`), GASTAT (`@pipeworx/mcp-gastat`), MOSPI
  (`@pipeworx/mcp-mospi-in`), RBI India (`@pipeworx/mcp-rbi-in`), NSE India
  (`pipeworx-io/mcp-nse-india`), BSE India (`nse-bse-mcp`), SEBI
  (`@pipeworx/mcp-in-sebi-orders`), NZX (`nzxplorer-mcp`), Tadawul
  (`Eldakhmisi/tadawul_mcp`), data.gov.in, data.gov.uk, data.gouv.fr, data.gov.au,
  data.govt.nz, datos.gob.es, open.canada.ca, data.gov.my, data.go.kr, dati.gov.it,
  NHS England (`@pipeworx/mcp-nhs-ods-uk`), INPE (`theluckystrike/brazil-inpe-bdc-amazon-stac-mcp`),
  UNDP (`paulvercoustre/undp-open-data-mcp`), UNdata (`JOSETRA44/UNdata-mcp`).

## MCP gap research — 2026-12-23 (11) — keyless weather and open-data build wave

Five keyless public-data servers built and live-smoke-tested on 2026-12-23:

| Server | Source | Access | Tools |
|---|---|---|---|
| `twse-mcp` | Taiwan Stock Exchange OpenAPI | keyless | 15 — listed companies, quotes, history, valuation, indices, revenue, announcements, margin trading, new listings, holidays |
| `meteo-lt-mcp` | Lithuanian Hydrometeorological Service (api.meteo.lt) | keyless | 9 — stations, latest and dated observations, forecast places, long-term forecast, hydrological stations and observations |
| `hko-mcp` | Hong Kong Observatory Open Data API | keyless | 9 — local and 9-day forecast, current weather, warnings, warning details, special tips, daily mean/max/min temperature |
| `imgw-mcp` | IMGW Poland public data | keyless | 7 — synoptic observations, meteo and hydro stations, weather and hydrology warnings |
| `data-gov-ie-mcp` | data.gov.ie CKAN API | keyless | 7 — dataset search, dataset details, organizations, resource search, datastore query, portal status |

Probed and skipped: Energi Data Service (429 rate limit), Estonia ilmateenistus (thin data),
FMI (complex WFS), PatentsView, Eurocontrol, INPI Brazil, dados.gov.br, BJS, ITU (DNS failures),
SMN Argentina and PMD Pakistan (503), Observation.org (bot wall), data.gov.il / data.gov.hk /
CKAN duplicates.

Re-probe of the 51 "not built" gap rows on 2026-12-23: only ASX had a working keyless
source (public listed-companies CSV), now built as `asx-mcp`. The other 50 still have no
usable keyless API: hosts dead or blocked (Eurocontrol, PatentsView, INPI Brazil, ITU,
WTO API, GLODAP, Stats SA, SMN, PMD, JSE, Baker Hughes, NBS China, dados.gov.br), free
registration key or token required (MetMalaysia, IMD India, KOSIS, Sherpa Romeo, Mindat,
Observation.org, Freightos), partner or paid key (GreatSchools, Outdooractive, Resideo,
Realtor.com, ADS-B Exchange, 500px), or no public API known (Toptal, PayScale,
Levels.fyi, Geekbench, NAIC, IMO ship number, TikTok Creative Center, evcc).

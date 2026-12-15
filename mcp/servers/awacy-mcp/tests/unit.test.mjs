import test from "node:test";
import assert from "node:assert/strict";
import {
  AwacyClient,
  AwacyError,
  compareGames,
  datasetInfo,
  getStatus,
  listByAnticheat,
  listLinuxNative,
  searchGames,
} from "../dist/api.js";

const DATA_URL = "https://raw.githubusercontent.com/AreWeAntiCheatYet/AreWeAntiCheatYet/master/games.json";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function makeClient(handler, options = {}) {
  const calls = [];
  const client = new AwacyClient({
    now: () => 1_000,
    sleep: async () => {},
    timeoutMs: 500,
    fetchFn: async (url, init) => {
      calls.push({ url: String(url), headers: init?.headers });
      return handler(String(url), init);
    },
    ...options,
  });
  return { client, calls };
}

const gamesFixture = [
  {
    url: "https://www.halowaypoint.com/",
    name: "Halo: The Master Chief Collection",
    slug: "halo-the-master-chief-collection",
    native: false,
    status: "Supported",
    reference: "",
    anticheats: ["Easy Anti-Cheat"],
    notes: [["All-modes enabled with minor caveats", "https://example.com/note"]],
    updates: [{ name: "Tried to enable EAC", date: "Apr 12, 2022, 8:10 AM GMT+2", reference: "https://example.com/upd" }],
    dateChanged: "2024-01-19T04:40:56.000Z",
    storeIds: { steam: "976730" },
    logo: "",
  },
  {
    url: "",
    name: "Battlefield™ 2042",
    slug: "battlefield-2042",
    native: false,
    status: "Denied",
    reference: "https://www.protondb.com/app/1517290",
    anticheats: ["EA anticheat"],
    notes: [],
    updates: [],
    dateChanged: "2024-11-04T00:18:17.181Z",
  },
  {
    url: "",
    name: "Open Native Game",
    slug: "open-native-game",
    native: true,
    status: "Running",
    anticheats: [],
    notes: [],
    updates: [],
    dateChanged: "2025-12-17T12:21:49.196311-05:00",
  },
  {
    url: "",
    name: "Valorant",
    slug: "valorant",
    native: false,
    status: "Broken",
    anticheats: ["Vanguard"],
    notes: [],
    updates: [],
    dateChanged: "2024-09-02T22:22:14.140Z",
  },
];

test("validates inputs before any fetch", async () => {
  const { client, calls } = makeClient(() => jsonResponse(gamesFixture));
  await assert.rejects(() => searchGames(client, { query: " " }), /query must be 1 to 100 characters/);
  await assert.rejects(() => searchGames(client, { status: "Nope" }), /status must be one of: Supported, Running, Broken, Denied, Planned/);
  await assert.rejects(() => searchGames(client, { anticheat: " " }), /anticheat must be 1 to 100 characters/);
  await assert.rejects(() => searchGames(client, { limit: 0 }), /limit must be an integer from 1 to 500/);
  await assert.rejects(() => searchGames(client, { offset: -1 }), /offset must be a non-negative integer/);
  await assert.rejects(() => getStatus(client, { game: " " }), /game must be 1 to 100 characters/);
  await assert.rejects(() => listByAnticheat(client, { anticheat: "" }), /anticheat must be 1 to 100 characters/);
  await assert.rejects(() => compareGames(client, { games: ["Only One"] }), /games must contain 2 to 5 game names/);
  await assert.rejects(() => compareGames(client, { games: ["a", "b", "c", "d", "e", "f"] }), /games must contain 2 to 5 game names/);
  assert.equal(calls.length, 0);
});

test("searches games with query, status, anti-cheat, native, and paging", async () => {
  const { client, calls } = makeClient(() => jsonResponse(gamesFixture));
  const halo = await searchGames(client, { query: "halo" });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, DATA_URL);
  assert.match(calls[0].headers["User-Agent"], /^awacy-mcp\/1\.0\.0 /);
  assert.match(halo, /^Games: 1 total \(showing 1, limit 25, offset 0, query "halo"\)/);
  assert.match(halo, /1\. Halo: The Master Chief Collection \| Supported \| not native \| Easy Anti-Cheat \| changed 2024-01-19/);

  const broken = await searchGames(client, { status: "Broken" });
  assert.match(broken, /^Games: 1 total \(showing 1, limit 25, offset 0, status Broken\)/);
  assert.match(broken, /1\. Valorant \| Broken \| not native \| Vanguard \| changed 2024-09-02/);

  const byAc = await searchGames(client, { anticheat: "easy" });
  assert.match(byAc, /Halo: The Master Chief Collection/);
  const native = await searchGames(client, { native: true });
  assert.match(native, /^Games: 1 total \(showing 1, limit 25, offset 0, Linux native\)/);
  assert.match(native, /1\. Open Native Game \| Running \| native Linux \| no anti-cheat listed \| changed 2025-12-17/);

  const paged = await searchGames(client, { limit: 2, offset: 0 });
  assert.match(paged, /^Games: 4 total \(showing 2, limit 2, offset 0\)/);
  assert.match(paged, /\.\.\. 2 more\. Raise limit or add offset\./);
  assert.doesNotMatch(paged, /Valorant/);

  const none = await searchGames(client, { query: "zzzz" });
  assert.match(none, /No games matched\./);
});

test("gets one game's status, notes, updates, and handles partial and missing names", async () => {
  const { client } = makeClient(() => jsonResponse(gamesFixture));
  const status = await getStatus(client, { game: "halo-the-master-chief-collection" });
  assert.match(status, /^Game: Halo: The Master Chief Collection$/m);
  assert.match(status, /^Status: Supported$/m);
  assert.match(status, /^Linux native: no$/m);
  assert.match(status, /^Anti-cheat: Easy Anti-Cheat$/m);
  assert.match(status, /^Changed: 2024-01-19T04:40:56\.000Z$/m);
  assert.match(status, /^Website: https:\/\/www\.halowaypoint\.com\/$/m);
  assert.match(status, /^Notes \(1\):$/m);
  assert.match(status, /^- All-modes enabled with minor caveats \(https:\/\/example\.com\/note\)$/m);
  assert.match(status, /^Updates \(1\):$/m);
  assert.match(status, /^- Apr 12, 2022, 8:10 AM GMT\+2 \| Tried to enable EAC \| https:\/\/example\.com\/upd$/m);

  const partial = await getStatus(client, { game: "battlefield" });
  assert.match(partial, /^Game: Battlefield™ 2042$/m);
  assert.match(partial, /^Status: Denied$/m);
  assert.match(partial, /^Anti-cheat: EA anticheat$/m);
  assert.match(partial, /^Reference: https:\/\/www\.protondb\.com\/app\/1517290$/m);

  const ambiguous = await getStatus(client, { game: "e" });
  assert.match(ambiguous, /^Games matching "e": 3$/m);
  assert.match(ambiguous, /^1\. Battlefield™ 2042/m);
  assert.match(ambiguous, /Use a more exact name\./);

  const missing = await getStatus(client, { game: "zzzz" });
  assert.equal(missing, 'No game found matching "zzzz".');
});

test("lists games by anti-cheat and Linux native with filters", async () => {
  const { client } = makeClient(() => jsonResponse(gamesFixture));
  const vanguard = await listByAnticheat(client, { anticheat: "vanguard" });
  assert.match(vanguard, /^Games with anti-cheat "vanguard": 1 total \(showing 1, limit 25, offset 0\)/);
  assert.match(vanguard, /1\. Valorant \| Broken/);

  const noneAc = await listByAnticheat(client, { anticheat: "vanguard", status: "Supported" });
  assert.match(noneAc, /^Games with anti-cheat "vanguard": 0 total \(showing 0, limit 25, offset 0, status Supported\)/);
  assert.match(noneAc, /No games found with that anti-cheat\./);

  const native = await listLinuxNative(client);
  assert.match(native, /^Linux-native games: 1 total \(showing 1, limit 25, offset 0\)/);
  assert.match(native, /1\. Open Native Game \| Running \| native Linux \| no anti-cheat listed/);

  const nativeNone = await listLinuxNative(client, { status: "Broken" });
  assert.match(nativeNone, /^Linux-native games: 0 total \(showing 0, limit 25, offset 0, status Broken\)/);
  assert.match(nativeNone, /No Linux-native games matched\./);
});

test("compares 2 to 5 games and reports unknown or ambiguous names", async () => {
  const { client } = makeClient(() => jsonResponse(gamesFixture));
  const output = await compareGames(client, { games: ["Halo", "Valorant"] });
  assert.match(output, /^Comparison: 2 games$/m);
  assert.match(output, /^1\. Halo: The Master Chief Collection \| Supported \| not native \| Easy Anti-Cheat \| changed 2024-01-19$/m);
  assert.match(output, /^2\. Valorant \| Broken \| not native \| Vanguard \| changed 2024-09-02$/m);

  await assert.rejects(() => compareGames(client, { games: ["Valorant", "Nope"] }), /Game not found: "Nope"\. Use search_games/);
  await assert.rejects(() => compareGames(client, { games: ["Valorant", "e"] }), /Multiple games match "e": /);
});

test("reports dataset info with status counts and latest change", async () => {
  const { client } = makeClient(() => jsonResponse(gamesFixture));
  const info = await datasetInfo(client);
  assert.match(info, /^Dataset: Are We Anti-Cheat Yet \(games\.json\)$/m);
  assert.match(info, /^Games: 4$/m);
  assert.match(info, /^Status: Supported 1 \| Running 1 \| Broken 1 \| Denied 1 \| Planned 0$/m);
  assert.match(info, /^Linux native: 1$/m);
  assert.match(info, /^Anti-cheats: 3 distinct$/m);
  assert.match(info, /^Latest game change: 2025-12-17T12:21:49\.196311-05:00$/m);
  assert.match(info, /^Dataset fetched: 1970-01-01T00:00:01\.000Z$/m);
  assert.match(info, new RegExp(`^Source: ${DATA_URL}$`, "m"));
  assert.match(info, /^Site: https:\/\/areweanticheatyet\.com\/$/m);
});

test("caches the dataset until the TTL expires", async () => {
  let now = 1_000;
  let requests = 0;
  const client = new AwacyClient({
    now: () => now,
    defaultCacheTtlMs: 400,
    fetchFn: async () => {
      requests += 1;
      return jsonResponse(gamesFixture);
    },
  });
  await searchGames(client);
  await searchGames(client);
  assert.equal(requests, 1);
  now = 1_399;
  await searchGames(client);
  assert.equal(requests, 1);
  now = 1_400;
  await searchGames(client);
  assert.equal(requests, 2);
});

test("maps errors, retries 429 once, and handles bad JSON, bad payloads, and timeouts", async () => {
  let attempts = 0;
  const sleeps = [];
  const { client: retryClient } = makeClient(
    () => {
      attempts += 1;
      if (attempts === 1) return new Response("slow down", { status: 429 });
      return jsonResponse(gamesFixture);
    },
    { sleep: async (ms) => { sleeps.push(ms); } },
  );
  const output = await searchGames(retryClient, { query: "Valorant" });
  assert.match(output, /Valorant/);
  assert.equal(attempts, 2);
  assert.deepEqual(sleeps, [1000]);

  const { client: notFound } = makeClient(() => new Response("missing", { status: 404 }));
  await assert.rejects(
    () => searchGames(notFound),
    (error) => error instanceof AwacyError && /HTTP 404/.test(error.message) && error.status === 404,
  );

  let failingAttempts = 0;
  const { client: failing } = makeClient(() => {
    failingAttempts += 1;
    return new Response("down", { status: 503 });
  });
  await assert.rejects(() => searchGames(failing), /server error \(HTTP 503\)/);
  assert.equal(failingAttempts, 2);

  const { client: badJson } = makeClient(() => new Response("not json", { status: 200 }));
  await assert.rejects(() => searchGames(badJson), /not valid JSON/);

  const { client: notArray } = makeClient(() => jsonResponse({ games: [] }));
  await assert.rejects(() => searchGames(notArray), /unexpected dataset format/);

  const { client: empty } = makeClient(() => jsonResponse([]));
  await assert.rejects(() => searchGames(empty), /empty dataset/);

  const { client: offline } = makeClient(() => {
    throw new Error("socket closed");
  });
  await assert.rejects(() => searchGames(offline), /Could not reach the anti-cheat dataset: socket closed/);

  const timeoutClient = new AwacyClient({
    timeoutMs: 15,
    fetchFn: (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      }),
  });
  await assert.rejects(() => searchGames(timeoutClient), /timed out after 15ms/);
});

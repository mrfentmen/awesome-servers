import test from "node:test";
import assert from "node:assert/strict";
import {
  TetrioClient,
  TetrioError,
  getAchievements,
  getLeaderboard,
  getNews,
  getRecords,
  getUser,
  getUserRecords,
  getUserSummaries,
  searchUsers,
} from "../dist/api.js";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function makeClient(handler, options = {}) {
  const calls = [];
  const client = new TetrioClient({
    minIntervalMs: 0,
    timeoutMs: 500,
    sleep: async () => {},
    now: () => 1_000,
    fetchFn: async (url, init) => {
      calls.push({ url: String(url), headers: init?.headers });
      return handler(String(url), init);
    },
    ...options,
  });
  return { client, calls };
}

const cacheMeta = { cached_at: 1_000, cached_until: 301_000 };

const userFixture = {
  success: true,
  data: {
    _id: "62296d5a07acc4e1283167da",
    username: "turtle",
    role: "user",
    ts: "2022-03-10T03:15:38.463Z",
    badges: [
      { id: "b1", label: "Champion" },
      { id: "b2", label: "All Clear" },
    ],
    xp: 29430406.179,
    gamesplayed: 1397,
    gameswon: 1070,
    gametime: 38051752,
    country: "KR",
    supporter: true,
    bio: "stacker",
    connections: { discord: { id: "1206948454752845887", username: "turtle5546." } },
    friend_count: 12,
    achievements: [1, 2, 3],
    ar: 367,
    oldusernames: ["old_turtle"],
  },
  cache: cacheMeta,
};

const record40l = {
  replayid: "a1eaacbe2e76",
  gamemode: "40l",
  pb: true,
  ts: "2026-05-26T12:18:30.388Z",
  results: {
    stats: { score: 17746, finaltime: 13760, lines: 40, level: 1, piecesplaced: 100, tspins: 0, holds: 38 },
    aggregatestats: { apm: 0, pps: 7.272727, vsscore: 0 },
    gameoverreason: "clear",
  },
  leaderboards: ["40l_global"],
  p: { pri: -13760, sec: 0, ter: 0.238022 },
};

const recordLeague = {
  replayid: "cd50b5688bd9",
  gamemode: "league",
  pb: false,
  ts: "2026-12-14T13:59:47.670Z",
  results: {
    leaderboard: [
      { username: "turtle", wins: 7, stats: { apm: 199.4395, pps: 3.4576, vsscore: 383.2723 } },
      { username: "rideris", wins: 2, stats: { apm: 170.347, pps: 3.4327, vsscore: 327.7889 } },
    ],
  },
  leaderboards: [],
  p: { pri: 0, sec: 0, ter: 1797256787670 },
};

const leagueSummary = {
  gamesplayed: 1397,
  gameswon: 1070,
  glicko: 4278.4237,
  rd: 70.4908,
  tr: 24762.446,
  gxe: 99.99746,
  rank: "x+",
  bestrank: "x+",
  apm: 221,
  pps: 3.87,
  vs: 425.62,
  decaying: false,
  standing: 1,
  storage_local: 1,
  standing_local: 1,
  percentile: 0,
};

const achievementsFixture = [
  {
    k: 1,
    name: "Stacker",
    category: "general",
    object: "pieces placed",
    desc: "Greater than the sum of its parts?",
    v: 5542715,
    rank: 5,
    pos: 335,
    total: 728248,
    progress: -1,
    t: "2026-12-14T13:59:47.658Z",
  },
  {
    k: 2,
    name: "Secret",
    category: "misc",
    object: "hidden thing",
    desc: "Hard to get.",
    v: null,
    rank: null,
    pos: null,
    total: 728248,
    progress: 0.5,
  },
];

const summariesAllFixture = {
  success: true,
  data: {
    "40l": { record: record40l, rank: 1, rank_local: 1 },
    blitz: { record: { ...record40l, gamemode: "blitz" }, rank: 10, rank_local: 2 },
    zenith: { record: { ...record40l, gamemode: "zenith" }, rank: 50, rank_local: 5, best: { record: null, rank: -1 } },
    zenithex: { record: null, rank: -1, rank_local: -1, best: { record: null, rank: -1 } },
    league: leagueSummary,
    zen: { level: 763, score: 63264192 },
    achievements: achievementsFixture,
  },
  cache: cacheMeta,
};

const leaderboardFixture = {
  success: true,
  data: {
    entries: [
      {
        _id: "62296d5a07acc4e1283167da",
        username: "turtle",
        role: "user",
        xp: 29430406,
        league: {
          gamesplayed: 1397,
          gameswon: 1070,
          glicko: 4278.42,
          tr: 24762.44,
          gxe: 99.997,
          rank: "x+",
          apm: 221,
          pps: 3.87,
          vs: 425.62,
        },
        ar: 367,
        country: "KR",
        supporter: true,
        p: { pri: 24762.44, sec: 0, ter: 0 },
      },
    ],
  },
  cache: cacheMeta,
};

const recordsFixture = {
  success: true,
  data: { entries: [{ ...record40l, user: { id: "u1", username: "kwikscoper", country: "AE", supporter: true } }, recordLeague] },
  cache: cacheMeta,
};

const newsFixture = {
  success: true,
  data: {
    news: [
      {
        _id: "n1",
        data: { username: "poiname", gametype: "40l", result: 116483.333, replayid: "cef018bd4c33" },
        stream: "user_6af27f02",
        ts: "2026-12-15T05:18:34.496Z",
        type: "personalbest",
      },
      {
        _id: "n2",
        data: { username: "imlostinwalmart", rank: "c" },
        stream: "user_633bac9c",
        ts: "2026-12-15T05:16:41.560Z",
        type: "rankup",
      },
    ],
  },
  cache: cacheMeta,
};

test("validates inputs before any fetch", async () => {
  const { client, calls } = makeClient(() => jsonResponse(userFixture));
  await assert.rejects(() => getUser(client, ""), /user must be/);
  await assert.rejects(() => getUser(client, "bad user!"), /user must be/);
  await assert.rejects(() => getUserSummaries(client, "turtle", { gamemode: "nope" }), /gamemode must be one of/);
  await assert.rejects(() => searchUsers(client, { connection: "reddit", kind: "display_username", value: "x" }), /only available for twitch and twitter/);
  await assert.rejects(() => searchUsers(client, { connection: "discord", kind: "id", value: "bad:value" }), /must not contain/);
  await assert.rejects(() => getLeaderboard(client, { board: "nope" }), /board must be one of/);
  await assert.rejects(() => getLeaderboard(client, { board: "league", limit: 0 }), /limit must be an integer from 1 to 100/);
  await assert.rejects(() => getLeaderboard(client, { board: "league", limit: 101 }), /limit must be an integer from 1 to 100/);
  await assert.rejects(() => getLeaderboard(client, { board: "league", country: "USA" }), /two-letter country code/);
  await assert.rejects(() => getLeaderboard(client, { board: "league", after: "1:2" }), /three numbers separated by colons/);
  await assert.rejects(() => getLeaderboard(client, { board: "league", after: "1:0:0", before: "2:0:0" }), /after and before cannot be used together/);
  await assert.rejects(() => getUserRecords(client, "turtle", { gamemode: "league", leaderboard: "nope" }), /leaderboard must be one of/);
  await assert.rejects(() => getRecords(client, { leaderboard: "bad/id" }), /leaderboard must look like/);
  await assert.rejects(() => getNews(client, { stream: "bad stream" }), /stream must be/);
  await assert.rejects(() => getAchievements(client, "turtle", { limit: 0 }), /limit must be an integer from 1 to 100/);
  await assert.rejects(() => getAchievements(client, "turtle", { offset: -1 }), /offset must be a non-negative integer/);
  assert.equal(calls.length, 0);
});

test("gets a user profile with links, badges, stats, and User-Agent", async () => {
  const { client, calls } = makeClient(() => jsonResponse(userFixture));
  const output = await getUser(client, "Turtle");
  assert.equal(calls[0].url, "https://ch.tetr.io/api/users/turtle");
  assert.match(calls[0].headers["User-Agent"], /^tetrio-mcp\/1\.0\.0 /);
  assert.match(output, /^User: turtle/m);
  assert.match(output, /^ID: 62296d5a07acc4e1283167da/m);
  assert.match(output, /^role user \| country KR \| supporter/m);
  assert.match(output, /^XP: 29,430,406\.18/m);
  assert.match(output, /^Created: 2022-03-10T03:15:38\.463Z/m);
  assert.match(output, /^Games: 1397 played, 1070 won \(76\.6% wins\)/m);
  assert.match(output, /^Play time: 440\.4 days/m);
  assert.match(output, /^Achievement rating: 367/m);
  assert.match(output, /^Bio: stacker/m);
  assert.match(output, /^Badges \(2\): Champion; All Clear/m);
  assert.match(output, /- discord: turtle5546\./);
  assert.match(output, /^Achievements tracked: 3/m);
  assert.match(output, /^Old usernames: old_turtle/m);
});

test("gets all summaries and individual game-mode summaries", async () => {
  const { client, calls } = makeClient((url) => {
    if (url.endsWith("/summaries")) return jsonResponse(summariesAllFixture);
    if (url.endsWith("/summaries/league")) return jsonResponse({ success: true, data: leagueSummary, cache: cacheMeta });
    if (url.endsWith("/summaries/zen")) return jsonResponse({ success: true, data: { level: 763, score: 63264192 }, cache: cacheMeta });
    if (url.endsWith("/summaries/zenithex")) return jsonResponse({ success: true, data: summariesAllFixture.data.zenithex, cache: cacheMeta });
    if (url.endsWith("/summaries/achievements")) return jsonResponse({ success: true, data: achievementsFixture, cache: cacheMeta });
    return jsonResponse(userFixture);
  });
  const all = await getUserSummaries(client, "turtle");
  assert.equal(calls[0].url, "https://ch.tetr.io/api/users/turtle/summaries");
  assert.match(all, /^Summaries for turtle:/);
  assert.match(all, /40l: time 13\.76s \| score 17,746 \| lines 40 \| pps 7\.27 .* \[global #1, country #1\]/);
  assert.match(all, /zenithex: no record/);
  assert.match(all, /league: rank x\+ \| TR 24,762\.45 \| Glicko 4,278\.42 \| games 1070\/1397/);
  assert.match(all, /zen: level 763, score 63,264,192/);
  assert.match(all, /achievements: 2 tracked/);

  const league = await getUserSummaries(client, "turtle", { gamemode: "league" });
  assert.equal(calls[1].url, "https://ch.tetr.io/api/users/turtle/summaries/league");
  assert.match(league, /^League summary for turtle:/);
  assert.match(league, /^Rank: x\+$/m);
  assert.match(league, /TR 24,762\.45 \| Glicko 4,278\.42 \(RD 70\.49\) \| GXE 99\.997%/);
  assert.match(league, /^Games: 1397 played, 1070 won \(76\.6% wins\)/m);
  assert.match(league, /^APM 221\.0 \| PPS 3\.87 \| VS 425\.6/m);

  const zen = await getUserSummaries(client, "turtle", { gamemode: "zen" });
  assert.match(zen, /^Zen summary for turtle: level 763, score 63,264,192/);

  const empty = await getUserSummaries(client, "turtle", { gamemode: "zenithex" });
  assert.match(empty, /^Summary for turtle: zenithex/m);
  assert.match(empty, /^Record: no record/m);

  const achievements = await getUserSummaries(client, "turtle", { gamemode: "achievements" });
  assert.match(achievements, /^Achievements for turtle: 2 total/);
});

test("searches users by social connection", async () => {
  const { client, calls } = makeClient(() =>
    jsonResponse({
      success: true,
      data: { users: [{ _id: "u1", username: "turtle", role: "user", country: "KR", xp: 29430406.179, supporter: true }] },
      cache: cacheMeta,
    }),
  );
  const output = await searchUsers(client, { connection: "discord", kind: "id", value: "1206948454752845887" });
  assert.match(calls[0].url, /\/api\/users\/search\//);
  assert.equal(
    decodeURIComponent(new URL(calls[0].url).pathname),
    "/api/users/search/discord:id:1206948454752845887",
  );
  assert.match(output, /^Users found: 1 \(discord:id\)/);
  assert.match(output, /1\. turtle — id u1 \| role user \| KR \| XP 29,430,406\.18 \| supporter/);
  assert.match(output, /looks up linked social connections only/);

  const { client: emptyClient } = makeClient(() => jsonResponse({ success: true, data: { users: [] } }));
  const empty = await searchUsers(emptyClient, { connection: "discord", kind: "id", value: "1" });
  assert.match(empty, /^Users found: 0/);
  assert.match(empty, /No users found for that social connection\./);
});

test("gets leaderboard entries with country filter and next cursor", async () => {
  const { client, calls } = makeClient(() => jsonResponse(leaderboardFixture));
  const output = await getLeaderboard(client, { board: "league", limit: 2, country: "kr" });
  assert.match(calls[0].url, /\/api\/users\/by\/league\?/);
  assert.match(calls[0].url, /limit=2/);
  assert.match(calls[0].url, /country=KR/);
  assert.match(output, /^Leaderboard: league \(KR\) — showing 1 entries/);
  assert.match(output, /1\. turtle \(KR\) — rank x\+ \| TR 24,762\.44 \| Glicko 4,278\.42 \| GXE 99\.997% \| APM 221\.0 \| PPS 3\.87 \| VS 425\.6 \| XP 29,430,406 \| AR 367 \| supporter/);
  assert.match(output, /^Next after: 24762\.44:0:0/m);

  const { client: emptyClient } = makeClient(() => jsonResponse({ success: true, data: { entries: [] } }));
  const empty = await getLeaderboard(emptyClient, { board: "league", country: "XX" });
  assert.match(empty, /^Leaderboard: league \(XX\) — showing 0 entries/);
  assert.match(empty, /No leaderboard entries returned\./);
});

test("gets user records and record leaderboards", async () => {
  const { client, calls } = makeClient(() => jsonResponse(recordsFixture));
  const userRecords = await getUserRecords(client, "turtle", { gamemode: "40l", leaderboard: "top", limit: 2 });
  assert.match(calls[0].url, /\/api\/users\/turtle\/records\/40l\/top\?/);
  assert.match(calls[0].url, /limit=2/);
  assert.match(userRecords, /^Records for turtle \(40l, top\) — showing 2 entries/);
  assert.match(userRecords, /1\. 40l \| PB \| time 13\.76s \| score 17,746 \| lines 40 \| pps 7\.27 .* replay a1eaacbe2e76/);
  assert.match(userRecords, /2\. league \| match: turtle \(7 wins, apm 199\.4, pps 3\.46, vs 383\.3\); rideris/);
  assert.match(userRecords, /^Next after: 0:0:1797256787670/m);

  const records = await getRecords(client, { leaderboard: "40l_global", limit: 1 });
  assert.match(calls[1].url, /\/api\/records\/40l_global\?/);
  assert.match(records, /^Records: 40l_global — showing 2 entries/);
  assert.match(records, /1\. kwikscoper \(AE\) ★ \| 40l \| PB \| time 13\.76s/);
  assert.match(records, /2\. league \| match: turtle/);

  const { client: emptyClient } = makeClient(() => jsonResponse({ success: true, data: { entries: [] } }));
  const emptyRecords = await getRecords(emptyClient, { leaderboard: "blitz_country_US" });
  assert.match(emptyRecords, /No records returned\./);
  const emptyUserRecords = await getUserRecords(emptyClient, "turtle", { gamemode: "blitz" });
  assert.match(emptyUserRecords, /No records found\./);
});

test("gets news from all streams and one stream", async () => {
  const { client, calls } = makeClient(() => jsonResponse(newsFixture));
  const all = await getNews(client, { limit: 2 });
  assert.match(calls[0].url, /\/api\/news\/\?/);
  assert.match(calls[0].url, /limit=2/);
  assert.match(all, /^Latest news \(all streams\): 2 items/);
  assert.match(all, /1\. \[2026-12-15T05:18:34\.496Z\] personalbest \(user_6af27f02\) — poiname \| 40l \| result 116,483\.33 \| replay cef018bd4c33/);
  assert.match(all, /2\. .* rankup .* imlostinwalmart \| rank c/);

  const global = await getNews(client, { stream: "global", limit: 1 });
  assert.match(calls[1].url, /\/api\/news\/global\?/);
  assert.match(global, /^News for global: 2 items/);

  const { client: emptyClient } = makeClient(() => jsonResponse({ success: true, data: { news: [] } }));
  const empty = await getNews(emptyClient);
  assert.match(empty, /^Latest news \(all streams\): 0 items/);
  assert.match(empty, /No news items returned\./);
});

test("gets achievements with paging and unawarded entries", async () => {
  const { client, calls } = makeClient(() => jsonResponse({ success: true, data: achievementsFixture, cache: cacheMeta }));
  const output = await getAchievements(client, "turtle", { limit: 2, offset: 0 });
  assert.equal(calls[0].url, "https://ch.tetr.io/api/users/turtle/summaries/achievements");
  assert.match(output, /^Achievements for turtle: 2 total \(showing 2 from offset 0\)/);
  assert.match(output, /1\. Stacker \(general\) — pieces placed \| value 5,542,715 \| rank 5 \| #335 of 728248 \| updated 2026-12-14T13:59:47\.658Z/);
  assert.match(output, /Greater than the sum of its parts\?/);
  assert.match(output, /2\. Secret \(misc\) — hidden thing \| not achieved \| progress 0\.5/);

  const paged = await getAchievements(client, "turtle", { limit: 1, offset: 1 });
  assert.match(paged, /^Achievements for turtle: 2 total \(showing 1 from offset 1\)/);
  assert.match(paged, /2\. Secret \(misc\)/);
  assert.doesNotMatch(paged, /Stacker/);
});

test("honors cache.cached_until and falls back to default cache TTL", async () => {
  let now = 1_000;
  let requests = 0;
  const client = new TetrioClient({
    now: () => now,
    minIntervalMs: 0,
    fetchFn: async () => {
      requests += 1;
      return jsonResponse({ success: true, data: userFixture.data, cache: { cached_at: 1_000, cached_until: 2_500 } });
    },
  });
  await getUser(client, "turtle");
  await getUser(client, "turtle");
  assert.equal(requests, 1);
  now = 2_499;
  await getUser(client, "turtle");
  assert.equal(requests, 1);
  now = 2_500;
  await getUser(client, "turtle");
  assert.equal(requests, 2);

  let fallbackRequests = 0;
  const fallbackClient = new TetrioClient({
    now: () => 5_000,
    minIntervalMs: 0,
    defaultCacheTtlMs: 400,
    fetchFn: async () => {
      fallbackRequests += 1;
      return jsonResponse({ success: true, data: userFixture.data });
    },
  });
  await getUser(fallbackClient, "turtle");
  await getUser(fallbackClient, "turtle");
  assert.equal(fallbackRequests, 1);
});

test("maps errors, retries 429 once, and handles bad JSON and timeouts", async () => {
  let attempts = 0;
  const sleeps = [];
  const { client: retryClient } = makeClient(
    () => {
      attempts += 1;
      if (attempts === 1) return jsonResponse({ success: false, error: { msg: "Too fast" } }, 429);
      return jsonResponse(userFixture);
    },
    { sleep: async (ms) => { sleeps.push(ms); } },
  );
  const output = await getUser(retryClient, "turtle");
  assert.match(output, /User: turtle/);
  assert.equal(attempts, 2);
  assert.deepEqual(sleeps, [1000]);

  const { client: notFound } = makeClient(() =>
    jsonResponse({ success: false, error: { msg: "No such user! | Either you mistyped something, or the account no longer exists." } }, 404),
  );
  await assert.rejects(
    () => getUser(notFound, "nope"),
    (error) => error instanceof TetrioError && /TETR.IO resource not found \(HTTP 404\): No such user! \| Either/.test(error.message) && error.status === 404,
  );

  const { client: invalid } = makeClient(() => jsonResponse({ success: false, error: { msg: "The params field 'query' must contain two colons." } }, 422));
  await assert.rejects(() => getUser(invalid, "turtle"), /TETR.IO rejected the request \(HTTP 422\): The params field 'query' must contain two colons\./);

  const { client: softError } = makeClient(() => jsonResponse({ success: false, error: { msg: "Soft failure" } }));
  await assert.rejects(() => getUser(softError, "turtle"), /Soft failure/);

  let failingAttempts = 0;
  const { client: failing } = makeClient(() => {
    failingAttempts += 1;
    return jsonResponse({ message: "Down" }, 503);
  });
  await assert.rejects(() => getUser(failing, "turtle"), /TETR.IO server error \(HTTP 503\)/);
  assert.equal(failingAttempts, 2);

  const { client: badJson } = makeClient(() => new Response("not json", { status: 200 }));
  await assert.rejects(() => getUser(badJson, "turtle"), /not valid JSON/);

  const { client: offline } = makeClient(() => {
    throw new Error("socket closed");
  });
  await assert.rejects(() => getUser(offline, "turtle"), /Could not reach TETR\.IO: socket closed/);

  const timeoutClient = new TetrioClient({
    minIntervalMs: 0,
    timeoutMs: 15,
    fetchFn: (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      }),
  });
  await assert.rejects(() => getUser(timeoutClient, "turtle"), /timed out after 15ms/);
});

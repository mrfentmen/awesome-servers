import test from "node:test";
import assert from "node:assert/strict";
import {
  EnkaClient,
  EnkaError,
  getCharacterBuilds,
  getPlayerInfo,
  getShowcase,
  listCharacters,
  summarizeBuild,
} from "../dist/api.js";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function makeClient(handler, options = {}) {
  const calls = [];
  const client = new EnkaClient({
    minIntervalMs: 0,
    timeoutMs: 500,
    sleep: async () => {},
    fetchFn: async (url, init) => {
      const requestUrl = String(url);
      calls.push({ url: requestUrl, headers: init?.headers });
      return handler(requestUrl, init);
    },
    ...options,
  });
  return { client, calls };
}

const giFixture = {
  uid: "618285856",
  ttl: 60,
  region: "America",
  owner: { username: "Algoinde", hash: "4Wjv2e" },
  playerInfo: {
    nickname: "Algoinde",
    level: 60,
    worldLevel: 9,
    signature: "Hello",
    finishAchievementNum: 1200,
  },
  avatarInfoList: [
    {
      avatarId: 10000021,
      propMap: {
        "4001": { val: "90", ival: "90" },
        "1002": { val: "6", ival: "6" },
      },
      skillLevelMap: { "10021": 10, "10022": 9, "10023": 10 },
      fetterInfo: { expLevel: 10 },
      equipList: [
        {
          itemId: 15501,
          weapon: { level: 90, promoteLevel: 6, affixMap: { "115501": 1 } },
          flat: { itemType: "ITEM_WEAPON", rankLevel: 5 },
        },
        {
          itemId: 82543,
          reliquary: { level: 20, mainPropId: 1, appendPropIdList: [] },
          flat: { itemType: "ITEM_RELIQUARY", equipType: "EQUIP_BRACER", rankLevel: 5, setId: 15001 },
        },
        {
          itemId: 81553,
          reliquary: { level: 16, mainPropId: 2, appendPropIdList: [] },
          flat: { itemType: "ITEM_RELIQUARY", equipType: "EQUIP_SHOES", rankLevel: 5, setId: 15001 },
        },
      ],
    },
    {
      avatarId: 10000022,
      propMap: { "4001": { val: "80" }, "1002": { val: "5" } },
      skillLevelMap: { "10024": 8 },
      equipList: [],
    },
  ],
};

const hsrFixture = {
  uid: "800069903",
  ttl: 30,
  region: "ASIA",
  detailInfo: {
    nickname: "Tester",
    level: 70,
    worldLevel: 6,
    platform: "PC",
    friendCount: 12,
    recordInfo: { achievementCount: 300, avatarCount: 20 },
    avatarDetailList: [
      {
        avatarId: 1407,
        level: 80,
        promotion: 6,
        rank: 2,
        skillTreeList: [
          { pointId: 1407002, level: 10 },
          { pointId: 1407001, level: 6 },
        ],
        equipment: { tid: 23040, level: 80, rank: 1, promotion: 6 },
        relicList: [
          {
            tid: 61241,
            type: 1,
            level: 15,
            _flat: { setID: 124, setName: "16325994846712718880" },
          },
        ],
      },
    ],
  },
};

const zzzFixture = {
  uid: "1316621282",
  ttl: 60,
  region: "Asia",
  PlayerInfo: {
    SocialDetail: {
      Desc: "Agent main",
      ProfileDetail: { Nickname: "Ray", Level: 23, Uid: 1316621282 },
    },
    ShowcaseDetail: {
      AvatarList: [
        {
          Id: 1061,
          Level: 30,
          PromotionLevel: 3,
          TalentLevel: 2,
          Weapon: { Id: 12001, Level: 0, BreakLevel: 0, UpgradeLevel: 1 },
          SkillLevelList: [
            { Index: 1, Level: 2 },
            { Index: 0, Level: 1 },
          ],
          EquippedList: [{ Slot: 3, Equipment: { Id: 31223, Level: 0 } }],
        },
      ],
    },
  },
};

test("validates UID and game input before any fetch", async () => {
  const { client, calls } = makeClient(() => jsonResponse(giFixture));
  await assert.rejects(() => getPlayerInfo(client, "abc", "genshin"), /UID must be 5 to 15 digits/);
  await assert.rejects(() => getPlayerInfo(client, "1234", "genshin"), /UID must be 5 to 15 digits/);
  await assert.rejects(() => getPlayerInfo(client, "618285856", "unknown"), /Unknown game/);
  assert.equal(calls.length, 0);
});

test("formats Genshin player info from the info endpoint with custom User-Agent", async () => {
  const { client, calls } = makeClient(() => jsonResponse(giFixture));
  const output = await getPlayerInfo(client, "618285856", "genshin");
  assert.match(output, /^Game: Genshin Impact/m);
  assert.match(output, /^UID: 618285856/m);
  assert.match(output, /^Nickname: Algoinde/m);
  assert.match(output, /^Level: 60/m);
  assert.match(output, /^World level: 9/m);
  assert.match(output, /^Achievements: 1200/m);
  assert.match(output, /^Region: America/m);
  assert.match(output, /^Enka profile: Algoinde \(4Wjv2e\)/m);
  assert.match(output, /^Cache TTL: 60s/m);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://enka.network/api/uid/618285856/?info");
  assert.match(calls[0].headers["User-Agent"], /^enka-mcp\/1\.0\.1 /);
  assert.equal(calls[0].headers.Accept, "application/json");
});

test("formats Genshin showcase, character list, and builds", async () => {
  const { client, calls } = makeClient(() => jsonResponse(giFixture));
  const showcase = await getShowcase(client, "618285856", "genshin");
  assert.equal(calls[0].url, "https://enka.network/api/uid/618285856/");
  assert.match(showcase, /Showcase \(2\):/);
  assert.match(showcase, /1\. Character 10000021 — Lv 90 \(ascension\/promotion 6\) — 2 gear, weapon included/);
  const characters = await listCharacters(client, "618285856", "genshin");
  assert.match(characters, /Characters \(2\):/);
  assert.match(characters, /1\. 10000021 — Lv 90/);
  assert.match(characters, /2\. 10000022 — Lv 80/);
  const builds = await getCharacterBuilds(client, "618285856", "genshin");
  assert.match(builds, /Builds \(2\):/);
  assert.match(builds, /Character: 10000021/);
  assert.match(builds, /Gear \(2\):/);
  assert.equal(calls.length, 1);
});

test("summarizes one Genshin build and validates avatar_id", async () => {
  const { client } = makeClient(() => jsonResponse(giFixture));
  const summary = await summarizeBuild(client, "618285856", "genshin");
  assert.match(summary, /Character: 10000021/);
  assert.match(summary, /Ascension\/Promotion: 6/);
  assert.match(summary, /Friendship: 10/);
  assert.match(summary, /Skill levels: 10\/9\/10/);
  assert.match(summary, /Weapon: item 15501, Lv 90, promote 6, affix 115501=1/);
  assert.match(summary, /slot=EQUIP_BRACER, item=82543, Lv=20, rank=5, set=15001/);
  const second = await summarizeBuild(client, "618285856", "genshin", 10000022);
  assert.match(second, /Character: 10000022/);
  assert.match(second, /Weapon: none/);
  assert.match(second, /Gear: none/);
  await assert.rejects(
    () => summarizeBuild(client, "618285856", "genshin", 999),
    /not in the showcase\. Available IDs: 10000021, 10000022/,
  );
  await assert.rejects(() => summarizeBuild(client, "618285856", "genshin", "abc"), /avatar_id must be digits only/);
});

test("formats Honkai: Star Rail player info and build details", async () => {
  const { client, calls } = makeClient(() => jsonResponse(hsrFixture));
  const info = await getPlayerInfo(client, "800069903", "hsr");
  assert.equal(calls[0].url, "https://enka.network/api/hsr/uid/800069903/?info");
  assert.match(info, /Game: Honkai: Star Rail/);
  assert.match(info, /Nickname: Tester/);
  assert.match(info, /Level: 70/);
  assert.match(info, /World level: 6/);
  assert.match(info, /Platform: PC/);
  assert.match(info, /Friends: 12/);
  assert.match(info, /Achievements: 300/);
  assert.match(info, /Region: ASIA/);
  const summary = await summarizeBuild(client, "800069903", "hsr");
  assert.match(summary, /Character: 1407/);
  assert.match(summary, /Eidolon\/Mindscape: 2/);
  assert.match(summary, /Skill levels: 6\/10/);
  assert.match(summary, /Weapon: item 23040, Lv 80, promote 6, rank 1/);
  assert.match(summary, /slot=1, item=61241, Lv=15, set=124/);
});

test("formats Zenless Zone Zero player info and build details", async () => {
  const { client, calls } = makeClient(() => jsonResponse(zzzFixture));
  const info = await getPlayerInfo(client, "1316621282", "zzz");
  assert.equal(calls[0].url, "https://enka.network/api/zzz/uid/1316621282/?info");
  assert.match(info, /Game: Zenless Zone Zero/);
  assert.match(info, /Nickname: Ray/);
  assert.match(info, /Level: 23/);
  assert.match(info, /Signature: Agent main/);
  assert.match(info, /Region: Asia/);
  const showcase = await getShowcase(client, "1316621282", "zzz");
  assert.match(showcase, /1\. Character 1061 — Lv 30 \(ascension\/promotion 3\) — 1 gear, weapon included/);
  const summary = await summarizeBuild(client, "1316621282", "zzz");
  assert.match(summary, /Character: 1061/);
  assert.match(summary, /Eidolon\/Mindscape: 2/);
  assert.match(summary, /Skill levels: 1\/2/);
  assert.match(summary, /Weapon: item 12001, Lv 0, break 0, upgrade 1/);
  assert.match(summary, /slot=3, item=31223, Lv=0/);
});

test("reports private or empty showcases without inventing builds", async () => {
  const { client } = makeClient(() =>
    jsonResponse({
      uid: "618285856",
      ttl: 60,
      playerInfo: { nickname: "Hidden", level: 5 },
      profileUnavailable: true,
    }),
  );
  const info = await getPlayerInfo(client, "618285856", "genshin");
  assert.match(info, /Profile unavailable: true/);
  const showcase = await getShowcase(client, "618285856", "genshin");
  assert.match(showcase, /No showcase characters returned\. The showcase is private or empty\./);
  const characters = await listCharacters(client, "618285856", "genshin");
  assert.match(characters, /No showcase characters available\./);
  const builds = await getCharacterBuilds(client, "618285856", "genshin");
  assert.match(builds, /No showcase characters available\./);
  await assert.rejects(
    () => summarizeBuild(client, "618285856", "genshin"),
    /No showcase characters available for this player/,
  );
});

test("maps Enka HTTP errors to clear messages", async () => {
  const cases = [
    [400, { code: "wrong_uid", message: "The UID is not valid for this game." }, /Enka rejected the UID for Genshin Impact \(HTTP 400, wrong_uid\)/],
    [404, { code: "not_found", message: "Player not found." }, /Player not found for Genshin Impact \(HTTP 404, not_found\)/],
    [404, { code: "profile_unavailable", message: "Profile unavailable." }, /profile is unavailable.*HTTP 404, profile_unavailable/],
    [424, { message: "Maintenance" }, /maintenance.*HTTP 424/],
    [429, { message: "Too many requests" }, /rate limit reached \(HTTP 429\)/],
    [503, { message: "Down" }, /Enka server error \(HTTP 503\)/],
  ];
  for (const [status, body, pattern] of cases) {
    const { client } = makeClient(() => jsonResponse(body, status));
    await assert.rejects(
      () => getPlayerInfo(client, "618285856", "genshin"),
      (error) => error instanceof EnkaError && pattern.test(error.message) && error.status === status,
    );
  }
});

test("handles invalid JSON, network failure, and timeouts", async () => {
  const invalid = makeClient(() => new Response("not json", { status: 200 })).client;
  await assert.rejects(() => getPlayerInfo(invalid, "618285856", "genshin"), /not valid JSON/);

  const offline = makeClient(() => {
    throw new Error("socket closed");
  }).client;
  await assert.rejects(() => getPlayerInfo(offline, "618285856", "genshin"), /Could not reach Enka: socket closed/);

  const timeout = new EnkaClient({
    minIntervalMs: 0,
    timeoutMs: 15,
    fetchFn: (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      }),
  });
  await assert.rejects(() => getPlayerInfo(timeout, "618285856", "genshin"), /timed out after 15ms/);
});

test("caches responses for the TTL returned by Enka", async () => {
  let now = 1_000;
  let requests = 0;
  const client = new EnkaClient({
    now: () => now,
    minIntervalMs: 0,
    sleep: async () => {},
    fetchFn: async () => {
      requests += 1;
      return jsonResponse(giFixture);
    },
  });
  await getShowcase(client, "618285856", "genshin");
  await getShowcase(client, "618285856", "genshin");
  assert.equal(requests, 1);
  await getPlayerInfo(client, "618285856", "genshin");
  assert.equal(requests, 2);
  now += 60_001;
  await getShowcase(client, "618285856", "genshin");
  assert.equal(requests, 3);
});

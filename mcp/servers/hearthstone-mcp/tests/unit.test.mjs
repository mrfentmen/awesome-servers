import test from "node:test";
import assert from "node:assert/strict";
import {
  HearthstoneClient,
  HearthstoneError,
  getCard,
  getCardsByClass,
  getCardsBySet,
  listClasses,
  listKeywords,
  listSets,
  searchCards,
} from "../dist/api.js";

const DATA_URL = "https://api.hearthstonejson.com/v1/latest/enUS/cards.collectible.json";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function makeClient(handler, options = {}) {
  const calls = [];
  const client = new HearthstoneClient({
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

const cardsFixture = [
  {
    artist: "Ralph Horsley",
    cardClass: "MAGE",
    collectible: true,
    cost: 4,
    dbfId: 69501,
    flavor: "This spell is useful for burning things.",
    id: "CORE_CS2_029",
    name: "Fireball",
    rarity: "COMMON",
    set: "CORE",
    spellSchool: "FIRE",
    text: "Deal $6 damage.",
    type: "SPELL",
  },
  {
    cardClass: "MAGE",
    cost: 4,
    dbfId: 31524,
    id: "LEGACY_CS2_029",
    name: "Fireball",
    rarity: "COMMON",
    set: "LEGACY",
    text: "Deal $6 damage.",
    type: "SPELL",
  },
  {
    cardClass: "SHAMAN",
    cost: 6,
    dbfId: 1986,
    id: "EX1_565",
    name: "Fire Elemental",
    attack: 6,
    health: 5,
    rarity: "EPIC",
    set: "EXPERT1",
    text: "<b>Battlecry:</b> Deal 3 damage.",
    type: "MINION",
    mechanics: ["BATTLECRY"],
    race: "ELEMENTAL",
  },
  {
    cardClass: "PALADIN",
    cost: 8,
    dbfId: 581,
    elite: true,
    id: "EX1_383",
    name: "Tirion Fordring",
    attack: 6,
    health: 6,
    rarity: "LEGENDARY",
    set: "EXPERT1",
    text: "<b>Divine Shield</b>, <b>Taunt</b>",
    type: "MINION",
    mechanics: ["DIVINE_SHIELD", "TAUNT"],
  },
  {
    classes: ["MAGE", "ROGUE"],
    cost: 3,
    dbfId: 90001,
    id: "DUAL_1",
    name: "Dual Card",
    rarity: "RARE",
    set: "CORE",
    text: "Dual text.",
    type: "SPELL",
  },
];

test("validates inputs before any fetch", async () => {
  const { client, calls } = makeClient(() => jsonResponse(cardsFixture));
  await assert.rejects(() => searchCards(client, { query: " " }), /query must be 1 to 100 characters/);
  await assert.rejects(() => searchCards(client, { text: " " }), /text must be 1 to 100 characters/);
  await assert.rejects(() => searchCards(client, { set: " " }), /set must be 1 to 100 characters/);
  await assert.rejects(() => searchCards(client, { limit: 0 }), /limit must be an integer from 1 to 500/);
  await assert.rejects(() => searchCards(client, { offset: -1 }), /offset must be a non-negative integer/);
  await assert.rejects(() => getCard(client, { nameOrId: " " }), /nameOrId must be 1 to 100 characters/);
  await assert.rejects(() => getCardsByClass(client, { cardClass: " " }), /cardClass must be 1 to 100 characters/);
  await assert.rejects(() => getCardsBySet(client, { set: "" }), /set must be 1 to 100 characters/);
  assert.equal(calls.length, 0);
});

test("searches cards with name, text, class, set, rarity, type, mechanic, and paging", async () => {
  const { client, calls } = makeClient(() => jsonResponse(cardsFixture));
  const fireball = await searchCards(client, { query: "fireball" });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, DATA_URL);
  assert.match(calls[0].headers["User-Agent"], /^hearthstone-mcp\/1\.0\.0 /);
  assert.match(fireball, /^Cards: 2 total \(showing 2, limit 25, offset 0, query "fireball"\)/);
  assert.match(
    fireball,
    /1\. Fireball \(cost 4\) \| SPELL \| MAGE \| CORE \| COMMON \| id CORE_CS2_029 \| Deal \$6 damage\./,
  );
  assert.match(
    fireball,
    /2\. Fireball \(cost 4\) \| SPELL \| MAGE \| LEGACY \| COMMON \| id LEGACY_CS2_029 \| Deal \$6 damage\./,
  );

  assert.match(await searchCards(client, { query: "fire" }), /^Cards: 3 total/);
  assert.match(await searchCards(client, { text: "damage" }), /^Cards: 3 total/);
  const mage = await searchCards(client, { cardClass: "mage" });
  assert.match(mage, /^Cards: 3 total \(showing 3, limit 25, offset 0, class MAGE\)/);
  assert.match(mage, /Dual Card/);
  const core = await searchCards(client, { set: "core" });
  assert.match(core, /^Cards: 2 total/);
  const legendary = await searchCards(client, { rarity: "legendary" });
  assert.match(legendary, /1\. Tirion Fordring \(cost 8\) \| 6\/6 \| MINION \| PALADIN \| EXPERT1 \| LEGENDARY/);
  const minions = await searchCards(client, { type: "minion" });
  assert.match(minions, /^Cards: 2 total/);
  const taunt = await searchCards(client, { mechanic: "taunt" });
  assert.match(taunt, /^Cards: 1 total \(showing 1, limit 25, offset 0, mechanic TAUNT\)/);

  const paged = await searchCards(client, { limit: 2, offset: 0 });
  assert.match(paged, /^Cards: 5 total \(showing 2, limit 2, offset 0\)/);
  assert.match(paged, /\.\.\. 3 more\. Raise limit or add offset\./);

  const none = await searchCards(client, { query: "zzz" });
  assert.match(none, /No cards matched\./);

  await assert.rejects(() => searchCards(client, { set: "NOPE" }), /Unknown set "NOPE"\. Use list_sets/);
  await assert.rejects(() => searchCards(client, { cardClass: "NOPE" }), /Unknown class "NOPE"\. Use list_classes/);
  await assert.rejects(() => searchCards(client, { rarity: "MYTHIC" }), /Unknown rarity "MYTHIC"\. Valid rarities/);
  await assert.rejects(() => searchCards(client, { type: "ARTIFACT" }), /Unknown type "ARTIFACT"\. Valid types/);
  await assert.rejects(() => searchCards(client, { mechanic: "FLYING" }), /Unknown mechanic "FLYING"\. Use list_keywords/);
});

test("gets card details by ID, exact name, unique partial, and lists duplicates", async () => {
  const { client } = makeClient(() => jsonResponse(cardsFixture));
  const details = await getCard(client, { nameOrId: "core_cs2_029" });
  assert.match(details, /^Card: Fireball$/m);
  assert.match(details, /^ID: CORE_CS2_029$/m);
  assert.match(details, /^Class: MAGE \| Type: SPELL \| Set: CORE \| Rarity: COMMON$/m);
  assert.match(details, /^Cost: 4 \| Spell school: FIRE$/m);
  assert.match(details, /^Text: Deal \$6 damage\.$/m);
  assert.match(details, /^Flavor: This spell is useful for burning things\.$/m);
  assert.match(details, /^Artist: Ralph Horsley$/m);
  assert.match(details, /^dbfId: 69501$/m);

  const named = await getCard(client, { nameOrId: "Fireball" });
  assert.match(named, /^Cards named "Fireball": 2$/m);
  assert.match(named, /^1\. Fireball \(cost 4\) \| SPELL \| MAGE \| CORE/m);
  assert.match(named, /Use the card ID for a specific printing\./);

  const tirion = await getCard(client, { nameOrId: "tirion" });
  assert.match(tirion, /^Card: Tirion Fordring$/m);
  assert.match(tirion, /^Attack: 6 \| Health: 6$/m);
  assert.match(tirion, /^Mechanics: DIVINE_SHIELD, TAUNT$/m);
  assert.match(tirion, /^Flags: Elite$/m);

  const partial = await getCard(client, { nameOrId: "fire" });
  assert.match(partial, /^Cards matching "fire": 3$/m);
  assert.match(partial, /Use a more exact name or card ID\./);

  const missing = await getCard(client, { nameOrId: "zzz" });
  assert.equal(missing, 'No card found matching "zzz".');
});

test("lists sets, classes, and keywords with counts", async () => {
  const { client, calls } = makeClient(() => jsonResponse(cardsFixture));
  const sets = await listSets(client);
  assert.equal(calls.length, 1);
  assert.match(sets, /^Sets: 3$/m);
  assert.match(sets, /^1\. CORE — 2 cards$/m);
  assert.match(sets, /^2\. EXPERT1 — 2 cards$/m);
  assert.match(sets, /^3\. LEGACY — 1 card$/m);

  const classes = await listClasses(client);
  assert.match(classes, /^Classes: 4$/m);
  assert.match(classes, /^1\. MAGE — 3 cards$/m);
  assert.match(classes, /^2\. PALADIN — 1 card$/m);
  assert.match(classes, /^3\. ROGUE — 1 card$/m);
  assert.match(classes, /^4\. SHAMAN — 1 card$/m);

  const keywords = await listKeywords(client);
  assert.match(keywords, /^Keywords: 3$/m);
  assert.match(keywords, /^1\. BATTLECRY — 1 card$/m);
  assert.match(keywords, /^2\. DIVINE_SHIELD — 1 card$/m);
  assert.match(keywords, /^3\. TAUNT — 1 card$/m);
});

test("gets cards by class and by set with paging and filters", async () => {
  const { client } = makeClient(() => jsonResponse(cardsFixture));
  const rogue = await getCardsByClass(client, { cardClass: "rogue" });
  assert.match(rogue, /^Cards for class ROGUE: 1 total \(showing 1, limit 25, offset 0\)/);
  assert.match(rogue, /1\. Dual Card \(cost 3\) \| SPELL \| MAGE\/ROGUE \| CORE \| RARE \| id DUAL_1 \| Dual text\./);

  const mage = await getCardsByClass(client, { cardClass: "MAGE", limit: 2, offset: 1 });
  assert.match(mage, /^Cards for class MAGE: 3 total \(showing 2, limit 2, offset 1\)/);
  assert.doesNotMatch(mage, /Dual Card/);
  assert.match(mage, /Fireball/);

  const core = await getCardsBySet(client, { set: "core" });
  assert.match(core, /^Cards in set CORE: 2 total \(showing 2, limit 25, offset 0\)/);
  assert.match(core, /1\. Dual Card/);
  assert.match(core, /2\. Fireball \(cost 4\) \| SPELL \| MAGE \| CORE/);

  const coreMage = await getCardsBySet(client, { set: "CORE", cardClass: "mage" });
  assert.match(coreMage, /^Cards in set CORE for class MAGE: 2 total/);

  const paged = await getCardsBySet(client, { set: "CORE", limit: 1, offset: 1 });
  assert.match(paged, /^Cards in set CORE: 2 total \(showing 1, limit 1, offset 1\)/);
  assert.match(paged, /1\. Fireball/);
  assert.doesNotMatch(paged, /Dual Card/);

  await assert.rejects(() => getCardsBySet(client, { set: "NOPE" }), /Unknown set "NOPE"\. Use list_sets/);
  await assert.rejects(() => getCardsBySet(client, { set: "CORE", cardClass: "NOPE" }), /Unknown class "NOPE"\. Use list_classes/);
  await assert.rejects(() => getCardsByClass(client, { cardClass: "NOPE" }), /Unknown class "NOPE"\. Use list_classes/);
});

test("caches the dataset until the TTL expires", async () => {
  let now = 1_000;
  let requests = 0;
  const client = new HearthstoneClient({
    now: () => now,
    defaultCacheTtlMs: 400,
    fetchFn: async () => {
      requests += 1;
      return jsonResponse(cardsFixture);
    },
  });
  await searchCards(client);
  await searchCards(client);
  assert.equal(requests, 1);
  now = 1_399;
  await searchCards(client);
  assert.equal(requests, 1);
  now = 1_400;
  await searchCards(client);
  assert.equal(requests, 2);
});

test("maps errors, retries 429 once, and handles bad JSON, bad payloads, and timeouts", async () => {
  let attempts = 0;
  const sleeps = [];
  const { client: retryClient } = makeClient(
    () => {
      attempts += 1;
      if (attempts === 1) return new Response("slow down", { status: 429 });
      return jsonResponse(cardsFixture);
    },
    { sleep: async (ms) => { sleeps.push(ms); } },
  );
  const output = await searchCards(retryClient, { query: "fireball" });
  assert.match(output, /Fireball/);
  assert.equal(attempts, 2);
  assert.deepEqual(sleeps, [1500]);

  const { client: notFound } = makeClient(() => new Response("missing", { status: 404 }));
  await assert.rejects(
    () => searchCards(notFound),
    (error) => error instanceof HearthstoneError && /HTTP 404/.test(error.message) && error.status === 404,
  );

  let failingAttempts = 0;
  const { client: failing } = makeClient(() => {
    failingAttempts += 1;
    return new Response("down", { status: 503 });
  });
  await assert.rejects(() => searchCards(failing), /server error \(HTTP 503\)/);
  assert.equal(failingAttempts, 2);

  const { client: badJson } = makeClient(() => new Response("not json", { status: 200 }));
  await assert.rejects(() => searchCards(badJson), /not valid JSON/);

  const { client: notArray } = makeClient(() => jsonResponse({ cards: [] }));
  await assert.rejects(() => searchCards(notArray), /unexpected dataset format/);

  const { client: empty } = makeClient(() => jsonResponse([]));
  await assert.rejects(() => searchCards(empty), /empty dataset/);

  const { client: offline } = makeClient(() => {
    throw new Error("socket closed");
  });
  await assert.rejects(() => searchCards(offline), /Could not reach HearthstoneJSON: socket closed/);

  const timeoutClient = new HearthstoneClient({
    timeoutMs: 15,
    fetchFn: (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      }),
  });
  await assert.rejects(() => searchCards(timeoutClient), /timed out after 15ms/);
});

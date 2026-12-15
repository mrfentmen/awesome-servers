import test from "node:test";
import assert from "node:assert/strict";
import {
  GameIconsClient,
  GameIconsError,
  buildAttribution,
  downloadPng,
  downloadSvg,
  getIcon,
  listCategories,
  searchIcons,
} from "../dist/api.js";

const INDEX_URL = "https://data.jsdelivr.com/v1/package/gh/game-icons/icons@master";
const SITE_URL = "https://game-icons.net/";
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);

const indexFixture = {
  files: [
    {
      type: "directory",
      name: "andymeneely",
      files: [
        { type: "file", name: "police-badge.svg", size: 1466, hash: "a" },
        { type: "file", name: "riposte.svg", size: 289, hash: "b" },
      ],
    },
    {
      type: "directory",
      name: "lorc",
      files: [
        { type: "file", name: "angel-wings.svg", size: 2254, hash: "c" },
        { type: "file", name: "anvil.svg", size: 500, hash: "d" },
      ],
    },
    {
      type: "directory",
      name: "skoll",
      files: [{ type: "file", name: "anvil.svg", size: 510, hash: "e" }],
    },
    {
      type: "directory",
      name: "badges",
      files: [{ type: "file", name: "shield.svg", size: 400, hash: "f" }],
    },
    {
      type: "directory",
      name: "delapouite",
      files: [{ type: "file", name: "female-vampire.svg", size: 600, hash: "g" }],
    },
    { type: "file", name: "license.txt" },
  ],
};

const homepageFixture =
  '<html><body><a href="/tags/weapon.html">Weapon</a><a href="/tags/animal.html">Animal</a><a href="/tags/animal.html">Animal</a></body></html>';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function makeClient(handler, options = {}) {
  const calls = [];
  const client = new GameIconsClient({
    minIntervalMs: 0,
    timeoutMs: 500,
    sleep: async () => {},
    fetchFn: async (url, init) => {
      calls.push({ url: String(url), headers: init?.headers });
      return handler(String(url), init);
    },
    ...options,
  });
  return { client, calls };
}

function defaultHandler(url) {
  if (url === INDEX_URL) return jsonResponse(indexFixture);
  if (url === SITE_URL) return new Response(homepageFixture, { status: 200, headers: { "content-type": "text/html" } });
  if (url.endsWith(".svg")) {
    return new Response('<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>', {
      status: 200,
      headers: { "content-type": "image/svg+xml" },
    });
  }
  if (url.endsWith(".png")) {
    return new Response(PNG_BYTES, { status: 200, headers: { "content-type": "image/png" } });
  }
  return new Response("not found", { status: 404 });
}

test("validates search inputs before any fetch", async () => {
  const { client, calls } = makeClient(defaultHandler);
  await assert.rejects(() => searchIcons(client, {}), /Provide query or author/);
  await assert.rejects(() => searchIcons(client, { query: "shield", limit: 0 }), /limit must be an integer from 1 to 50/);
  await assert.rejects(() => searchIcons(client, { query: "shield", limit: 51 }), /limit must be an integer from 1 to 50/);
  await assert.rejects(() => searchIcons(client, { query: "shield", offset: -1 }), /offset must be a non-negative integer/);
  await assert.rejects(() => searchIcons(client, { query: "bad_underscore" }), /query may only contain/);
  await assert.rejects(() => searchIcons(client, { query: "x".repeat(101) }), /query must be at most 100/);
  await assert.rejects(() => searchIcons(client, { author: "bad author" }), /Invalid author/);
  assert.equal(calls.length, 0);
});

test("searches icons with scoring, author filter, paging, and User-Agent", async () => {
  const { client, calls } = makeClient(defaultHandler);
  const output = await searchIcons(client, { query: "police badge", limit: 5, offset: 0 });
  assert.equal(calls[0].url, INDEX_URL);
  assert.match(calls[0].headers["User-Agent"], /^game-icons-mcp\/1\.0\.0 /);
  assert.match(output, /^Icons: 1 total \(showing 1 from offset 0\)/);
  assert.match(output, /1\. Police badge \(andymeneely\/police-badge\) — 1\.4 KB/);
  assert.match(output, /License: CC BY 3\.0\. Credit each icon: "Icons made by \{author\}"/);

  const anvil = await searchIcons(client, { query: "anvil" });
  assert.match(anvil, /^Icons: 2 total/);
  assert.match(anvil, /1\. Anvil \(lorc\/anvil\)/);
  assert.match(anvil, /2\. Anvil \(skoll\/anvil\)/);

  const byAuthor = await searchIcons(client, { author: "lorc" });
  assert.match(byAuthor, /^Icons: 2 total/);
  assert.match(byAuthor, /1\. Angel wings \(lorc\/angel-wings\)/);
  assert.match(byAuthor, /2\. Anvil \(lorc\/anvil\)/);

  const paged = await searchIcons(client, { author: "lorc", limit: 1, offset: 1 });
  assert.match(paged, /^Icons: 2 total \(showing 1 from offset 1\)/);
  assert.match(paged, /2\. Anvil \(lorc\/anvil\)/);

  await assert.rejects(() => searchIcons(client, { author: "nobody" }), /Unknown author "nobody"/);
  await assert.rejects(() => searchIcons(client, { author: "badges" }), /Unknown author "badges"/);
  const none = await searchIcons(client, { query: "unicorn" });
  const skipped = await searchIcons(client, { query: "shield" });
  assert.match(skipped, /^Icons: 0 total/);
  assert.match(none, /^Icons: 0 total/);
  assert.match(none, /No icons matched that search\./);
  assert.equal(calls.length, 1);
});

test("caches the icon index until TTL expiry", async () => {
  let now = 1_000;
  let indexCalls = 0;
  const { client } = makeClient(
    (url) => {
      if (url === INDEX_URL) indexCalls += 1;
      return defaultHandler(url);
    },
    { now: () => now, indexTtlMs: 500 },
  );
  await searchIcons(client, { query: "police" });
  await searchIcons(client, { query: "shield" });
  assert.equal(indexCalls, 1);
  now += 501;
  await searchIcons(client, { query: "police" });
  assert.equal(indexCalls, 2);
});

test("gets icon details and resolves unique or ambiguous slugs", async () => {
  const { client, calls } = makeClient(defaultHandler);
  const output = await getIcon(client, "Police-Badge");
  assert.match(output, /^Icon: Police badge/m);
  assert.match(output, /^Slug: police-badge/m);
  assert.match(output, /^Author: andymeneely/m);
  assert.match(output, /^Credit: Icons made by andymeneely/m);
  assert.match(output, /^License: CC BY 3\.0 \(https:\/\/creativecommons\.org\/licenses\/by\/3\.0\/\)/m);
  assert.match(output, /^Page: https:\/\/game-icons\.net\/1x1\/andymeneely\/police-badge\.html/m);
  assert.match(output, /^SVG: https:\/\/game-icons\.net\/icons\/ffffff\/000000\/1x1\/andymeneely\/police-badge\.svg/m);
  assert.match(output, /^PNG: https:\/\/game-icons\.net\/icons\/ffffff\/000000\/1x1\/andymeneely\/police-badge\.png/m);
  assert.match(output, /^Source SVG: https:\/\/github\.com\/game-icons\/icons\/blob\/master\/andymeneely\/police-badge\.svg/m);
  assert.match(output, /^Repo SVG size: 1\.4 KB/m);
  assert.match(output, /Icons made by andymeneely/);

  await getIcon(client, "andymeneely/riposte");
  await assert.rejects(() => getIcon(client, "anvil"), /exists for multiple authors: lorc, skoll/);
  await assert.rejects(() => getIcon(client, "nope/nope"), /Icon not found: nope\/nope/);
  await assert.rejects(() => getIcon(client, ""), /icon is required/);
  await assert.rejects(() => getIcon(client, "a/b/c"), /Invalid icon/);
  assert.equal(calls.length, 1);
});

test("downloads SVG text with attribution and rejects non-SVG content", async () => {
  const { client, calls } = makeClient(defaultHandler);
  const output = await downloadSvg(client, "andymeneely/police-badge");
  assert.equal(calls[1].url, "https://game-icons.net/icons/ffffff/000000/1x1/andymeneely/police-badge.svg");
  assert.match(calls[1].headers["Accept"], /image\/svg\+xml/);
  assert.match(output, /^Icon: Police badge \(andymeneely\/police-badge\)/m);
  assert.match(output, /^Credit: Icons made by andymeneely/m);
  assert.match(output, /^SVG URL: https:\/\/game-icons\.net\/icons\/ffffff\/000000\/1x1\/andymeneely\/police-badge\.svg/m);
  assert.match(output, /^SVG:\n<svg /m);

  const { client: badClient } = makeClient((url) =>
    url === INDEX_URL
      ? jsonResponse(indexFixture)
      : new Response("<html>error</html>", { status: 200, headers: { "content-type": "text/html" } }),
  );
  await assert.rejects(() => downloadSvg(badClient, "police-badge"), /did not return SVG data/);

  const seen = [];
  const { client: fallbackClient } = makeClient((url) => {
    if (url === INDEX_URL) return jsonResponse(indexFixture);
    seen.push(url);
    if (url.startsWith("https://game-icons.net/")) return new Response("missing", { status: 404 });
    return new Response('<svg xmlns="http://www.w3.org/2000/svg"></svg>', { status: 200 });
  });
  const fallbackOutput = await downloadSvg(fallbackClient, "police-badge");
  assert.deepEqual(seen, [
    "https://game-icons.net/icons/ffffff/000000/1x1/andymeneely/police-badge.svg",
    "https://cdn.jsdelivr.net/gh/game-icons/icons@master/andymeneely/police-badge.svg",
  ]);
  assert.match(fallbackOutput, /^SVG URL: https:\/\/cdn\.jsdelivr\.net\//m);
});

test("downloads PNG bytes with attribution and rejects non-PNG content", async () => {
  const { client, calls } = makeClient(defaultHandler);
  const result = await downloadPng(client, "police-badge");
  assert.equal(calls[1].url, "https://game-icons.net/icons/ffffff/000000/1x1/andymeneely/police-badge.png");
  assert.match(result.text, /^Credit: Icons made by andymeneely/m);
  assert.match(result.text, /^PNG URL: https:\/\/game-icons\.net\/icons\/ffffff\/000000\/1x1\/andymeneely\/police-badge\.png/m);
  assert.match(result.text, /PNG data follows in the image content block/);
  assert.equal(result.base64, Buffer.from(PNG_BYTES).toString("base64"));
  assert.equal(result.url, "https://game-icons.net/icons/ffffff/000000/1x1/andymeneely/police-badge.png");

  const { client: badClient } = makeClient((url) =>
    url === INDEX_URL
      ? jsonResponse(indexFixture)
      : new Response("not png", { status: 200, headers: { "content-type": "image/png" } }),
  );
  await assert.rejects(() => downloadPng(badClient, "police-badge"), /did not return PNG data/);

  const { client: missingClient } = makeClient((url) =>
    url === INDEX_URL ? jsonResponse(indexFixture) : new Response("missing", { status: 404 }),
  );
  await assert.rejects(
    () => downloadPng(missingClient, "police-badge"),
    /PNG not available on game-icons\.net for andymeneely\/police-badge\. Use download_svg instead\./,
  );
});

test("lists tag categories and authors with counts", async () => {
  const { client, calls } = makeClient(defaultHandler);
  const output = await listCategories(client);
  assert.equal(calls[0].url, SITE_URL);
  assert.equal(calls[1].url, INDEX_URL);
  assert.match(output, /^Tag categories on game-icons\.net \(2\):/);
  assert.match(output, /- animal: https:\/\/game-icons\.net\/tags\/animal\.html/);
  assert.match(output, /- weapon: https:\/\/game-icons\.net\/tags\/weapon\.html/);
  assert.match(output, /^Icon authors \(3, from the current GitHub icon index\):/m);
  assert.match(output, /- andymeneely: 2 icons/);
  assert.match(output, /- lorc: 2 icons/);
  assert.match(output, /- skoll: 1 icon/);
  assert.doesNotMatch(output, /- badges:/);
  assert.doesNotMatch(output, /- delapouite:/);
  assert.ok(output.indexOf("- andymeneely:") < output.indexOf("- lorc:"));
  assert.ok(output.indexOf("- lorc:") < output.indexOf("- skoll:"));
});

test("builds grouped attribution text and deduplicates", async () => {
  const { client } = makeClient(defaultHandler);
  const output = await buildAttribution(client, [
    "lorc/angel-wings",
    "police-badge",
    "lorc/angel-wings",
  ]);
  assert.match(output, /^Attribution text \(CC BY 3\.0\):/);
  assert.match(output, /Icons made by andymeneely:\n- Police badge — https:\/\/game-icons\.net\/1x1\/andymeneely\/police-badge\.html/);
  assert.match(output, /Icons made by lorc:\n- Angel wings — https:\/\/game-icons\.net\/1x1\/lorc\/angel-wings\.html/);
  assert.equal(output.match(/Angel wings/g)?.length, 1);
  assert.match(output, /License: Creative Commons Attribution 3\.0/);
  await assert.rejects(() => buildAttribution(client, []), /at least one icon/);
  await assert.rejects(() => buildAttribution(client, Array.from({ length: 51 }, () => "police-badge")), /at most 50/);
});

test("maps errors, retries 429 once, and handles bad JSON and timeouts", async () => {
  let attempts = 0;
  const sleeps = [];
  const { client: retryClient } = makeClient(
    (url) => {
      if (url === INDEX_URL) {
        attempts += 1;
        if (attempts === 1) return jsonResponse({ message: "slow down" }, 429);
      }
      return defaultHandler(url);
    },
    { sleep: async (ms) => { sleeps.push(ms); } },
  );
  const output = await getIcon(retryClient, "police-badge");
  assert.match(output, /Icon: Police badge/);
  assert.equal(attempts, 2);
  assert.deepEqual(sleeps, [1000]);

  const { client: notFound } = makeClient(() => new Response("missing", { status: 404 }));
  await assert.rejects(
    () => searchIcons(notFound, { query: "shield" }),
    (error) => error instanceof GameIconsError && /Game-icons resource not found \(HTTP 404\)/.test(error.message) && error.status === 404,
  );

  const { client: serverError } = makeClient(() => new Response("down", { status: 503 }));
  await assert.rejects(() => searchIcons(serverError, { query: "shield" }), /Game-icons server error \(HTTP 503\)/);

  const { client: invalidJson } = makeClient(() => new Response("not json", { status: 200 }));
  await assert.rejects(() => searchIcons(invalidJson, { query: "shield" }), /not valid JSON/);

  const { client: offline } = makeClient(() => {
    throw new Error("socket closed");
  });
  await assert.rejects(() => searchIcons(offline, { query: "shield" }), /Could not reach Game-icons: socket closed/);

  const timeoutClient = new GameIconsClient({
    minIntervalMs: 0,
    timeoutMs: 15,
    fetchFn: (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      }),
  });
  await assert.rejects(() => searchIcons(timeoutClient, { query: "shield" }), /timed out after 15ms/);
});

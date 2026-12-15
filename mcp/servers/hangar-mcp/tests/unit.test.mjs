import test from "node:test";
import assert from "node:assert/strict";
import {
  HangarClient,
  HangarError,
  getDownloadUrl,
  getPlugin,
  getVersion,
  listChannels,
  listVersions,
  searchPlugins,
} from "../dist/api.js";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function makeClient(handler, options = {}) {
  const calls = [];
  const client = new HangarClient({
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

const projectWorldEdit = {
  id: 6,
  name: "WorldEdit",
  namespace: { owner: "EngineHub", slug: "WorldEdit" },
  category: "admin_tools",
  description: "A Minecraft Map Editor that runs in-game.",
  lastUpdated: "2026-12-13T03:31:44.383639Z",
  visibility: "public",
  stats: { views: 291437, downloads: 102704, recentDownloads: 3104, stars: 126, watchers: 70 },
  supportedPlatforms: { PAPER: ["1.21.4", "1.21.5", "1.21.6"] },
  settings: {
    links: [
      {
        type: "top",
        links: [
          { name: "Homepage", url: "https://enginehub.org/worldedit" },
          { name: "Source", url: "https://github.com/EngineHub/WorldEdit" },
        ],
      },
    ],
    license: { name: "Unspecified", type: "GPL", url: "https://github.com/EngineHub/WorldEdit/blob/master/LICENSE.txt" },
    keywords: ["worldedit", "world", "editor"],
  },
};

const searchFixture = {
  pagination: { count: 2, limit: 10, offset: 0 },
  result: [
    projectWorldEdit,
    {
      id: 7,
      name: "FastAsyncWorldEdit",
      namespace: { owner: "IntellectualSites", slug: "FastAsyncWorldEdit" },
      category: "admin_tools",
      description: "Async WorldEdit fork.",
      lastUpdated: "2026-12-12T00:00:00Z",
      visibility: "public",
      stats: { views: 1000, downloads: 5000, stars: 42, watchers: 5 },
      supportedPlatforms: { PAPER: ["1.21.4"] },
    },
  ],
};

const versionBeta = {
  id: 36130,
  projectId: 6,
  name: "7.4.7-beta-01",
  visibility: "public",
  author: "Me4502",
  createdAt: "2026-12-13T03:31:44.383639Z",
  reviewState: "unreviewed",
  pinnedStatus: "CHANNEL",
  description: "7.4.7 Beta 1 release notes.",
  channel: {
    name: "Beta",
    description: "Beta builds",
    color: "#eab308",
    flags: ["UNSTABLE", "PINNED"],
    createdAt: "2023-08-22T11:08:34.528783Z",
  },
  stats: { totalDownloads: 36, platformDownloads: { PAPER: 36 } },
  downloads: {
    PAPER: {
      fileInfo: {
        name: "worldedit-bukkit-7.4.7-beta-01.jar",
        sizeBytes: 8028931,
        sha256Hash: "2c93b35abf43251dc82f07cdf22fc1c9496498228359a31267b797970ad0883e",
      },
      externalUrl: null,
      downloadUrl: "https://hangarcdn.papermc.io/plugins/EngineHub/WorldEdit/versions/7.4.7-beta-01/PAPER/worldedit-bukkit-7.4.7-beta-01.jar",
    },
  },
  pluginDependencies: {},
  platformDependencies: { PAPER: ["1.21.4", "1.21.5"] },
  platformDependenciesFormatted: { PAPER: ["1.21.4-1.21.5"] },
};

const versionRelease = {
  ...versionBeta,
  id: 36100,
  name: "7.4.6",
  pinnedStatus: "NONE",
  reviewState: "reviewed",
  channel: { name: "Release", description: null, color: "#22c55e", flags: ["PINNED"] },
  downloads: {
    PAPER: {
      fileInfo: { name: "worldedit-bukkit-7.4.6.jar", sizeBytes: 7000000, sha256Hash: "def" },
      externalUrl: null,
      downloadUrl: "https://hangarcdn.papermc.io/plugins/EngineHub/WorldEdit/versions/7.4.6/PAPER/worldedit-bukkit-7.4.6.jar",
    },
  },
};

const versionsFixture = {
  pagination: { count: 43, limit: 10, offset: 0 },
  result: [versionBeta, versionRelease],
};

test("validates inputs before any fetch", async () => {
  const { client, calls } = makeClient(() => jsonResponse(searchFixture));
  await assert.rejects(() => searchPlugins(client, { limit: 0 }), /limit must be an integer from 1 to 25/);
  await assert.rejects(() => searchPlugins(client, { limit: 26 }), /limit must be an integer from 1 to 25/);
  await assert.rejects(() => searchPlugins(client, { offset: -1 }), /offset must be a non-negative integer/);
  await assert.rejects(() => searchPlugins(client, { platform: "bad platform" }), /Invalid platform/);
  await assert.rejects(() => getPlugin(client, "bad/project/extra"), /Invalid project/);
  await assert.rejects(() => getPlugin(client, ""), /project is required/);
  await assert.rejects(() => getVersion(client, "WorldEdit", "bad/version"), /version must be/);
  await assert.rejects(() => getDownloadUrl(client, "WorldEdit", "1.0", "x"), /Invalid platform/);
  assert.equal(calls.length, 0);
});

test("searches plugins with query, sort, limit, and custom User-Agent", async () => {
  const { client, calls } = makeClient(() => jsonResponse(searchFixture));
  const output = await searchPlugins(client, { query: "worldedit", platform: "paper", category: "admin_tools", sort: "downloads", limit: 2, offset: 5 });
  assert.match(calls[0].url, /\/api\/v1\/projects\?/);
  assert.match(calls[0].url, /query=worldedit/);
  assert.match(calls[0].url, /platform=PAPER/);
  assert.match(calls[0].url, /category=admin_tools/);
  assert.match(calls[0].url, /sort=downloads/);
  assert.match(calls[0].url, /limit=2/);
  assert.match(calls[0].url, /offset=5/);
  assert.match(calls[0].headers["User-Agent"], /^hangar-mcp\/1\.0\.0 /);
  assert.match(output, /^Projects: 2 total \(showing 2 from offset 5\)/);
  assert.match(output, /1\. WorldEdit \(EngineHub\/WorldEdit, id 6\)/);
  assert.match(output, /category admin_tools \| downloads 102704 \| stars 126 \| platforms PAPER/);
  assert.match(output, /2\. FastAsyncWorldEdit \(IntellectualSites\/FastAsyncWorldEdit, id 7\)/);
});

test("returns a friendly message for empty search results", async () => {
  const { client } = makeClient(() => jsonResponse({ pagination: { count: 0, limit: 10, offset: 0 }, result: [] }));
  const output = await searchPlugins(client, { query: "nothing" });
  assert.match(output, /^Projects: 0 total/);
  assert.match(output, /No projects matched "nothing"\./);
});

test("gets plugin details by slug, owner/slug, or numeric ID", async () => {
  const { client, calls } = makeClient(() => jsonResponse(projectWorldEdit));
  const output = await getPlugin(client, "EngineHub/WorldEdit");
  assert.equal(calls[0].url, "https://hangar.papermc.io/api/v1/projects/EngineHub/WorldEdit");
  assert.match(output, /^Project: WorldEdit/m);
  assert.match(output, /^Namespace: EngineHub\/WorldEdit/m);
  assert.match(output, /^ID: 6/m);
  assert.match(output, /^Description: A Minecraft Map Editor/m);
  assert.match(output, /^Stats: downloads 102704, recent downloads 3104, views 291437, stars 126, watchers 70/m);
  assert.match(output, /^Platforms: PAPER/m);
  assert.match(output, /^License: Unspecified \(GPL\) — https:\/\/github\.com\/EngineHub\/WorldEdit/m);
  assert.match(output, /^Keywords: worldedit, world, editor/m);
  assert.match(output, /Homepage: https:\/\/enginehub\.org\/worldedit/);
  assert.match(output, /- PAPER: 1\.21\.4, 1\.21\.5, 1\.21\.6/);
  await getPlugin(client, "6");
  assert.equal(calls[1].url, "https://hangar.papermc.io/api/v1/projects/6");
});

test("lists versions with filters and file sizes", async () => {
  const { client, calls } = makeClient(() => jsonResponse(versionsFixture));
  const output = await listVersions(client, "WorldEdit", {
    channel: "Beta",
    platform: "PAPER",
    platformVersion: "1.21.4",
    limit: 5,
    offset: 10,
  });
  assert.match(calls[0].url, /\/api\/v1\/projects\/WorldEdit\/versions\?/);
  assert.match(calls[0].url, /channel=Beta/);
  assert.match(calls[0].url, /platform=PAPER/);
  assert.match(calls[0].url, /platformVersion=1\.21\.4/);
  assert.match(calls[0].url, /limit=5/);
  assert.match(calls[0].url, /offset=10/);
  assert.match(calls[0].url, /includeHiddenChannels=false/);
  assert.match(output, /^Versions: 43 total \(showing 2 from offset 10\)/);
  assert.match(output, /1\. 7\.4\.7-beta-01 \(id 36130\)/);
  assert.match(output, /channel Beta \| author Me4502 .* review unreviewed \| pinned CHANNEL/);
  assert.match(output, /PAPER \(worldedit-bukkit-7\.4\.7-beta-01\.jar, 7\.7 MB\)/);
  assert.match(output, /2\. 7\.4\.6 \(id 36100\)/);
});

test("gets one version with dependencies, hashes, and description", async () => {
  const { client, calls } = makeClient(() => jsonResponse(versionBeta));
  const output = await getVersion(client, "WorldEdit", "7.4.7-beta-01");
  assert.equal(calls[0].url, "https://hangar.papermc.io/api/v1/projects/WorldEdit/versions/7.4.7-beta-01");
  assert.match(output, /^Version: 7\.4\.7-beta-01/m);
  assert.match(output, /^ID: 36130/m);
  assert.match(output, /^Author: Me4502/m);
  assert.match(output, /^Channel: Beta \(UNSTABLE, PINNED\) \| color #eab308/m);
  assert.match(output, /^State: review unreviewed, pinned CHANNEL/m);
  assert.match(output, /^Total downloads: 36/m);
  assert.match(output, /- PAPER: 1\.21\.4-1\.21\.5/);
  assert.match(output, /^Plugin dependencies: none/m);
  assert.match(output, /PAPER: worldedit-bukkit-7\.4\.7-beta-01\.jar \| 7\.7 MB \| sha256 2c93b/);
  assert.match(output, /https:\/\/hangarcdn\.papermc\.io\/.*worldedit-bukkit-7\.4\.7-beta-01\.jar/);
  assert.match(output, /^Description:/m);
  assert.match(output, /7\.4\.7 Beta 1 release notes\./);
});

test("lists channels seen in recent public versions and deduplicates", async () => {
  let page = 0;
  const { client, calls } = makeClient(() => {
    page += 1;
    if (page === 1) return jsonResponse({ pagination: { count: 2, limit: 25, offset: 0 }, result: [versionBeta, versionRelease] });
    return jsonResponse({ pagination: { count: 2, limit: 25, offset: 0 }, result: [] });
  });
  const output = await listChannels(client, "WorldEdit");
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /limit=25/);
  assert.match(output, /^Channels for WorldEdit \(2 seen in 2 recent versions; project has 2 versions\):/);
  assert.match(output, /- Beta: 1 version \| flags UNSTABLE, PINNED \| color #eab308/);
  assert.match(output, /- Release: 1 version \| flags PINNED \| color #22c55e/);
  assert.match(output, /no separate channels endpoint/);
});

test("resolves download URL and handles missing platforms", async () => {
  const { client } = makeClient(() => jsonResponse(versionBeta));
  const output = await getDownloadUrl(client, "WorldEdit", "7.4.7-beta-01", "paper");
  assert.match(output, /^Download: WorldEdit 7\.4\.7-beta-01 for PAPER/m);
  assert.match(output, /^File: worldedit-bukkit-7\.4\.7-beta-01\.jar/m);
  assert.match(output, /^Size: 7\.7 MB \(8028931 bytes\)/m);
  assert.match(output, /^SHA-256: 2c93b/m);
  assert.match(output, /^URL: https:\/\/hangarcdn\.papermc\.io\//m);
  assert.match(output, /does not download the file/);
  await assert.rejects(
    () => getDownloadUrl(client, "WorldEdit", "7.4.7-beta-01", "VELOCITY"),
    /Platform "VELOCITY" is not available.*Available platforms: PAPER/,
  );
});

test("maps Hangar HTTP errors and retries 429 once", async () => {
  let count = 0;
  const sleeps = [];
  const retryClient = makeClient(
    () => {
      count += 1;
      if (count === 1) return jsonResponse({ message: "Too many requests" }, 429);
      return jsonResponse(searchFixture);
    },
    { sleep: async (ms) => { sleeps.push(ms); } },
  ).client;
  const output = await searchPlugins(retryClient, { query: "worldedit" });
  assert.match(output, /WorldEdit/);
  assert.equal(count, 2);
  assert.deepEqual(sleeps, [1000]);

  const notFound = makeClient(() => jsonResponse({ message: "Unknown project" }, 404)).client;
  await assert.rejects(
    () => getPlugin(notFound, "nope"),
    (error) => error instanceof HangarError && /Hangar resource not found \(HTTP 404\): Unknown project/.test(error.message) && error.status === 404,
  );

  const badRequest = makeClient(() => jsonResponse({ detail: "Bad value" }, 400)).client;
  await assert.rejects(() => searchPlugins(badRequest), /Hangar rejected the request \(HTTP 400\): Bad value/);

  let attempts = 0;
  const failing = makeClient(() => {
    attempts += 1;
    return jsonResponse({ message: "Down" }, 503);
  }).client;
  await assert.rejects(() => searchPlugins(failing), /Hangar server error \(HTTP 503\)/);
  assert.equal(attempts, 2);
});

test("handles invalid JSON, network errors, and timeouts", async () => {
  const invalid = makeClient(() => new Response("not json", { status: 200 })).client;
  await assert.rejects(() => searchPlugins(invalid), /not valid JSON/);

  const offline = makeClient(() => {
    throw new Error("socket closed");
  }).client;
  await assert.rejects(() => searchPlugins(offline), /Could not reach Hangar: socket closed/);

  const timeout = new HangarClient({
    minIntervalMs: 0,
    timeoutMs: 15,
    fetchFn: (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      }),
  });
  await assert.rejects(() => searchPlugins(timeout), /timed out after 15ms/);
});

test("caches responses for the configured TTL", async () => {
  let now = 1_000;
  let requests = 0;
  const client = new HangarClient({
    now: () => now,
    minIntervalMs: 0,
    cacheTtlMs: 500,
    fetchFn: async () => {
      requests += 1;
      return jsonResponse(searchFixture);
    },
  });
  await searchPlugins(client, { query: "worldedit" });
  await searchPlugins(client, { query: "worldedit" });
  assert.equal(requests, 1);
  await searchPlugins(client, { query: "worldedit", limit: 5 });
  assert.equal(requests, 2);
  now += 501;
  await searchPlugins(client, { query: "worldedit" });
  assert.equal(requests, 3);
});

import test from "node:test";
import assert from "node:assert/strict";
import {
  LeaguepediaClient,
  LeaguepediaError,
  getMatches,
  getPlayer,
  getScoreboard,
  getTeam,
  getTournaments,
  listTables,
  queryTable,
} from "../dist/api.js";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function makeClient(handler, options = {}) {
  const calls = [];
  const client = new LeaguepediaClient({
    minIntervalMs: 0,
    timeoutMs: 500,
    sleep: async () => {},
    now: () => 1_000,
    fetchFn: async (url, init) => {
      const parsed = new URL(String(url));
      calls.push({ url: String(url), params: parsed.searchParams, headers: init?.headers });
      return handler(parsed.searchParams, String(url), init);
    },
    ...options,
  });
  return { client, calls };
}

const tablesPayload = {
  cargotables: ["Tournaments", "Teams", "Players", "MatchSchedule", "ScoreboardPlayers", "ScoreboardGames"],
};

const teamFixture = {
  cargoquery: [
    {
      title: {
        Name: "T1",
        OverviewPage: "T1",
        Short: "T1",
        Location: "South Korea",
        Region: "Korea",
        OrganizationPage: "T1 (Organization)",
        IsDisbanded: "0",
        RenamedTo: "",
      },
    },
  ],
};

const rosterFixture = {
  cargoquery: [
    { title: { Player: "Doran", Role: "Top", Country: "South Korea", Birthdate: "2000-01-01", IsSubstitute: "0", IsTrainee: "0" } },
    { title: { Player: "Faker", Role: "Mid", Country: "South Korea", Birthdate: "1996-05-07", IsSubstitute: "0", IsTrainee: "0" } },
  ],
};

const playerFixture = {
  cargoquery: [
    {
      title: {
        Player: "Faker",
        Team: "T1",
        Role: "Mid",
        Country: "South Korea",
        Residency: "South Korea",
        TeamLast: "T1",
        RoleLast: "Mid",
        IsRetired: "0",
        IsSubstitute: "0",
        IsTrainee: "0",
        Birthdate: "1996-05-07",
        Age: "",
        OverviewPage: "Faker",
      },
    },
  ],
};

const tournamentsFixture = {
  cargoquery: [
    {
      title: {
        Name: "LEC/2026 Season/Winter Season",
        OverviewPage: "LEC/2026 Season/Winter Season",
        DateStart: "2026-01-10",
        League: "League of Legends EMEA Championship",
        Region: "Europe",
        Prizepool: "80000",
        Currency: "EUR",
        TournamentLevel: "Primary",
        IsPlayoffs: "0",
        Year: "2026",
      },
    },
    {
      title: {
        Name: "Demo Cup",
        OverviewPage: "",
        DateStart: "",
        League: "",
        Region: "Korea",
        Prizepool: "",
        Currency: "",
        TournamentLevel: "Secondary",
        IsPlayoffs: "1",
        Year: "2026",
      },
    },
  ],
};

const matchesFixture = {
  cargoquery: [
    {
      title: {
        Team1: "Karmine Corp",
        Team2: "G2 Esports",
        Team1Final: "Karmine Corp",
        Team2Final: "G2 Esports",
        Team1Score: "2",
        Team2Score: "1",
        Winner: "1",
        "DateTime UTC": "2026-12-14 10:00:00",
        BestOf: "3",
        Tab: "Week 5",
        OverviewPage: "LEC/2026 Season/Winter Season",
        MatchId: "LEC/2026 Season/Winter Season_Week 5_4",
      },
    },
    {
      title: {
        Team1: "Natus Vincere",
        Team2: "Team Vitality",
        Team1Final: "Natus Vincere",
        Team2Final: "Team Vitality",
        Team1Score: "",
        Team2Score: "",
        Winner: "",
        "DateTime UTC": "2026-12-15 16:00:00",
        BestOf: "3",
        Tab: "Week 5",
        OverviewPage: "LEC/2026 Season/Winter Season",
        MatchId: "LEC/2026 Season/Winter Season_Week 5_5",
      },
    },
  ],
};

const scoreboardFixture = {
  cargoquery: [
    {
      title: {
        Name: "ONN",
        Champion: "Leona",
        Kills: "0",
        Deaths: "4",
        Assists: "9",
        Gold: "7701",
        CS: "36",
        Role: "Support",
        Team: "OIG (LCC Team)",
        TeamVs: "WE Gold",
        Tournament: "",
        OverviewPage: "LoL Caster & Host Championship 2026",
        GameId: "League of Legends Caster & Host Championship 2026_Round 1_1_4",
        MatchId: "League of Legends Caster & Host Championship 2026_Round 1_1",
        "DateTime UTC": "2026-12-14 10:57:00",
        PlayerWin: "No",
      },
    },
  ],
};

function requireTablesAnd(handler) {
  return (params, url, init) => {
    if (params.get("action") === "cargotables") return jsonResponse(tablesPayload);
    return handler(params, url, init);
  };
}

test("validates inputs before any fetch", async () => {
  const { client, calls } = makeClient(() => jsonResponse(tablesPayload));
  await assert.rejects(() => listTables(client, { filter: " " }), /filter must be 1 to 60 characters/);
  await assert.rejects(() => listTables(client, { limit: 0 }), /limit must be an integer from 1 to 500/);
  await assert.rejects(() => queryTable(client, { table: "Bad Table", fields: "Name" }), /table must be a Cargo table name/);
  await assert.rejects(() => queryTable(client, { table: "Teams", fields: "Name;drop" }), /fields must be a comma-separated list/);
  await assert.rejects(() => queryTable(client, { table: "Teams", fields: "Name", where: "" }), /where must be 1 to 500 characters/);
  await assert.rejects(() => queryTable(client, { table: "Teams", fields: "Name", where: 'Name="x"; DROP' }), /where must not contain/);
  await assert.rejects(() => queryTable(client, { table: "Teams", fields: "Name", where: 'Name="x" -- c' }), /where must not contain/);
  await assert.rejects(() => queryTable(client, { table: "Teams", fields: "Name", orderBy: "Name; DROP" }), /orderBy must be/);
  await assert.rejects(() => queryTable(client, { table: "Teams", fields: "Name", limit: 501 }), /limit must be an integer from 1 to 500/);
  await assert.rejects(() => queryTable(client, { table: "Teams", fields: "Name", offset: -1 }), /offset must be a non-negative integer/);
  await assert.rejects(() => getTournaments(client, { year: 1990 }), /year must be an integer from 2009 to 2100/);
  await assert.rejects(() => getMatches(client, { start: "2026-13-40" }), /real calendar date/);
  await assert.rejects(() => getMatches(client, { start: "bad" }), /start must be a date in YYYY-MM-DD format/);
  await assert.rejects(() => getMatches(client, { start: "2026-12-10", end: "2026-12-01" }), /start must be on or before end/);
  await assert.rejects(() => getTeam(client, { name: " " }), /name must be 1 to 120 characters/);
  await assert.rejects(() => getPlayer(client, { name: "Faker\u0001" }), /must not contain control characters/);
  await assert.rejects(() => getScoreboard(client, { start: "bad" }), /start must be a date in YYYY-MM-DD format/);
  assert.equal(calls.length, 0);
});

test("lists Cargo tables with filter, limit, and User-Agent", async () => {
  const { client, calls } = makeClient(() => jsonResponse(tablesPayload));
  const all = await listTables(client);
  assert.equal(calls[0].params.get("action"), "cargotables");
  assert.equal(calls[0].params.get("format"), "json");
  assert.match(calls[0].headers["User-Agent"], /^leaguepedia-mcp\/1\.0\.0 /);
  assert.match(all, /^Cargo tables: 6 of 6 total \(showing 6\)/);
  assert.match(all, /1\. MatchSchedule/);
  assert.match(all, /6\. Tournaments/);

  const filtered = await listTables(client, { filter: "score" });
  assert.equal(calls.length, 1);
  assert.match(filtered, /^Cargo tables: 2 matching "score" of 6 total \(showing 2\)/);
  assert.match(filtered, /1\. ScoreboardGames/);
  assert.match(filtered, /2\. ScoreboardPlayers/);

  const limited = await listTables(client, { filter: "score", limit: 1 });
  assert.match(limited, /^Cargo tables: 2 matching "score" of 6 total \(showing 1\)/);
  assert.match(limited, /\.\.\. 1 more\. Raise limit or add a filter\./);

  const none = await listTables(client, { filter: "zzz" });
  assert.match(none, /No Cargo tables matched\./);
});

test("queries one table with validation, normalization, and paging", async () => {
  let handlerCalls = 0;
  const { client, calls } = makeClient(
    requireTablesAnd(() => {
      handlerCalls += 1;
      return jsonResponse({ cargoquery: [{ title: { Name: "T1", Region: "Korea", "Created At": "2020" } }] });
    }),
  );
  const output = await queryTable(client, {
    table: "teams",
    fields: "Name, Region,Name",
    where: 'Region="Korea"',
    orderBy: "Name ASC",
    limit: 5,
    offset: 10,
  });
  assert.equal(calls.length, 2);
  const query = calls[1].params;
  assert.equal(query.get("action"), "cargoquery");
  assert.equal(query.get("tables"), "Teams");
  assert.equal(query.get("fields"), "Name,Region");
  assert.equal(query.get("where"), 'Region="Korea"');
  assert.equal(query.get("order_by"), "Name ASC");
  assert.equal(query.get("limit"), "5");
  assert.equal(query.get("offset"), "10");
  assert.match(output, /^Rows from Teams: 1 \(limit 5, offset 10, where Region="Korea", order by Name ASC\)/);
  assert.match(output, /1\. Name: T1 \| Region: Korea \| Created_At: 2020/);

  const { client: unknown } = makeClient(requireTablesAnd(() => jsonResponse({ cargoquery: [] })));
  await assert.rejects(() => queryTable(unknown, { table: "Nope", fields: "Name" }), /Unknown Cargo table "Nope"/);

  const { client: empty } = makeClient(requireTablesAnd(() => jsonResponse({ cargoquery: [] })));
  const none = await queryTable(empty, { table: "Teams", fields: "Name" });
  assert.match(none, /^Rows from Teams: 0 \(limit 50, offset 0\)/);
  assert.match(none, /No rows returned\./);
  assert.equal(handlerCalls, 1);
});

test("gets tournaments with filters and readable formatting", async () => {
  const { client, calls } = makeClient(() =>
    jsonResponse(tournamentsFixture),
  );
  const output = await getTournaments(client, {
    name: "LEC",
    league: "EMEA",
    region: "Europe",
    year: 2026,
    limit: 3,
  });
  assert.equal(calls.length, 1);
  const query = calls[0].params;
  assert.equal(query.get("tables"), "Tournaments");
  assert.equal(query.get("limit"), "3");
  assert.equal(query.get("order_by"), "DateStart DESC");
  assert.equal(
    query.get("where"),
    'Name LIKE "%LEC%" AND League LIKE "%EMEA%" AND Region LIKE "%Europe%" AND Year = "2026"',
  );
  assert.match(output, /^Tournaments: 2 \(name "LEC", league "EMEA", region "Europe", year 2026\) \(limit 3, offset 0\)/);
  assert.match(
    output,
    /1\. LEC\/2026 Season\/Winter Season \| League of Legends EMEA Championship \| Europe \| start 2026-01-10 \| Primary \| prize 80000 EUR \| page LEC\/2026 Season\/Winter Season/,
  );
  assert.match(output, /2\. Demo Cup \| Korea \| start unknown \| Secondary \| playoffs/);

  const { client: empty } = makeClient(() => jsonResponse({ cargoquery: [] }));
  const none = await getTournaments(empty);
  assert.match(none, /No tournaments found\./);
});

test("gets matches with team, tournament, and date filters", async () => {
  const { client, calls } = makeClient(() => jsonResponse(matchesFixture));
  const output = await getMatches(client, {
    team: "Karmine",
    tournament: "LEC/2026",
    start: "2026-12-01",
    end: "2026-12-31",
    limit: 2,
  });
  assert.equal(calls.length, 1);
  const query = calls[0].params;
  assert.equal(query.get("tables"), "MatchSchedule");
  assert.equal(query.get("order_by"), "DateTime_UTC DESC");
  assert.match(
    query.get("where"),
    /^\(Team1 LIKE "%Karmine%" OR Team2 LIKE "%Karmine%" OR Team1Final LIKE "%Karmine%" OR Team2Final LIKE "%Karmine%"\) AND OverviewPage LIKE "%LEC\/2026%" AND DateTime_UTC >= "2026-12-01 00:00:00" AND DateTime_UTC <= "2026-12-31 23:59:59"$/,
  );
  assert.match(output, /^Matches: 2 \(team "Karmine", tournament "LEC\/2026", from 2026-12-01, to 2026-12-31\) \(limit 2, offset 0\)/);
  assert.match(
    output,
    /1\. 2026-12-14 10:00:00 \| Karmine Corp vs G2 Esports \| score 2-1 \| winner Karmine Corp \| Bo3 \| LEC\/2026 Season\/Winter Season \| Week 5 \| match LEC\/2026 Season\/Winter Season_Week 5_4/,
  );
  assert.match(
    output,
    /2\. 2026-12-15 16:00:00 \| Natus Vincere vs Team Vitality \| winner TBD \| Bo3 \| LEC\/2026 Season\/Winter Season \| Week 5 \| match LEC\/2026 Season\/Winter Season_Week 5_5/,
  );

  const { client: empty } = makeClient(() => jsonResponse({ cargoquery: [] }));
  const none = await getMatches(empty);
  assert.match(none, /No matches found\./);
});

test("gets a team profile and roster, or lists partial matches", async () => {
  const { client, calls } = makeClient((params) => {
    if (params.get("tables") === "Teams") return jsonResponse(teamFixture);
    return jsonResponse(rosterFixture);
  });
  const output = await getTeam(client, { name: "t1" });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].params.get("tables"), "Teams");
  assert.equal(calls[0].params.get("where"), 'Name LIKE "%t1%"');
  assert.equal(calls[1].params.get("tables"), "Players");
  assert.equal(calls[1].params.get("where"), 'Team = "T1"');
  assert.match(output, /^Team: T1$/m);
  assert.match(output, /^Region: Korea \| Location: South Korea$/m);
  assert.match(output, /^Organization: T1 \(Organization\)$/m);
  assert.match(output, /^Status: active$/m);
  assert.match(output, /^Page: https:\/\/lol\.fandom\.com\/wiki\/T1$/m);
  assert.match(output, /^Roster \(2\):$/m);
  assert.match(output, /^- Doran \| Top \| South Korea \| born 2000-01-01$/m);
  assert.match(output, /^- Faker \| Mid \| South Korea \| born 1996-05-07$/m);

  const { client: noRoster, calls: noRosterCalls } = makeClient(() => jsonResponse(teamFixture));
  const short = await getTeam(noRoster, { name: "T1", includePlayers: false });
  assert.equal(noRosterCalls.length, 1);
  assert.doesNotMatch(short, /^Roster/m);

  const multiple = {
    cargoquery: [
      { title: { Name: "Team A", Region: "Europe", Location: "Berlin", IsDisbanded: "0" } },
      { title: { Name: "Team B", Region: "Korea", Location: "Seoul", IsDisbanded: "1" } },
    ],
  };
  const { client: partial, calls: partialCalls } = makeClient(() => jsonResponse(multiple));
  const list = await getTeam(partial, { name: "Team" });
  assert.equal(partialCalls.length, 1);
  assert.match(list, /^Teams matching "Team": 2$/m);
  assert.match(list, /^1\. Team A \| Europe \| Berlin$/m);
  assert.match(list, /^2\. Team B \| Korea \| Seoul \| disbanded$/m);
  assert.match(list, /Use a more exact name\./);

  const { client: missing } = makeClient(() => jsonResponse({ cargoquery: [] }));
  const none = await getTeam(missing, { name: "Nope" });
  assert.match(none, /^No team found matching "Nope"\.$/);
});

test("gets a player profile, retired free agent, and partial matches", async () => {
  const { client, calls } = makeClient(() => jsonResponse(playerFixture));
  const output = await getPlayer(client, { name: "Faker" });
  assert.equal(calls.length, 1);
  const query = calls[0].params;
  assert.equal(query.get("tables"), "Players");
  assert.equal(query.get("where"), 'Player LIKE "%Faker%"');
  assert.equal(query.get("order_by"), "Player ASC");
  assert.match(output, /^Player: Faker$/m);
  assert.match(output, /^Team: T1 \| Role: Mid$/m);
  assert.match(output, /^Country: South Korea$/m);
  assert.match(output, /^Born: 1996-05-07$/m);
  assert.match(output, /^Status: active$/m);
  assert.match(output, /^Page: https:\/\/lol\.fandom\.com\/wiki\/Faker$/m);

  const retiredFixture = {
    cargoquery: [
      {
        title: {
          Player: "OldPro",
          Team: "",
          Role: "",
          Country: "Denmark",
          Residency: "Europe",
          TeamLast: "Team X",
          RoleLast: "Top",
          IsRetired: "1",
          IsSubstitute: "1",
          IsTrainee: "0",
          Birthdate: "1995-02-03",
          Age: "31",
          OverviewPage: "OldPro",
        },
      },
    ],
  };
  const { client: retired } = makeClient(() => jsonResponse(retiredFixture));
  const profile = await getPlayer(retired, { name: "OldPro" });
  assert.match(profile, /^Team: free agent \(last team Team X\) \| Role: Top$/m);
  assert.match(profile, /^Country: Denmark \| residency Europe$/m);
  assert.match(profile, /^Born: 1995-02-03 \| age 31$/m);
  assert.match(profile, /^Status: retired$/m);
  assert.match(profile, /^Role flags: substitute$/m);

  const multiple = {
    cargoquery: [{ title: { Player: "Faker" } }, { title: { Player: "Faker2", Team: "T2", Role: "Mid", Country: "Korea" } }],
  };
  const { client: partial } = makeClient(() => jsonResponse(multiple));
  const list = await getPlayer(partial, { name: "Fak" });
  assert.match(list, /^Players matching "Fak": 2$/m);
  assert.match(list, /^1\. Faker$/m);
  assert.match(list, /^2\. Faker2 \| T2 \| Mid \| Korea$/m);
  assert.match(list, /Use a more exact name\./);

  const { client: missing } = makeClient(() => jsonResponse({ cargoquery: [] }));
  const none = await getPlayer(missing, { name: "Nobody" });
  assert.match(none, /^No player found matching "Nobody"\.$/);
});

test("gets player scoreboard rows with filters", async () => {
  const { client, calls } = makeClient(() => jsonResponse(scoreboardFixture));
  const output = await getScoreboard(client, {
    player: "ONN",
    tournament: "Caster",
    team: "OIG",
    start: "2026-12-01",
    end: "2026-12-31",
    limit: 2,
  });
  assert.equal(calls.length, 1);
  const query = calls[0].params;
  assert.equal(query.get("tables"), "ScoreboardPlayers");
  assert.equal(query.get("order_by"), "DateTime_UTC DESC");
  assert.equal(
    query.get("where"),
    '(Tournament LIKE "%Caster%" OR OverviewPage LIKE "%Caster%") AND Name LIKE "%ONN%" AND Team LIKE "%OIG%" AND DateTime_UTC >= "2026-12-01 00:00:00" AND DateTime_UTC <= "2026-12-31 23:59:59"',
  );
  assert.match(output, /^Scoreboard: 1 player rows \(tournament "Caster", player "ONN", team "OIG", from 2026-12-01, to 2026-12-31\) \(limit 2, offset 0\)/);
  assert.match(
    output,
    /1\. 2026-12-14 10:57:00 \| ONN \(OIG \(LCC Team\)\) vs WE Gold \| Support Leona \| 0\/4\/9 \| CS 36 \| Gold 7,701 \| loss \| LoL Caster & Host Championship 2026 \| game League of Legends Caster & Host Championship 2026_Round 1_1_4/,
  );

  const { client: byGame, calls: gameCalls } = makeClient(() => jsonResponse(scoreboardFixture));
  await getScoreboard(byGame, { gameId: "G1", matchId: "M1" });
  assert.equal(gameCalls[0].params.get("where"), 'GameId = "G1" AND MatchId = "M1"');

  const { client: empty } = makeClient(() => jsonResponse({ cargoquery: [] }));
  const none = await getScoreboard(empty);
  assert.match(none, /No scoreboard rows found\./);
});

test("honors the default cache TTL and caches the table list", async () => {
  let now = 1_000;
  let requests = 0;
  const client = new LeaguepediaClient({
    now: () => now,
    minIntervalMs: 0,
    defaultCacheTtlMs: 400,
    fetchFn: async (url) => {
      requests += 1;
      if (new URL(String(url)).searchParams.get("action") === "cargotables") return jsonResponse(tablesPayload);
      return jsonResponse(playerFixture);
    },
  });
  await getPlayer(client, { name: "Faker" });
  await getPlayer(client, { name: "Faker" });
  assert.equal(requests, 1);
  now = 1_399;
  await getPlayer(client, { name: "Faker" });
  assert.equal(requests, 1);
  now = 1_400;
  await getPlayer(client, { name: "Faker" });
  assert.equal(requests, 2);

  let tableRequests = 0;
  const tableClient = new LeaguepediaClient({
    now: () => 9_000,
    minIntervalMs: 0,
    fetchFn: async () => {
      tableRequests += 1;
      return jsonResponse(tablesPayload);
    },
  });
  await listTables(tableClient);
  await listTables(tableClient);
  assert.equal(tableRequests, 1);
});

test("maps errors, retries rate limits once, and handles bad JSON and timeouts", async () => {
  let attempts = 0;
  const sleeps = [];
  const { client: retryClient } = makeClient(
    () => {
      attempts += 1;
      if (attempts === 1) {
        return jsonResponse({ error: { code: "ratelimited", info: "You've exceeded your rate limit. Please wait some time and try again." } });
      }
      return jsonResponse(playerFixture);
    },
    { sleep: async (ms) => { sleeps.push(ms); } },
  );
  const output = await getPlayer(retryClient, { name: "Faker" });
  assert.match(output, /Player: Faker/);
  assert.equal(attempts, 2);
  assert.deepEqual(sleeps, [2000]);

  const { client: notFound } = makeClient(() => jsonResponse({ error: { code: "missingtitle", info: "The page you specified doesn't exist." } }, 404));
  await assert.rejects(
    () => listTables(notFound),
    (error) =>
      error instanceof LeaguepediaError &&
      /Leaguepedia resource not found \(HTTP 404\): The page you specified doesn't exist/.test(error.message) &&
      error.status === 404,
  );

  const { client: apiError } = makeClient(() => jsonResponse({ error: { code: "badvalue", info: "Bad thing happened" } }));
  await assert.rejects(() => listTables(apiError), /Leaguepedia API error: Bad thing happened/);

  let failingAttempts = 0;
  const { client: failing } = makeClient(() => {
    failingAttempts += 1;
    return jsonResponse({ message: "Down" }, 503);
  });
  await assert.rejects(() => listTables(failing), /Leaguepedia server error \(HTTP 503\)/);
  assert.equal(failingAttempts, 2);

  const { client: unexpected } = makeClient(() => jsonResponse({ something: "else" }));
  await assert.rejects(() => listTables(unexpected), /unexpected response/);

  const { client: badJson } = makeClient(() => new Response("not json", { status: 200 }));
  await assert.rejects(() => listTables(badJson), /not valid JSON/);

  const { client: offline } = makeClient(() => {
    throw new Error("socket closed");
  });
  await assert.rejects(() => listTables(offline), /Could not reach Leaguepedia: socket closed/);

  const timeoutClient = new LeaguepediaClient({
    minIntervalMs: 0,
    timeoutMs: 15,
    fetchFn: (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      }),
  });
  await assert.rejects(() => listTables(timeoutClient), /timed out after 15ms/);
});

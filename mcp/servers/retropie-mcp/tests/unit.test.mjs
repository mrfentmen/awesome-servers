import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  listSystems,
  readGamelist,
  searchGamelist,
  updateGamelist,
  getEmulatorConfig,
  updateEmulatorConfig,
  backupConfig,
} from "../dist/retropie.js";

const ES_SYSTEMS_XML = `<?xml version="1.0"?>
<systemList>
  <system>
    <name>nes</name>
    <fullname>Nintendo Entertainment System</fullname>
    <path>~/RetroPie/roms/nes</path>
    <extension>.nes .zip .7z</extension>
    <command>/opt/retropie/supplementary/runcommand/runcommand.sh 0 _SYS_ nes %ROM%</command>
    <platform>nes</platform>
    <theme>nes</theme>
  </system>
  <system>
    <name>snes</name>
    <fullname>Super Nintendo</fullname>
    <path>~/RetroPie/roms/snes</path>
    <extension>.smc .sfc .zip</extension>
    <command>runcommand.sh 0 _SYS_ snes %ROM%</command>
  </system>
</systemList>
`;

const GAMELIST_XML = `<?xml version="1.0"?>
<gameList>
  <game>
    <path>./smb.zip</path>
    <name>Super Mario Bros.</name>
    <desc>Classic platformer &amp; more.</desc>
    <rating>0.9</rating>
    <releasedate>19851018T000000</releasedate>
    <developer>Nintendo</developer>
    <publisher>Nintendo</publisher>
    <genre>Platform</genre>
    <players>1-2</players>
    <image>./images/smb.png</image>
    <favorite>true</favorite>
    <playcount>3</playcount>
    <lastplayed>20260101T120000</lastplayed>
  </game>
  <game>
    <path>./zelda.zip</path>
    <name>The Legend of Zelda</name>
    <genre>Action-Adventure</genre>
  </game>
</gameList>
`;

function makeFixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "retropie-mcp-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const esSystemsPath = join(dir, "es_systems.cfg");
  const gamelistPath = join(dir, "gamelist.xml");
  const configDir = join(dir, "configs");
  mkdirSync(join(configDir, "all"), { recursive: true });
  mkdirSync(join(configDir, "nes"), { recursive: true });
  writeFileSync(esSystemsPath, ES_SYSTEMS_XML);
  writeFileSync(gamelistPath, GAMELIST_XML);
  writeFileSync(
    join(configDir, "all", "retroarch.cfg"),
    '# base\nvideo_smooth = "false"\nrewind_enable = "false"\naudio_driver = "alsa"\n',
  );
  writeFileSync(
    join(configDir, "nes", "retroarch.cfg"),
    'video_smooth = "true"\nrewind_enable = "false"\ncustom_key = "abc"\n',
  );
  return { dir, esSystemsPath, gamelistPath, configDir };
}

test("lists systems from es_systems.cfg", async (t) => {
  const { esSystemsPath, dir } = makeFixture(t);
  const output = await listSystems(esSystemsPath);
  assert.match(output, /^Systems: 2$/m);
  assert.match(output, new RegExp(`^File: .*es_systems\\.cfg$`, "m"));
  assert.match(output, /^1\. nes — Nintendo Entertainment System$/m);
  assert.match(output, /^   ROM path: ~\/RetroPie\/roms\/nes$/m);
  assert.match(output, /^   Extensions: \.nes \.zip \.7z$/m);
  assert.match(output, /^   Command: \/opt\/retropie\/supplementary\/runcommand\/runcommand\.sh 0 _SYS_ nes %ROM%$/m);
  assert.match(output, /^   Platform: nes$/m);
  assert.match(output, /^   Theme: nes$/m);
  assert.match(output, /^2\. snes — Super Nintendo$/m);

  const badPath = join(dir, "bad.cfg");
  writeFileSync(badPath, "not xml");
  await assert.rejects(() => listSystems(badPath), /es_systems\.cfg is not valid XML: no <system> entries found/);
  await assert.rejects(() => listSystems(join(dir, "missing.cfg")), /esSystemsPath not found/);
  await assert.rejects(() => listSystems(dir), /esSystemsPath is not a file/);
});

test("reads and pages gamelist.xml", async (t) => {
  const { gamelistPath, dir } = makeFixture(t);
  const output = await readGamelist(gamelistPath);
  assert.match(output, /^Games: 2 total \(showing 2, limit 100, offset 0\)$/m);
  assert.match(
    output,
    /^1\. Super Mario Bros\. \| \.\/smb\.zip \| genre Platform \| developer Nintendo \| publisher Nintendo \| rating 0\.9 \| released 19851018T000000 \| players 1-2 \| favorite true \| playcount 3 \| lastplayed 20260101T120000 \| desc Classic platformer & more\.$/m,
  );
  assert.match(output, /^2\. The Legend of Zelda \| \.\/zelda\.zip \| genre Action-Adventure$/m);

  const paged = await readGamelist(gamelistPath, 1, 1);
  assert.match(paged, /^Games: 2 total \(showing 1, limit 1, offset 1\)$/m);
  assert.match(paged, /1\. The Legend of Zelda/);
  assert.doesNotMatch(paged, /Super Mario/);

  const emptyPath = join(dir, "empty.xml");
  writeFileSync(emptyPath, "<gameList/>");
  assert.match(await readGamelist(emptyPath), /No games in this gamelist\./);

  const badPath = join(dir, "bad.xml");
  writeFileSync(badPath, "not xml");
  await assert.rejects(() => readGamelist(badPath), /gamelist\.xml is not valid XML: missing <gameList>/);
  await assert.rejects(() => readGamelist(join(dir, "missing.xml")), /gamelistPath not found/);
  await assert.rejects(() => readGamelist(gamelistPath, 0), /limit must be an integer from 1 to 500/);
  await assert.rejects(() => readGamelist(gamelistPath, 10, -1), /offset must be a non-negative integer/);
});

test("searches games in a gamelist by name or path", async (t) => {
  const { gamelistPath, dir } = makeFixture(t);
  const byName = await searchGamelist(gamelistPath, "mario");
  assert.match(byName, /^Matches: 1 total \(showing 1, limit 25, offset 0, query "mario"\)$/m);
  assert.match(byName, /1\. Super Mario Bros\./);

  const byPath = await searchGamelist(gamelistPath, "./z");
  assert.match(byPath, /^Matches: 1 total/);
  assert.match(byPath, /The Legend of Zelda/);

  const none = await searchGamelist(gamelistPath, "zzz");
  assert.match(none, /No games matched\./);

  await assert.rejects(() => searchGamelist(gamelistPath, " "), /query must be 1 to 100 characters/);
  await assert.rejects(() => searchGamelist(gamelistPath, "x", 0), /limit must be an integer from 1 to 500/);
  await assert.rejects(() => searchGamelist(join(dir, "missing.xml"), "x"), /gamelistPath not found/);
});

test("updates gamelist fields with XML escaping and a backup", async (t) => {
  const { gamelistPath, dir } = makeFixture(t);
  const original = readFileSync(gamelistPath, "utf8");
  const output = await updateGamelist(gamelistPath, "./smb.zip", {
    name: "Super Mario Bros. <Rev A>",
    favorite: "false",
    hidden: "true",
    desc: "A & B",
  });
  assert.match(output, /^Updated gamelist: /m);
  assert.match(output, /^Game: Super Mario Bros\. <Rev A>$/m);
  assert.match(output, /^Set fields: name, favorite, hidden, desc$/m);
  const backupMatch = /^Backup: (.+\.bak\.\d+)$/m.exec(output);
  assert.ok(backupMatch, "expected a backup path");
  assert.equal(readFileSync(backupMatch[1], "utf8"), original);

  const updated = readFileSync(gamelistPath, "utf8");
  assert.match(updated, /<name>Super Mario Bros\. &lt;Rev A&gt;<\/name>/);
  assert.match(updated, /<favorite>false<\/favorite>/);
  assert.match(updated, /<hidden>true<\/hidden>/);
  assert.match(updated, /<desc>A &amp; B<\/desc>/);
  assert.match(updated, /<name>The Legend of Zelda<\/name>/);
  assert.equal(updated.match(/<favorite>/g)?.length, 1);

  const reread = await readGamelist(gamelistPath);
  assert.match(reread, /Super Mario Bros\. <Rev A> \| \.\/smb\.zip .*favorite false.*hidden true \| desc A & B/);

  await assert.rejects(() => updateGamelist(gamelistPath, "./smb.zip", {}), /Provide at least one field to update/);
  await assert.rejects(() => updateGamelist(gamelistPath, "./smb.zip", { bad: "x" }), /Unknown field "bad"\. Allowed fields/);
  await assert.rejects(() => updateGamelist(gamelistPath, "./smb.zip", { favorite: "yes" }), /favorite must be "true" or "false"/);
  await assert.rejects(() => updateGamelist(gamelistPath, "./smb.zip", { rating: "1.5" }), /rating must be a number from 0 to 1/);
  await assert.rejects(() => updateGamelist(gamelistPath, "./smb.zip", { playcount: "abc" }), /playcount must be a non-negative integer/);
  await assert.rejects(() => updateGamelist(gamelistPath, "./smb.zip", { desc: "x\u0001" }), /must not contain control characters/);
  await assert.rejects(() => updateGamelist(gamelistPath, "./smb.zip", { name: "x".repeat(501) }), /name must be 500 characters or fewer/);
  await assert.rejects(() => updateGamelist(gamelistPath, "./nope.zip", { favorite: "true" }), /Game not found in gamelist: "\.\/nope\.zip"/);
  assert.equal(readdirSync(dir).filter((name) => name.startsWith("gamelist.xml.bak.")).length, 1);
});

test("reads and updates RetroArch system configs", async (t) => {
  const { configDir, esSystemsPath, dir } = makeFixture(t);
  const config = await getEmulatorConfig("nes", configDir, esSystemsPath);
  assert.match(config, /^System: nes$/m);
  assert.match(config, /^Override file: .*configs\/nes\/retroarch\.cfg$/m);
  assert.match(config, /^Base file: .*configs\/all\/retroarch\.cfg$/m);
  assert.match(config, /^Command: \/opt\/retropie\/supplementary\/runcommand\/runcommand\.sh 0 _SYS_ nes %ROM%$/m);
  assert.match(config, /^ROM path: ~\/RetroPie\/roms\/nes$/m);
  assert.match(config, /^Settings \(3\):$/m);
  assert.match(config, /^custom_key = "abc"$/m);
  assert.match(config, /^rewind_enable = "false"$/m);
  assert.match(config, /^video_smooth = "true" \(overrides base\)$/m);

  await assert.rejects(() => getEmulatorConfig("snes", configDir), /No RetroArch config file for system "snes"/);
  await assert.rejects(() => getEmulatorConfig("../x", configDir), /system must be 1 to 64 letters/);
  const n64 = join(configDir, "n64");
  mkdirSync(n64);
  writeFileSync(join(n64, "retroarch.cfg"), 'video_smooth = "true"\n');
  await assert.rejects(() => getEmulatorConfig("n64", configDir, esSystemsPath), /System "n64" not found in es_systems\.cfg/);

  const original = readFileSync(join(configDir, "nes", "retroarch.cfg"), "utf8");
  const updated = await updateEmulatorConfig(
    "nes",
    { video_smooth: "false", rewind_enable: "true", new_key: "x y" },
    configDir,
  );
  assert.match(updated, /^Updated: .*configs\/nes\/retroarch\.cfg$/m);
  assert.match(updated, /^Settings set: video_smooth, rewind_enable, new_key$/m);
  const backupMatch = /^Backup: (.+\.bak\.\d+)$/m.exec(updated);
  assert.ok(backupMatch, "expected a backup path");
  assert.equal(readFileSync(backupMatch[1], "utf8"), original);
  const content = readFileSync(join(configDir, "nes", "retroarch.cfg"), "utf8");
  assert.match(content, /^video_smooth = "false"$/m);
  assert.match(content, /^rewind_enable = "true"$/m);
  assert.match(content, /^custom_key = "abc"$/m);
  assert.match(content, /^new_key = "x y"$/m);
  assert.equal(content.match(/^video_smooth/gm)?.length, 1);

  const created = await updateEmulatorConfig("snes", { video_smooth: "true" }, configDir);
  assert.match(created, /^Backup: \(no previous file\)$/m);
  assert.ok(existsSync(join(configDir, "snes", "retroarch.cfg")));

  await assert.rejects(() => updateEmulatorConfig("nes", {}, configDir), /settings must contain at least one key/);
  await assert.rejects(() => updateEmulatorConfig("nes", { "Bad-Key": "x" }, configDir), /Setting name "Bad-Key" must use lower-case letters/);
  await assert.rejects(() => updateEmulatorConfig("nes", { video_smooth: "a\nb" }, configDir), /must be one line/);
  await assert.rejects(() => updateEmulatorConfig("nes", { video_smooth: "x".repeat(501) }, configDir), /must be one line/);
  await assert.rejects(() => updateEmulatorConfig("nes", { video_smooth: "true" }, " "), /configDir must be 1 to 4096 characters/);
});

test("backs up a config file next to it or in a backup directory", async (t) => {
  const { esSystemsPath, dir } = makeFixture(t);
  const content = readFileSync(esSystemsPath, "utf8");
  const output = await backupConfig(esSystemsPath);
  assert.match(output, /^Backup written: .*es_systems\.cfg\.bak\.\d+$/m);
  assert.match(output, /^Size: \d+ bytes$/m);
  const backupPath = /^Backup written: (.+)$/m.exec(output)?.[1];
  assert.ok(backupPath);
  assert.equal(readFileSync(backupPath, "utf8"), content);

  const backupDir = join(dir, "backups", "nested");
  const inDir = await backupConfig(esSystemsPath, backupDir);
  assert.match(inDir, new RegExp(`^Backup written: .*backups.*es_systems\\.cfg\\.bak\\.\\d+$`, "m"));
  assert.equal(readFileSync(join(backupDir, readdirSync(backupDir)[0]), "utf8"), content);

  await assert.rejects(() => backupConfig(join(dir, "missing.cfg")), /path not found/);
  await assert.rejects(() => backupConfig(dir), /path is not a file/);
});

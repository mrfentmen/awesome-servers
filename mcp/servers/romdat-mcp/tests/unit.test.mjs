import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  parseDat,
  hashFile,
  verifyFile,
  identifyFile,
  findMissing,
  exportReport,
} from "../dist/dat.js";

const DAT_XML = `<?xml version="1.0"?>
<datafile>
  <header>
    <name>Test DAT &amp; Friends</name>
    <description>Test DAT</description>
    <version>2026-12-01</version>
    <date>2026-12-01</date>
    <author>Tester</author>
    <homepage>https://example.com</homepage>
  </header>
  <game name="Alpha">
    <description>Alpha (USA)</description>
    <rom name="alpha.bin" size="9" crc="CBF43926" md5="25F9E794323B453885F5181F1B624D0B" sha1="F7C3BC1D808E04732ADF679965CCC34CA7AE3441" status="verified"/>
  </game>
  <game name="Beta">
    <description>Beta (Europe)</description>
    <rom name="beta.bin" size="4" crc="deadbeef" md5="00000000000000000000000000000000" sha1="0000000000000000000000000000000000000000"/>
  </game>
</datafile>
`;

const OTHER_XML = `<?xml version="1.0"?>
<datafile>
  <header><name>Other DAT</name></header>
  <game name="Delta">
    <rom name="delta.bin" size="4" crc="00000000"/>
  </game>
</datafile>
`;

const CRC_ONLY_XML = `<?xml version="1.0"?>
<datafile>
  <header><name>CRC Only</name></header>
  <game name="Gamma">
    <rom name="gamma.bin" size="9" crc="cbf43926"/>
  </game>
</datafile>
`;

function makeFixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "romdat-mcp-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const datDir = join(dir, "dats");
  const romDir = join(dir, "roms");
  mkdirSync(datDir);
  mkdirSync(romDir);
  const datPath = join(datDir, "test.dat");
  const alphaPath = join(romDir, "alpha.bin");
  writeFileSync(datPath, DAT_XML);
  writeFileSync(alphaPath, "123456789");
  return { dir, datDir, romDir, datPath, alphaPath };
}

test("parses a Logiqx DAT header and games", async (t) => {
  const { datPath, dir } = makeFixture(t);
  const output = await parseDat(datPath);
  assert.match(output, /^DAT: Test DAT & Friends$/m);
  assert.match(output, /^Description: Test DAT$/m);
  assert.match(output, /^Version: 2026-12-01$/m);
  assert.match(output, /^Date: 2026-12-01$/m);
  assert.match(output, /^Author: Tester$/m);
  assert.match(output, /^Homepage: https:\/\/example\.com$/m);
  assert.match(output, /^Games: 2$/m);
  assert.match(output, /^ROM entries: 2$/m);
  assert.match(output, /^Total ROM size: 13 bytes$/m);
  assert.match(output, /^Sample games:$/m);
  assert.match(output, /^- Alpha \(1 ROM\)$/m);
  assert.match(output, /^- Beta \(1 ROM\)$/m);

  const badPath = join(dir, "bad.dat");
  writeFileSync(badPath, "not xml at all");
  await assert.rejects(() => parseDat(badPath), /not valid Logiqx XML/);

  const datOnly = join(dir, "empty.dat");
  writeFileSync(datOnly, "<datafile><header><name>Empty</name></header></datafile>");
  await assert.rejects(() => parseDat(datOnly), /No game entries found in DAT file/);

  await assert.rejects(() => parseDat(join(dir, "missing.dat")), /DAT file not found/);
  await assert.rejects(() => parseDat(dir), /DAT file is not a file/);
  await assert.rejects(() => parseDat(" "), /DAT file must be 1 to 4096 characters/);
});

test("hashes files with CRC32, MD5, SHA1, and SHA256", async (t) => {
  const { alphaPath, dir } = makeFixture(t);
  const output = await hashFile(alphaPath);
  assert.match(output, new RegExp(`^File: ${alphaPath.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")}$`, "m"));
  assert.match(output, /^Size: 9 bytes$/m);
  assert.match(output, /^CRC32: cbf43926$/m);
  assert.match(output, /^MD5: 25f9e794323b453885f5181f1b624d0b$/m);
  assert.match(output, /^SHA1: f7c3bc1d808e04732adf679965ccc34ca7ae3441$/m);
  assert.match(output, /^SHA256: 15e2b0d3c33891ebb0f1ef609ec419420c20e320ce94c65fbc8c3312448eb225$/m);

  const emptyPath = join(dir, "empty.bin");
  writeFileSync(emptyPath, "");
  const empty = await hashFile(emptyPath);
  assert.match(empty, /^Size: 0 bytes$/m);
  assert.match(empty, /^CRC32: 00000000$/m);
  assert.match(empty, /^MD5: d41d8cd98f00b204e9800998ecf8427e$/m);
  assert.match(empty, /^SHA1: da39a3ee5e6b4b0d3255bfef95601890afd80709$/m);

  await assert.rejects(() => hashFile(join(dir, "missing.bin")), /File not found/);
});

test("verifies a file against a DAT and explains mismatches", async (t) => {
  const { datPath, alphaPath, dir } = makeFixture(t);
  const output = await verifyFile(datPath, alphaPath);
  assert.match(output, /^Size: 9 bytes$/m);
  assert.match(output, /^DAT: Test DAT & Friends$/m);
  assert.match(output, /^Result: MATCH \(1 entry\)$/m);
  assert.match(output, /^Game: Alpha$/m);
  assert.match(output, /^ROM: alpha\.bin$/m);
  assert.match(output, /^Matched by: sha1, md5, crc32$/m);

  const otherPath = join(dir, "hello.bin");
  writeFileSync(otherPath, "hello");
  const noMatch = await verifyFile(datPath, otherPath);
  assert.match(noMatch, /^Result: NO MATCH$/m);
  assert.match(noMatch, /No ROM entry in this DAT matches the file size or hashes\./);

  const sameSizePath = join(dir, "almost.bin");
  writeFileSync(sameSizePath, "123456780");
  const sameSize = await verifyFile(datPath, sameSizePath);
  assert.match(sameSize, /^Result: NO MATCH$/m);
  assert.match(sameSize, /Size matches 1 ROM entry, but no hash matched\./);

  const crcDat = join(dir, "crc.dat");
  writeFileSync(crcDat, CRC_ONLY_XML);
  const crcOnly = await verifyFile(crcDat, alphaPath);
  assert.match(crcOnly, /^Result: MATCH \(1 entry\)$/m);
  assert.match(crcOnly, /^Game: Gamma$/m);
  assert.match(crcOnly, /^Matched by: crc32$/m);

  await assert.rejects(() => verifyFile(datPath, join(dir, "missing.bin")), /File not found/);
});

test("identifies a file against one DAT or a directory of DATs", async (t) => {
  const { datDir, datPath, alphaPath, dir } = makeFixture(t);
  const single = await identifyFile(alphaPath, datPath);
  assert.match(single, /^Result: MATCH$/m);
  assert.match(single, /^Game: Alpha$/m);
  assert.match(single, /^ROM: alpha\.bin$/m);
  assert.match(single, /^Matched by: sha1, md5, crc32$/m);
  assert.match(single, /^DAT: Test DAT & Friends \(/m);

  writeFileSync(join(datDir, "other.xml"), OTHER_XML);
  writeFileSync(join(datDir, "notes.txt"), "ignore me");
  const fromDir = await identifyFile(alphaPath, datDir);
  assert.match(fromDir, /^Result: MATCH$/m);
  assert.match(fromDir, /^Game: Alpha$/m);

  const unknownPath = join(dir, "unknown.bin");
  writeFileSync(unknownPath, "hello");
  const noMatch = await identifyFile(unknownPath, datDir);
  assert.match(noMatch, /^Result: NO MATCH$/m);
  assert.match(noMatch, /No DAT in 2 files matched the file hashes\./);

  const emptyDir = join(dir, "empty-dats");
  mkdirSync(emptyDir);
  writeFileSync(join(emptyDir, "readme.md"), "no dats");
  await assert.rejects(() => identifyFile(alphaPath, emptyDir), /No \.dat or \.xml files found in directory/);
  await assert.rejects(() => identifyFile(alphaPath, join(dir, "missing-dir")), /DAT path not found/);
});

test("finds missing ROM entries and extra files in a directory", async (t) => {
  const { datPath, romDir, alphaPath, dir } = makeFixture(t);
  const output = await findMissing(datPath, romDir);
  assert.match(output, /^DAT: Test DAT & Friends$/m);
  assert.match(output, /^Files scanned: 1$/m);
  assert.match(output, /^Matched ROMs: 1 of 2$/m);
  assert.match(output, /^Missing ROMs: 1$/m);
  assert.match(output, /^Extra files not in DAT: 0$/m);
  assert.match(output, /^Missing list:$/m);
  assert.match(output, /^- Beta \| beta\.bin \| 4 bytes$/m);

  writeFileSync(join(romDir, "notes.txt"), "extra");
  const withExtra = await findMissing(datPath, romDir);
  assert.match(withExtra, /^Extra files not in DAT: 1$/m);

  const emptyDir = join(dir, "empty-roms");
  mkdirSync(emptyDir);
  const empty = await findMissing(datPath, emptyDir, 1);
  assert.match(empty, /^Missing ROMs: 2$/m);
  assert.match(empty, /^- Alpha \| alpha\.bin \| 9 bytes$/m);
  assert.match(empty, /\.\.\. 1 more missing\. Raise limit or use export_report\./);

  const gammaDat = join(dir, "gamma.dat");
  writeFileSync(gammaDat, CRC_ONLY_XML);
  const complete = await findMissing(gammaDat, romDir);
  assert.match(complete, /^Missing ROMs: 0$/m);
  assert.match(complete, /All DAT ROM entries matched a file\./);

  await assert.rejects(() => findMissing(datPath, romDir, 0), /limit must be an integer from 1 to 500/);
  await assert.rejects(() => findMissing(datPath, join(dir, "missing-roms")), /ROM directory not found/);
  await assert.rejects(() => findMissing(datPath, alphaPath), /ROM directory is not a directory/);
});

test("exports markdown and JSON reports and guards the DAT file", async (t) => {
  const { datPath, romDir, dir } = makeFixture(t);
  writeFileSync(join(romDir, "notes.txt"), "extra");

  const mdPath = join(dir, "report.md");
  const md = await exportReport(datPath, romDir, mdPath, "markdown");
  assert.match(md, /^Report written: .*report\.md \(markdown\)$/m);
  assert.match(md, /^Files scanned: 2$/m);
  assert.match(md, /^Matched ROMs: 1 of 2$/m);
  assert.match(md, /^Missing ROMs: 1$/m);
  assert.match(md, /^Extra files not in DAT: 1$/m);
  const mdText = readFileSync(mdPath, "utf8");
  assert.match(mdText, /^# ROM DAT verification report$/m);
  assert.match(mdText, /^- alpha\.bin -> Alpha \/ alpha\.bin \(sha1, md5, crc32\)$/m);
  assert.match(mdText, /^- Beta \/ beta\.bin \(4 bytes\)$/m);
  assert.match(mdText, /^- notes\.txt$/m);

  const jsonPath = join(dir, "report.json");
  const json = await exportReport(datPath, romDir, jsonPath, "json");
  assert.match(json, /^Report written: .*report\.json \(json\)$/m);
  const parsed = JSON.parse(readFileSync(jsonPath, "utf8"));
  assert.equal(parsed.dat.name, "Test DAT & Friends");
  assert.equal(parsed.dat.version, "2026-12-01");
  assert.deepEqual(parsed.summary, {
    games: 2,
    romEntries: 2,
    filesScanned: 2,
    matchedRoms: 1,
    missingRoms: 1,
    extraFiles: 1,
  });
  assert.deepEqual(parsed.matched, [
    { file: "alpha.bin", game: "Alpha", rom: "alpha.bin", matchedBy: ["sha1", "md5", "crc32"] },
  ]);
  assert.deepEqual(parsed.missing, [{ game: "Beta", rom: "beta.bin", size: 4 }]);
  assert.deepEqual(parsed.extraFiles, ["notes.txt"]);

  await assert.rejects(
    () => exportReport(datPath, romDir, datPath, "json"),
    /Refusing to overwrite the DAT file with a report/,
  );
  await assert.rejects(() => exportReport(datPath, romDir, join(dir, "x.txt"), "xml"), /format must be "markdown" or "json"/);
  await assert.rejects(() => exportReport(datPath, romDir, dir, "json"), /outputPath is a directory/);
});

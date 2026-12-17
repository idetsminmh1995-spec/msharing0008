import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import test from "node:test";
import { zipSync, strToU8 } from "fflate";
import {
  readGuitarPro,
  readGuitarProPackage,
  readMscz,
  readMusicFile,
  readMusicXml,
  validateScore,
} from "../dist/index.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const cataloguePath = fileURLToPath(new URL("../../Notation Doc/DIAGNOSTICS.md", import.meta.url));

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, files);
    else if (path.endsWith(".ts")) files.push(path);
  }
  return files;
}

function sourceCatalogue() {
  const codes = new Map();
  const add = (code, severity, file) => {
    if (!codes.has(code)) codes.set(code, { severities: new Set(), files: new Set(), sites: 0 });
    const entry = codes.get(code);
    entry.severities.add(severity);
    entry.files.add(file);
    entry.sites += 1;
  };
  for (const path of walk(join(root, "src"))) {
    const source = readFileSync(path, "utf8");
    const relative = path.slice(root.length);
    for (const match of source.matchAll(/code:\s*"([A-Z0-9_]+)"/g)) {
      const window = source.slice(match.index, match.index + 240);
      add(match[1], /severity:\s*"(error|warning|info)"/.exec(window)?.[1] ?? "error", relative);
    }
    for (const match of source.matchAll(/\.add\("([A-Z0-9_]+)"/g)) add(match[1], "error", relative);
  }
  return codes;
}

function documentedCatalogue() {
  const text = readFileSync(cataloguePath, "utf8");
  const rows = [...text.matchAll(/^\| `([A-Z0-9_]+)` \| ([^|]+) \| ([^|]+) \| (\d+) \|$/gm)];
  const codes = new Map();
  for (const row of rows) {
    codes.set(row[1], {
      severities: row[2].split(",").map((value) => value.trim()),
      files: [...row[3].matchAll(/`([^`]+)`/g)].map((match) => match[1]),
      sites: Number(row[4]),
    });
  }
  return codes;
}

test("diagnostics audit: the catalogue covers every emitted code and severity exactly", () => {
  const source = sourceCatalogue();
  const documented = documentedCatalogue();
  assert.deepEqual([...documented.keys()].sort(), [...source.keys()].sort(), "DIAGNOSTICS.md is stale");
  for (const [code, entry] of source) {
    const row = documented.get(code);
    assert.ok(row !== undefined, `${code} is missing from DIAGNOSTICS.md`);
    assert.deepEqual([...row.severities].sort(), [...entry.severities].sort(), `${code} severity`);
    assert.equal(row.sites, entry.sites, `${code} site count`);
    for (const file of row.files) assert.ok(existsSync(join(root, file)), `${code} names missing ${file}`);
  }
});

test("diagnostics audit: every diagnostic literal has a stable code, severity and message", () => {
  for (const path of walk(join(root, "src"))) {
    const source = readFileSync(path, "utf8");
    for (const match of source.matchAll(/code:\s*"([A-Z0-9_]+)"/g)) {
      assert.match(match[1], /^[A-Z][A-Z0-9_]+$/, `${path} has a malformed code ${match[1]}`);
      const window = source.slice(match.index, match.index + 240);
      assert.match(window, /severity:\s*"(error|warning|info)"/, `${match[1]} in ${path} has no severity`);
      assert.match(window, /message:\s*\S/, `${match[1]} in ${path} has no message`);
    }
  }
});

test("diagnostics audit: representative recovery codes keep their severity", () => {
  const expect = (result, code, severity) => {
    assert.ok(result.diagnostics.some((diagnostic) => diagnostic.code === code && diagnostic.severity === severity), `expected ${code}/${severity}, got ${result.diagnostics.map((diagnostic) => `${diagnostic.code}/${diagnostic.severity}`).join(", ")}`);
  };
  expect(readMscz(zipSync({ "notes.txt": strToU8("not a score") })), "MSCZ_WITHOUT_SCORE", "error");
  expect(readMusicFile(zipSync({ "notes.txt": strToU8("not a score") }), { filename: "broken.mxl" }), "MXL_WITHOUT_SCORE", "error");
  expect(readMusicXml("<score-partwise version=\"4.0\"><part-list></part-list></score-partwise>"), "MUSICXML_NO_PARTS", "error");
  expect(readMusicXml("<not-a-score/>"), "UNSUPPORTED_MUSICXML_ROOT", "error");
  expect(readMusicXml(""), "XML_NO_ROOT", "error");
  expect(readGuitarPro(new Uint8Array([1, 2, 3, 4])), "GP_HEADER_INVALID", "error");
  expect(readGuitarProPackage(zipSync({ "notes.txt": strToU8("not a package") })), "GPIF_MISSING", "error");
  expect(readMusicXml("<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name>X</part-name></score-part></part-list><part id=\"P1\"><measure number=\"1\"><attributes><divisions>1</divisions><clef><sign>Z</sign><line>9</line></clef></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note></measure></part></score-partwise>"), "MUSICXML_UNSUPPORTED_CLEF", "warning");
  expect(readMusicXml("<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name>X</part-name></score-part></part-list><part id=\"P1\"><measure number=\"1\"><attributes><divisions>1</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><type>blah</type></note></measure></part></score-partwise>"), "UNSUPPORTED_DURATION_TYPE", "warning");
  expect({ diagnostics: validateScore(null) }, "INVALID_SCORE", "error");
  const extreme = readMusicXml("<score-partwise version=\"4.0\"><part-list><score-part id=\"P1\"><part-name>X</part-name></score-part></part-list><part id=\"P1\"><measure number=\"1\"><attributes><divisions>1</divisions><transpose><chromatic>1000</chromatic><diatonic>1000</diatonic></transpose></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note></measure></part></score-partwise>");
  expect(extreme, "INVALID_TRANSPOSE", "warning");
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { strFromU8, unzipSync } from "fflate";
import { children, descendants, parseXml, readMuseScore, readMusicFile, textOf, attribute, child } from "../dist/index.js";

const root = fileURLToPath(new URL("./corpus/musescore", import.meta.url));
const files = [
  "bantock-under-the-moon.mscx",
  "beach-take-o-take.mscx",
  "beethoven-bitten.mscx",
  "beethoven-die-liebe-des-naechsten.mscx",
  "beethoven-vom-tode.mscx",
  "musescore4-ensemble-enharmonics.mscx",
  "wolf-der-musikant.mscx",
  "wolf-der-soldat-ii.mscx",
  "wolf-verschwiegene-liebe.mscx",
];
const STEP = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
const MIDI_STEP = ["C", "C", "D", "D", "E", "F", "F", "G", "G", "A", "A", "B"];

function xmlOf(bytes, filename) {
  if (!filename.endsWith(".mscz")) return strFromU8(bytes);
  const entries = unzipSync(bytes);
  const name = Object.keys(entries).find((entry) => entry.endsWith(".mscx"));
  assert.ok(name, `${filename} has no .mscx entry`);
  return strFromU8(entries[name]);
}

function clefOf(text) {
  const value = text.trim();
  if (value.startsWith("F")) return { sign: "F", line: 4 };
  if (value.startsWith("C")) return { sign: "C", line: 3 };
  if (value.startsWith("PERC")) return { sign: "percussion", line: 2 };
  return { sign: "G", line: 2 };
}

function clefOfElement(element) {
  const text = textOf(child(element, "concertClefType")) || textOf(child(element, "clefType")) || textOf(child(element, "transposingClefType"));
  return text.length === 0 ? undefined : clefOf(text);
}

function sameClef(left, right) {
  return left.sign === right.sign && (left.line ?? 0) === (right.line ?? 0) && (left.octaveChange ?? 0) === (right.octaveChange ?? 0);
}

function midiPitch(midi) {
  const octave = Math.floor(midi / 12) - 1;
  const pitchClass = ((midi % 12) + 12) % 12;
  return { step: MIDI_STEP[pitchClass], octave };
}

function bottomDiatonic(clef) {
  const line = clef.line ?? (clef.sign === "F" ? 4 : clef.sign === "C" ? 3 : 2);
  const reference = clef.sign === "F" ? 3 * 7 + STEP.F : clef.sign === "C" ? 4 * 7 + STEP.C : 4 * 7 + STEP.G;
  return reference - 2 * (line - 1);
}

function ledgerLines(pitch, clef) {
  const step = ((pitch.octave * 7 + STEP[pitch.step]) - bottomDiatonic(clef)) * 0.5;
  if (step > 4) return Math.floor(step - 4);
  if (step < 0) return Math.floor(-step);
  return 0;
}

function declaredClefs(score) {
  const result = new Map();
  for (const part of children(score, "Part")) {
    const ids = children(part, "Staff").map((staff) => Number(attribute(staff, "id"))).filter(Number.isInteger);
    for (const staff of children(part, "Staff")) {
      const id = Number(attribute(staff, "id"));
      const text = textOf(child(staff, "defaultClef")).trim();
      if (Number.isInteger(id) && text.length > 0) result.set(id, clefOf(text));
    }
    for (const instrument of children(part, "Instrument")) {
      for (const clef of children(instrument, "clef")) {
        const index = Number(attribute(clef, "staff") ?? "1");
        const id = ids[index - 1];
        if (Number.isInteger(index) && id !== undefined && !result.has(id)) result.set(id, clefOf(textOf(clef)));
      }
    }
  }
  return result;
}

function notesBefore(measures, limit) {
  const pitches = [];
  for (let index = 0; index < limit; index += 1) {
    for (const note of descendants(measures[index], "Note")) {
      const midi = Number(textOf(child(note, "pitch")));
      if (Number.isInteger(midi) && midi >= 0 && midi <= 127) pitches.push(midiPitch(midi));
    }
  }
  return pitches;
}

function inferInitial(measures, declared) {
  const firstClef = measures.findIndex((measure) => descendants(measure, "Clef").length > 0);
  if (firstClef === 0) return clefOfElement(descendants(measures[0], "Clef")[0]);
  const pitches = notesBefore(measures, firstClef < 0 ? measures.length : firstClef);
  const candidates = [declared, { sign: "G", line: 2 }, { sign: "F", line: 4 }].filter(Boolean);
  if (pitches.length === 0) return declared ?? { sign: "G", line: 2 };
  const scored = candidates.map((clef) => ({ clef, cost: pitches.reduce((sum, pitch) => sum + ledgerLines(pitch, clef), 0) }));
  const best = Math.min(...scored.map((entry) => entry.cost));
  const winners = scored.filter((entry) => entry.cost === best);
  return (declared !== undefined && winners.some((entry) => sameClef(entry.clef, declared)) ? declared : winners[0].clef);
}

function walk(element) {
  const found = [];
  for (const node of element.children) {
    if (typeof node === "string") continue;
    found.push(node, ...walk(node));
  }
  return found;
}
function startsWithClef(measure) {
  for (const element of walk(measure)) {
    const name = element.name.replace(/^.*:/, "");
    if (name === "Clef") return true;
    if (name === "Chord" || name === "Rest") return false;
  }
  return false;
}

function openingLedgerRisk(measures, clef, limit) {
  let bars = 0;
  let worst = 0;
  for (let index = 0; index < limit; index += 1) {
    let measureWorst = 0;
    for (const note of descendants(measures[index], "Note")) {
      const midi = Number(textOf(child(note, "pitch")));
      if (Number.isInteger(midi) && midi >= 0 && midi <= 127) measureWorst = Math.max(measureWorst, ledgerLines(midiPitch(midi), clef));
    }
    worst = Math.max(worst, measureWorst);
    if (measureWorst > 3) bars += 1;
  }
  return { bars, worst };
}

function expectedClefs(staff, declared) {
  const measures = children(staff, "Measure");
  let current = inferInitial(measures, declared);
  const starts = [];
  for (const measure of measures) {
    const clefs = descendants(measure, "Clef").map(clefOfElement).filter(Boolean);
    if (clefs.length > 0 && startsWithClef(measure)) current = clefs[0];
    starts.push(current);
    if (clefs.length > 0) current = clefs[clefs.length - 1];
  }
  return starts;
}

test("every MuseScore staff keeps the source's clef sequence and a plausible opening", () => {
  for (const name of files) {
    const bytes = new Uint8Array(readFileSync(`${root}/${name}`));
    const parsed = parseXml(xmlOf(bytes, name));
    const score = descendants(parsed.root, "Score")[0];
    assert.ok(score, `${name} has no Score`);
    const declared = declaredClefs(score);
    const read = readMusicFile(bytes, { filename: name });
    const staves = new Map(read.score.parts.flatMap((part) => part.staves).map((staff) => [staff.number, staff]));
    for (const staff of children(score, "Staff").filter((element) => children(element, "Measure").length > 0)) {
      const number = Number(attribute(staff, "id"));
      const expected = expectedClefs(staff, declared.get(number));
      const actual = staves.get(number);
      assert.ok(actual, `${name} staff ${number} is missing`);
      assert.equal(actual.measures.length, expected.length, `${name} staff ${number} measure count`);
      expected.forEach((clef, index) => {
        assert.deepEqual(actual.measures[index].attributes.clef, clef, `${name} staff ${number} measure ${index + 1} clef`);
      });
      const measures = children(staff, "Measure");
      const firstClef = measures.findIndex((measure) => descendants(measure, "Clef").length > 0);
      const opening = Math.min(firstClef < 0 ? measures.length : firstClef, 8);
      const actualInitial = actual.measures[0]?.attributes.clef;
      if (actualInitial === undefined) continue;
      const risk = openingLedgerRisk(measures, actualInitial, opening);
      if (risk.bars <= 1) continue;
      const better = [declared.get(number), { sign: "G", line: 2 }, { sign: "F", line: 4 }]
        .filter((candidate) => candidate !== undefined && !sameClef(candidate, actualInitial))
        .map((candidate) => ({ candidate, risk: openingLedgerRisk(measures, candidate, opening) }))
        .filter((entry) => entry.risk.bars <= 1);
      assert.deepEqual(better, [], `${name} staff ${number}: ${actualInitial.sign}${actualInitial.line ?? ""} needs >3 ledger lines for ${risk.bars} opening bars, but ${better.map((entry) => `${entry.candidate.sign}${entry.candidate.line ?? ""}`).join("/")} would not`);
    }
  }
});

test("a MuseScore staff whose source does not decide the opening clef is diagnosed", () => {
  const empty = readMuseScore(`<museScore><Score><Staff id="1"><Measure><voice><Rest><durationType>measure</durationType><duration>1/1</duration></Rest></voice></Measure></Staff></Score></museScore>`);
  assert.ok(empty.diagnostics.some((diagnostic) => diagnostic.code === "MSCX_CLEF_AMBIGUOUS"));
  const declared = readMuseScore(`<museScore><Score><Part><Staff id="1"><defaultClef>F</defaultClef></Staff></Part><Staff id="1"><Measure><voice><Rest><durationType>measure</durationType><duration>1/1</duration></Rest></voice></Measure></Staff></Score></museScore>`);
  assert.equal(declared.diagnostics.some((diagnostic) => diagnostic.code === "MSCX_CLEF_AMBIGUOUS"), false);
  assert.deepEqual(declared.score.parts[0].staves[0].measures[0].attributes.clef, { sign: "F", line: 4 });
});

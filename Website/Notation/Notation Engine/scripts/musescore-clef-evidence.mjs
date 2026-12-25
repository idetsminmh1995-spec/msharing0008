import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { strFromU8, unzipSync } from "fflate";
import { attribute, child, children, descendants, parseXml, readMusicFile, textOf } from "../dist/index.js";

const root = fileURLToPath(new URL("../test/corpus/musescore/", import.meta.url));
const files = readdirSync(root).filter((name) => name.endsWith(".mscx") || name.endsWith(".mscz")).sort();
const STEP = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
const MIDI_STEP = ["C", "C", "D", "D", "E", "F", "F", "G", "G", "A", "A", "B"];

function xmlOf(bytes, filename) {
  if (!filename.endsWith(".mscz")) return strFromU8(bytes);
  const entries = unzipSync(bytes);
  const name = Object.keys(entries).find((entry) => entry.endsWith(".mscx"));
  if (name === undefined) throw new Error(`${filename} has no .mscx entry`);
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
  return { step: MIDI_STEP[((midi % 12) + 12) % 12], octave: Math.floor(midi / 12) - 1 };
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
      if (Number.isInteger(midi) && midi >= 0 && midi <= 127) pitches.push(midi);
    }
  }
  return pitches;
}

function noteName(midi) {
  const pitch = midiPitch(midi);
  return `${pitch.step}${pitch.octave}`;
}

function clefName(clef) {
  if (clef === undefined) return "none";
  return `${clef.sign}${clef.line ?? ""}${clef.octaveChange === undefined ? "" : ` (${clef.octaveChange > 0 ? "+" : ""}${clef.octaveChange})`}`;
}

function inferInitial(measures, declared) {
  const firstClef = measures.findIndex((measure) => descendants(measure, "Clef").length > 0);
  if (firstClef === 0) return { clef: clefOfElement(descendants(measures[0], "Clef")[0]), rule: "explicit first clef", firstClef };
  const midis = notesBefore(measures, firstClef < 0 ? measures.length : firstClef);
  const pitches = midis.map(midiPitch);
  const candidates = [declared, { sign: "G", line: 2 }, { sign: "F", line: 4 }].filter(Boolean);
  if (pitches.length === 0) return { clef: declared ?? { sign: "G", line: 2 }, rule: declared === undefined ? "no pitch evidence: G2 fallback" : "no pitch evidence: instrument default", firstClef, pitches: [], midis: [] };
  const scored = candidates.map((clef) => ({ clef, cost: pitches.reduce((sum, pitch) => sum + ledgerLines(pitch, clef), 0) }));
  const best = Math.min(...scored.map((entry) => entry.cost));
  const winners = scored.filter((entry) => entry.cost === best);
  const chosen = declared !== undefined && winners.some((entry) => sameClef(entry.clef, declared)) ? declared : winners[0].clef;
  return { clef: chosen, rule: chosen === declared ? "instrument default wins tie" : `${clefName(chosen)} has fewest ledger lines`, firstClef, pitches, midis, scored };
}

const rows = [];
for (const name of files) {
  const bytes = new Uint8Array(readFileSync(`${root}${name}`));
  const parsed = parseXml(xmlOf(bytes, name));
  const score = descendants(parsed.root, "Score")[0];
  const declared = declaredClefs(score);
  const read = readMusicFile(bytes, { filename: name });
  const staves = new Map(read.score.parts.flatMap((part) => part.staves).map((staff) => [staff.number, staff]));
  for (const staff of children(score, "Staff").filter((element) => children(element, "Measure").length > 0)) {
    const number = Number(attribute(staff, "id"));
    const measures = children(staff, "Measure");
    const firstClef = measures.findIndex((measure) => descendants(measure, "Clef").length > 0);
    if (firstClef === 0) continue;
    const result = inferInitial(measures, declared.get(number));
    const actual = staves.get(number)?.measures[0]?.attributes.clef;
    const midis = result.midis ?? [];
    const range = midis.length === 0 ? "no notes" : `${noteName(Math.min(...midis))}–${noteName(Math.max(...midis))} (MIDI ${Math.min(...midis)}–${Math.max(...midis)})`;
    const ledger = (result.scored ?? []).map((entry) => `${clefName(entry.clef)}=${entry.cost}`).join(", ") || "n/a";
    const explicit = firstClef < 0 ? "none" : `bar ${firstClef + 1}: ${clefName(clefOfElement(descendants(measures[firstClef], "Clef")[0]))}`;
    rows.push({ file: name, staff: number, declared: clefName(declared.get(number)), explicit, range, ledger, rule: result.rule, actual: clefName(actual), ambiguous: read.diagnostics.some((diagnostic) => diagnostic.code === "MSCX_CLEF_AMBIGUOUS") ? "yes" : "no" });
  }
}

const lines = [
  "# MuseScore opening-clef evidence",
  "",
  "Every MuseScore corpus staff whose first measure does not state a clef. The",
  "instrument default is the Part's `defaultClef` or the Instrument's `<clef>`.",
  "The first explicit clef is the first `<Clef>` in a later measure, or `none`.",
  "The pitch range is the notes before that clef. The ledger cost is the sum of",
  "ledger lines for the declared clef, G2 and F4; the lowest cost wins, and the",
  "declared clef wins a tie.",
  "",
  "| File | Staff | Instrument default | First explicit clef | First-bars pitch range | Ledger cost | Rule choice | Engine clef | Ambiguous diagnostic |",
  "| --- | ---: | --- | --- | --- | --- | --- | --- | --- |",
  ...rows.map((row) => `| ${row.file} | ${row.staff} | ${row.declared} | ${row.explicit} | ${row.range} | ${row.ledger} | ${row.rule} | ${row.actual} | ${row.ambiguous} |`),
  "",
  `Staffs with no explicit opening clef: ${rows.length}.`,
  "",
  "The same inference is exercised by `test/musescore-clef-oracle.test.mjs` and",
  "by the synthetic cases in `test/musescore-clef-synthetic.test.mjs`.",
  "",
];
const out = `${fileURLToPath(new URL("..", import.meta.url))}../Notation Doc/MUSESCORE_CLEF_EVIDENCE.md`;
writeFileSync(out, lines.join("\n"));
console.log(`wrote ${out} with ${rows.length} staffs`);

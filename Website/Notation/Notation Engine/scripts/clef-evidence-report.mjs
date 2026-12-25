import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { attribute, child, children, descendants, midiToPitch, parseXml, readMusicFile, textOf } from "../dist/index.js";

const root = fileURLToPath(new URL("../test/corpus/musescore/", import.meta.url));
const files = [
  "bantock-under-the-moon.mscx", "beach-take-o-take.mscx", "beethoven-bitten.mscx",
  "beethoven-die-liebe-des-naechsten.mscx", "beethoven-vom-tode.mscx",
  "musescore4-ensemble-enharmonics.mscx", "wolf-der-musikant.mscx",
  "wolf-der-soldat-ii.mscx", "wolf-verschwiegene-liebe.mscx",
];
const STEP = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };

function clefOf(text) {
  const value = text.trim().toUpperCase();
  if (value.startsWith("F")) return { sign: "F", line: 4 };
  if (value.startsWith("C")) return { sign: "C", line: 3 };
  if (value.startsWith("PERC")) return { sign: "percussion" };
  return { sign: "G", line: 2 };
}

function declaredClefs(score) {
  const result = new Map();
  for (const part of children(score, "Part")) {
    const ids = children(part, "Staff").map((staff) => Number(attribute(staff, "id"))).filter(Number.isInteger);
    for (const staff of children(part, "Staff")) {
      const id = Number(attribute(staff, "id"));
      const text = textOf(child(staff, "defaultClef")).trim();
      if (Number.isInteger(id) && text.length > 0) result.set(id, text);
    }
    for (const instrument of children(part, "Instrument")) {
      for (const clef of children(instrument, "clef")) {
        const index = Number(attribute(clef, "staff") ?? "1");
        const id = ids[index - 1];
        if (Number.isInteger(index) && id !== undefined && !result.has(id)) result.set(id, textOf(clef).trim());
      }
    }
  }
  return result;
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

export function clefEvidenceRows() {
const rows = [];
for (const name of files) {
  const parsed = parseXml(readFileSync(`${root}${name}`, "utf8"));
  const score = descendants(parsed.root, "Score")[0];
  const declared = declaredClefs(score);
  const read = readMusicFile(new Uint8Array(readFileSync(`${root}${name}`)), { filename: name });
  const modelStaves = new Map(read.score.parts.flatMap((part) => part.staves).map((staff) => [staff.number, staff]));
  for (const staff of children(score, "Staff").filter((element) => children(element, "Measure").length > 0)) {
    const id = Number(attribute(staff, "id"));
    const measures = children(staff, "Measure");
    const firstClef = measures.findIndex((measure) => descendants(measure, "Clef").length > 0);
    if (firstClef === 0) continue;
    const limit = firstClef < 0 ? measures.length : firstClef;
    const midis = [];
    for (let index = 0; index < limit; index += 1) {
      for (const note of descendants(measures[index], "Note")) {
        const midi = Number(textOf(child(note, "pitch")));
        if (Number.isInteger(midi) && midi >= 0 && midi <= 127) midis.push(midi);
      }
    }
    const firstClefText = firstClef < 0 ? "none" : `m${firstClef + 1} ${textOf(descendants(measures[firstClef], "Clef")[0] && child(descendants(measures[firstClef], "Clef")[0], "concertClefType")) || textOf(child(descendants(measures[firstClef], "Clef")[0], "clefType"))}`;
    const declaredText = declared.get(id) ?? "none";
    const range = midis.length === 0 ? "no notes" : `${midiToPitch(Math.min(...midis)).step}${midiToPitch(Math.min(...midis)).octave}–${midiToPitch(Math.max(...midis)).step}${midiToPitch(Math.max(...midis)).octave}`;
    const chosen = modelStaves.get(id)?.measures[0]?.attributes?.clef;
    const chosenText = chosen === undefined ? "missing" : `${chosen.sign}${chosen.line ?? ""}`;
    const maxLedger = midis.length === 0 || chosen === undefined ? 0 : Math.max(...midis.map((midi) => ledgerLines(midiToPitch(midi), chosen)));
    rows.push({ name, staff: id, declared: declaredText, firstClef: firstClefText, range, chosen: chosenText, maxLedger });
  }
}
return rows;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log("| File | Staff | Instrument default | First explicit clef | Notes before it | Rule choice | Max ledger lines |");
  console.log("| --- | ---: | --- | --- | --- | --- | ---: |");
  for (const row of clefEvidenceRows()) console.log(`| \`${row.name}\` | ${row.staff} | ${row.declared} | ${row.firstClef} | ${row.range} | ${row.chosen} | ${row.maxLedger} |`);
}

import assert from "node:assert/strict";
import test from "node:test";
import { engraveScore, exportMusicXml, parseMusicXml, renderScoreSvg, validateScore } from "../dist/index.js";

function documentFixture() {
  return {
    schemaVersion: 1,
    id: "phase-7-articulation-chord-score",
    title: "Articulation chord lanes",
    parts: [{
      id: "part-1",
      name: "Piano",
      staves: [{
        id: "staff-1",
        name: "part-1 staff 1",
        measures: [{
          id: "measure-1",
          number: 1,
          meter: { beats: 4, beatUnit: 4 },
          clef: { sign: "G", line: 2 },
          keySignature: { fifths: 0, mode: "major" },
          directions: [{ id: "above-words", kind: "text", value: "dolce", placement: "above" }],
          chordSymbols: [
            { id: "harmony-1", onsetPosition: { numerator: 0, denominator: 1 }, staffNumber: 1, root: { step: "C", alter: 0 }, quality: "major" },
            { id: "harmony-2", onsetPosition: { numerator: 0, denominator: 1 }, staffNumber: 1, root: { step: "F", alter: 0 }, quality: "minor-seventh" },
          ],
          voices: [{
            id: "voice-1",
            events: [{
              kind: "note",
              id: "note-1",
              onset: 0,
              onsetPosition: { numerator: 0, denominator: 1 },
              duration: { numerator: 1, denominator: 4 },
              pitch: { step: "C", alter: 0, octave: 4 },
              articulations: ["staccato", "accent"],
              lyricSyllables: [{ verse: "1", text: "la", syllabic: "single" }],
            }],
          }],
        }],
      }],
    }],
  };
}

function overlap(left, right) {
  return left.x < right.x + right.width && left.x + left.width > right.x
    && left.y < right.y + right.height && left.y + left.height > right.y;
}

test("places articulations, above directions, and close chord symbols in deterministic non-colliding lanes", () => {
  const document = documentFixture();
  assert.deepEqual(validateScore(document), []);
  const first = engraveScore(document);
  const second = engraveScore(document);
  assert.deepEqual(first, second);
  assert.deepEqual(first.diagnostics, []);

  const measure = first.geometry.staves[0].measures[0];
  const articulations = measure.marks.filter(({ kind }) => kind === "articulation");
  const directions = measure.marks.filter(({ kind }) => kind === "direction");
  const chords = measure.marks.filter(({ kind }) => kind === "chord-symbol");
  assert.deepEqual(articulations.map(({ sourceId }) => sourceId), ["note-1-articulation-1", "note-1-articulation-2"]);
  assert.deepEqual(chords.map(({ sourceId }) => sourceId), ["harmony-1", "harmony-2"]);
  assert.equal(directions[0].sourceId, "above-words");
  assert.equal(articulations.every(({ anchor }) => anchor.x === measure.voices[0].noteheads[0].center.x), true);
  assert.equal(chords[0].anchor.y < directions[0].anchor.y, true);
  assert.notEqual(chords[1].anchor.y, chords[0].anchor.y);
  for (const left of [...articulations, ...directions, ...chords]) {
    for (const right of [...articulations, ...directions, ...chords]) {
      if (left.sourceId !== right.sourceId) assert.equal(overlap(left.bounds, right.bounds), false, `${left.sourceId} overlaps ${right.sourceId}`);
    }
  }

  const svg = renderScoreSvg(first.geometry, { document }).svg;
  assert.match(svg, /data-source-id="harmony-1"/);
  assert.match(svg, /data-source-id="harmony-2"/);
  assert.match(svg, /data-source-id="note-1-articulation-1"/);
});

test("preserves the bounded articulation/chord-symbol semantic subset through MusicXML export and import", () => {
  const document = documentFixture();
  const exported = exportMusicXml(document);
  assert.deepEqual(exported.diagnostics, []);
  assert.match(exported.source, /<harmony>/);
  assert.match(exported.source, /<articulations>/);
  const reparsed = parseMusicXml(exported.source);
  assert.deepEqual(reparsed.diagnostics, []);
  const measure = reparsed.document.parts[0].staves[0].measures[0];
  assert.deepEqual(measure.chordSymbols.map(({ root, quality }) => ({ root, quality })), [
    { root: { step: "C", alter: 0 }, quality: "major" },
    { root: { step: "F", alter: 0 }, quality: "minor-seventh" },
  ]);
  assert.deepEqual(measure.voices[0].events[0].articulations, ["staccato", "accent"]);
  const geometry = engraveScore(reparsed.document);
  assert.deepEqual(geometry.diagnostics, []);
  assert.deepEqual(geometry.geometry, engraveScore(reparsed.document).geometry);
});

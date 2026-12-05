import assert from "node:assert/strict";
import test from "node:test";
import {
  chordSymbolLabel,
  engraveScore,
  MUSICXML_CHORD_QUALITIES,
  resolveChordQuality,
  validateScore,
} from "../dist/index.js";

function scoreWithQuality(quality) {
  return {
    schemaVersion: 1,
    id: "quality-score",
    title: "Quality",
    parts: [{
      id: "P1",
      name: "Piano",
      staves: [{
        id: "P1-S1",
        measures: [{
          id: "M1",
          number: 1,
          meter: { beats: 4, beatUnit: 4 },
          clef: { sign: "G", line: 2 },
          keySignature: { fifths: 0, mode: "major" },
          voices: [{ id: "V1", events: [{ kind: "note", id: "N1", duration: { numerator: 1, denominator: 1 }, pitch: { step: "C", alter: 0, octave: 4 } }] }],
          chordSymbols: [{ id: "H1", onsetPosition: { numerator: 0, denominator: 1 }, staffNumber: 1, root: { step: "C", alter: 0 }, quality, alterations: [{ degree: 9, alter: -1 }], bass: { step: "E", alter: -1 } }],
        }],
      }],
    }],
  };
}

test("resolves the bounded MusicXML chord-quality vocabulary and common aliases", () => {
  assert.ok(MUSICXML_CHORD_QUALITIES.includes("dominant-13th"));
  assert.deepEqual(resolveChordQuality("major-seventh"), { input: "major-seventh", canonical: "major-seventh", label: "Δ7", supported: true });
  assert.deepEqual(resolveChordQuality("maj7"), { input: "maj7", canonical: "major-seventh", label: "Δ7", supported: true });
  assert.deepEqual(resolveChordQuality("ø"), { input: "ø", canonical: "half-diminished", label: "ø7", supported: true });
  assert.equal(resolveChordQuality("unknown-quality").supported, false);
});

test("renders canonical chord labels while preserving degree and slash notation", () => {
  const symbol = scoreWithQuality("dominant-ninth").parts[0].staves[0].measures[0].chordSymbols[0];
  assert.equal(chordSymbolLabel(symbol), "C9♭9/E♭");
  const engraving = engraveScore(scoreWithQuality("dominant-ninth"));
  assert.equal(engraving.diagnostics.length, 0);
  assert.equal(engraving.geometry.staves[0].measures[0].marks.find(({ kind }) => kind === "chord-symbol").value, "C9♭9/E♭");
});

test("diagnoses quality values outside the bounded registry without dropping the chord symbol", () => {
  const diagnostics = validateScore(scoreWithQuality("future-quality"));
  assert.deepEqual(diagnostics.filter(({ code }) => code === "UNSUPPORTED_CHORD_SYMBOL_QUALITY").map(({ severity, message }) => ({ severity, message })), [{ severity: "warning", message: "Chord symbol H1 quality future-quality is outside the bounded MusicXML quality registry" }]);
  assert.equal(scoreWithQuality("future-quality").parts[0].staves[0].measures[0].chordSymbols[0].quality, "future-quality");
});

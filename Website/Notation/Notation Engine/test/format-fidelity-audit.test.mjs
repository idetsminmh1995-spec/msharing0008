import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { midiToScoreWithDiagnostics, pitchToMidi, readMusicFile } from "../dist/index.js";
import { corpusFiles } from "./corpus-metrics.mjs";

const corpusRoot = fileURLToPath(new URL("./corpus", import.meta.url));
const entries = corpusFiles(corpusRoot);

function expectedFormat(entry) {
  const name = entry.name.toLowerCase();
  if (entry.directory === "musescore") return name.endsWith(".mscz") ? "mscz" : "mscx";
  if (entry.directory === "musicxml") return name.endsWith(".mxl") ? "mxl" : "musicxml";
  if (name.endsWith(".gp3")) return "gp3";
  if (name.endsWith(".gp4")) return "gp4";
  if (name.endsWith(".gp5")) return "gp5";
  if (name.endsWith(".gpx")) return "gpx";
  if (name.endsWith(".gp")) return "gp";
  throw new Error(`No expected format for ${entry.key}`);
}

function read(entry) {
  return readMusicFile(new Uint8Array(readFileSync(entry.path)), { filename: entry.name });
}

test("format fidelity: every corpus file reports its own format and no error diagnostics", () => {
  for (const entry of entries) {
    const result = read(entry);
    assert.equal(result.format, expectedFormat(entry), `${entry.key} format`);
    assert.ok(result.score !== undefined, `${entry.key} has no score`);
    assert.deepEqual(result.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), [], `${entry.key} error diagnostics`);
  }
});

test("format fidelity: every score keeps a readable part/staff/measure tree", () => {
  for (const entry of entries) {
    const score = read(entry).score;
    assert.ok(score !== undefined, `${entry.key} has no score`);
    assert.ok(score.parts.length > 0, `${entry.key} has no part`);
    assert.ok(score.title === undefined || typeof score.title === "string", `${entry.key} title`);
    for (const part of score.parts) {
      assert.ok(part.id.length > 0, `${entry.key} part without id`);
      assert.ok(part.staves.length > 0, `${entry.key} ${part.name} has no staff`);
      for (const staff of part.staves) {
        assert.ok(staff.measures.length > 0, `${entry.key} ${part.name} staff ${staff.number} has no measure`);
        for (const measure of staff.measures) {
          const key = measure.attributes?.key;
          if (key !== undefined) assert.ok(Number.isInteger(key.fifths) && key.fifths >= -7 && key.fifths <= 7, `${entry.key} ${measure.id} key ${key.fifths}`);
          const time = measure.attributes?.time;
          if (time !== undefined) {
            assert.ok(Number.isInteger(time.beats) && time.beats > 0, `${entry.key} ${measure.id} beats`);
            assert.ok(Number.isInteger(time.beatUnit) && time.beatUnit > 0, `${entry.key} ${measure.id} beat unit`);
          }
        }
      }
    }
  }
});

test("format fidelity: every pitched event carries both written and sounding pitch", () => {
  for (const entry of entries) {
    const score = read(entry).score;
    assert.ok(score !== undefined, `${entry.key} has no score`);
    for (const part of score.parts) for (const staff of part.staves) for (const measure of staff.measures) for (const voice of measure.voices) for (const event of voice.events) {
      if (event.kind === "rest") continue;
      if (event.kind === "note") {
        assert.equal(typeof event.pitch.step, "string", `${entry.key} ${event.id} written pitch`);
        assert.equal(typeof event.soundingPitch.step, "string", `${entry.key} ${event.id} sounding pitch`);
      } else {
        for (const tone of event.tones) {
          assert.equal(typeof tone.pitch.step, "string", `${entry.key} ${tone.id} written pitch`);
          assert.equal(typeof tone.soundingPitch.step, "string", `${entry.key} ${tone.id} sounding pitch`);
        }
      }
    }
  }
});

test("format fidelity: the MuseScore 4 archive keeps its ensemble and enharmonic spelling", () => {
  const entry = entries.find((candidate) => candidate.key === "musescore/musescore4-ensemble-enharmonics.mscz");
  assert.ok(entry !== undefined);
  const result = read(entry);
  assert.equal(result.format, "mscz");
  assert.deepEqual(result.score?.parts.map((part) => part.name), ["Flute", "Clarinet", "Guitar", "Cello"]);
  const first = result.score?.parts[0]?.staves[0]?.measures[0]?.voices[0]?.events[0];
  assert.deepEqual(first?.pitch, { step: "C", alter: -1, octave: 4 });
  const clarinet = result.score?.parts[1]?.staves[0]?.measures[0]?.voices[0]?.events[0];
  assert.deepEqual(clarinet?.pitch, { step: "B", alter: 1, octave: 3 });
});

test("format fidelity: exporter-convention MusicXML keeps guitar transposition and double accidentals", () => {
  for (const name of ["finale-enharmonics.musicxml", "sibelius-enharmonics.musicxml", "dorico-enharmonics.musicxml"]) {
    const entry = entries.find((candidate) => candidate.key === `musicxml/${name}`);
    assert.ok(entry !== undefined);
    const result = read(entry);
    assert.equal(result.format, "musicxml");
    const guitar = result.score?.parts.find((part) => part.name === "Guitar");
    assert.ok(guitar !== undefined, `${name} has no guitar part`);
    assert.equal(guitar.staves[0].measures[0].attributes.clef.octaveChange, -1, `${name} guitar clef`);
    const note = guitar.staves[0].measures[0].voices[0].events[0];
    assert.equal(note.kind, "note");
    assert.equal(pitchToMidi(note.soundingPitch), pitchToMidi(note.pitch) - 12, `${name} guitar sounds an octave below its written pitch`);
    const cello = result.score?.parts.find((part) => part.name === "Cello");
    const doubleFlat = cello?.staves[0].measures[1].voices[0].events[0];
    assert.deepEqual(doubleFlat?.pitch, { step: "E", alter: -2, octave: 4 }, `${name} cello double flat`);
  }
});

test("format fidelity: Guitar Pro writes one octave above its sounding pitch on a pitched staff", () => {
  const entry = entries.find((candidate) => candidate.key === "guitarpro/chords.gp5");
  assert.ok(entry !== undefined);
  const result = read(entry);
  assert.equal(result.format, "gp5");
  const staff = result.score?.parts[0]?.staves[0];
  assert.ok(staff !== undefined);
  assert.deepEqual(staff.measures[0].attributes.clef, { sign: "G", line: 2, octaveChange: -1 });
  const event = staff.measures[0].voices[0].events[0];
  assert.ok(event !== undefined);
  const written = event.kind === "note" ? event.pitch : event.kind === "chord" ? event.tones[0]?.pitch : undefined;
  const sounding = event.kind === "note" ? event.soundingPitch : event.kind === "chord" ? event.tones[0]?.soundingPitch : undefined;
  assert.ok(written !== undefined && sounding !== undefined);
  assert.equal(pitchToMidi(written), pitchToMidi(sounding) + 12);
});

test("format fidelity: the original ABC, MEI and MIDI coverage fixtures keep their declared features", () => {
  const fixture = (name) => new Uint8Array(readFileSync(fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url))));
  const abc = readMusicFile(fixture("coverage.abc"), { filename: "coverage.abc" });
  assert.equal(abc.format, "abc");
  assert.equal(abc.score?.parts[0]?.staves.length, 2);
  assert.equal(abc.score?.parts[0]?.staves[0]?.measures.length, 3);
  assert.equal(abc.diagnostics.some((entry) => entry.code === "ABC_UNSUPPORTED_LYRIC_LINE"), true);

  const mei = readMusicFile(fixture("coverage.mei"), { filename: "coverage.mei" });
  assert.equal(mei.format, "mei");
  assert.equal(mei.score?.parts[0]?.staves.length, 2);
  assert.equal(mei.score?.parts[0]?.staves[0]?.measures[0]?.voices.length, 2);
  assert.equal(mei.diagnostics.some((entry) => entry.code === "MEI_UNSUPPORTED_CONTROL"), true);

  const midi = readMusicFile(fixture("coverage.mid"), { filename: "coverage.mid" });
  assert.equal(midi.format, "midi");
  assert.equal(midi.midi?.notes.length, 12);
  const converted = midiToScoreWithDiagnostics(midi.midi);
  assert.equal(converted.score.parts.length, 2);
  assert.equal(converted.score.instruments.some((instrument) => instrument.percussion === true), true);
  assert.equal(converted.diagnostics.some((entry) => entry.code === "MIDI_PREVIEW_APPROXIMATED"), true);
});

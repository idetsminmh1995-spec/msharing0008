import assert from "node:assert/strict";
import test from "node:test";
import {
  BASS_FOUR_STRING,
  GUITAR_DROP_D,
  GUITAR_SEVEN_STRING,
  GUITAR_STANDARD,
  MAX_AUTO_FRET,
  finalizeStringFrets,
  fraction,
  layoutScore,
  makeAttributes,
  makeChord,
  makeClef,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeScore,
  makeStaff,
  makeStringSetup,
  makeTime,
  makeVoice,
  makeWrittenDuration,
  midiToScoreWithDiagnostics,
  readAbc,
  readMusicXml,
  resolveStringSetup,
  validateScore,
} from "../dist/index.js";

const quarter = makeWrittenDuration(4);

function scoreWith(part) {
  return makeScore({ id: "strings", parts: [part] });
}

function note(id, step, octave, extra = {}) {
  return makeNote({
    id, position: fraction(0, 4), writtenDuration: quarter,
    pitch: makePitch(step, 0, octave), ...extra,
  });
}

function guitarPart(events, extra = {}) {
  const measure = makeMeasure({
    id: "m1", number: "1",
    attributes: makeAttributes({ clef: makeClef("TAB", 5), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events })],
  });
  return makePart({ id: "p1", name: "Guitar", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })], ...extra });
}

function midi(name, program, notes) {
  return {
    format: 0, ticksPerQuarter: 480,
    tracks: [{ index: 0, name, eventCount: notes.length }],
    notes: notes.map((pitch, index) => ({ track: 0, channel: 0, note: pitch, velocity: 100, startTick: index * 480, endTick: index * 480 + 480 })),
    tempos: [{ tick: 0, microsecondsPerQuarter: 500000 }],
    timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
    keySignatures: [],
    programChanges: program === undefined ? [] : [{ track: 0, channel: 0, tick: 0, program }],
  };
}

test("string setup presets cover guitar, drop-D, 7-string and 4-string bass", () => {
  assert.equal(GUITAR_STANDARD.count, 6);
  assert.deepEqual(GUITAR_STANDARD.tuning.map((pitch) => `${pitch.step}${pitch.octave}`), ["E2", "A2", "D3", "G3", "B3", "E4"]);
  assert.deepEqual(GUITAR_DROP_D.tuning.map((pitch) => `${pitch.step}${pitch.octave}`), ["D2", "A2", "D3", "G3", "B3", "E4"]);
  assert.equal(GUITAR_SEVEN_STRING.count, 7);
  assert.equal(GUITAR_SEVEN_STRING.tuning[0].step, "B");
  assert.equal(GUITAR_SEVEN_STRING.tuning[0].octave, 1);
  assert.equal(BASS_FOUR_STRING.count, 4);
  assert.deepEqual(BASS_FOUR_STRING.tuning.map((pitch) => `${pitch.step}${pitch.octave}`), ["E1", "A1", "D2", "G2"]);
  assert.equal(MAX_AUTO_FRET, 24);
});

test("string setup resolves names, programs and capo", () => {
  assert.equal(resolveStringSetup("Guitar 7-string")?.count, 7);
  assert.equal(resolveStringSetup("Guitar Drop D")?.tuning[0].step, "D");
  assert.equal(resolveStringSetup("Guitar Capo 2")?.capo, 2);
  assert.equal(resolveStringSetup("Bass")?.count, 4);
  assert.equal(resolveStringSetup("Double Bass"), undefined);
  assert.equal(resolveStringSetup("Piano"), undefined);
  assert.equal(resolveStringSetup(undefined, 24)?.count, 6);
  assert.equal(resolveStringSetup(undefined, 32)?.count, 4);
  assert.deepEqual(resolveStringSetup("Guitar", undefined, { capo: 3 })?.capo, 3);
});

test("string/fret is assigned from sounding pitch for a guitar part", () => {
  const score = scoreWith(guitarPart([note("n1", "E", 4), note("n2", "B", 3), note("n3", "G", 3)]));
  const result = finalizeStringFrets(score);
  const events = result.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events.map((event) => [event.string, event.fret]), [[1, 0], [2, 0], [3, 0]]);
  assert.equal(result.score.parts[0].stringSetup?.count, 6);
  assert.deepEqual(result.diagnostics, []);
});

test("a chord gets one distinct string per tone", () => {
  const chord = makeChord({
    id: "c1", position: fraction(0, 4), writtenDuration: quarter,
    pitches: [makePitch("E", 0, 2), makePitch("B", 0, 2), makePitch("E", 0, 3)],
  });
  const result = finalizeStringFrets(scoreWith(guitarPart([chord])));
  const tones = result.score.parts[0].staves[0].measures[0].voices[0].events[0].tones;
  assert.equal(new Set(tones.map((tone) => tone.string)).size, 3);
  assert.ok(tones.every((tone) => Number.isInteger(tone.fret)));
});

test("capo is part of the sounding position", () => {
  const score = scoreWith(guitarPart([note("n1", "E", 4)], { stringSetup: makeStringSetup({ count: 6, tuning: GUITAR_STANDARD.tuning, capo: 2 }) }));
  const result = finalizeStringFrets(score);
  const event = result.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.deepEqual([event.string, event.fret], [2, 3]);
  const explicit = finalizeStringFrets(scoreWith(guitarPart([note("n2", "E", 4, { string: 1, fret: 0 })], { stringSetup: makeStringSetup({ count: 6, tuning: GUITAR_STANDARD.tuning, capo: 2 }) })));
  assert.ok(explicit.diagnostics.some((diagnostic) => diagnostic.code === "STRING_FRET_PITCH_MISMATCH"));
});

test("a file fret that disagrees with its pitch is a diagnostic, not a dropped note", () => {
  const score = scoreWith(guitarPart([note("n1", "E", 4, { string: 1, fret: 3 })]));
  const result = finalizeStringFrets(score);
  assert.equal(result.score.parts[0].staves[0].measures[0].voices[0].events.length, 1);
  const mismatch = result.diagnostics.find((diagnostic) => diagnostic.code === "STRING_FRET_PITCH_MISMATCH");
  assert.ok(mismatch);
  assert.match(mismatch.message, /sounds G4 but the file pitch is E4/);
});

test("a correct file position and an out-of-range string are diagnosed", () => {
  const correct = finalizeStringFrets(scoreWith(guitarPart([note("n1", "E", 4, { string: 1, fret: 0 })])));
  assert.equal(correct.diagnostics.filter((diagnostic) => diagnostic.code === "STRING_FRET_PITCH_MISMATCH").length, 0);
  const invalid = finalizeStringFrets(scoreWith(guitarPart([note("n2", "E", 4, { string: 9, fret: 0 })])));
  assert.ok(invalid.diagnostics.some((diagnostic) => diagnostic.code === "STRING_FRET_OUT_OF_RANGE"));
});

test("MusicXML staff-tuning and capo reach the part model", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><staff-details number="1"><staff-lines>7</staff-lines><capo>2</capo>
    <staff-tuning line="1"><tuning-step>B</tuning-step><tuning-octave>1</tuning-octave></staff-tuning>
    <staff-tuning line="2"><tuning-step>E</tuning-step><tuning-octave>2</tuning-octave></staff-tuning>
    <staff-tuning line="3"><tuning-step>A</tuning-step><tuning-octave>2</tuning-octave></staff-tuning>
    <staff-tuning line="4"><tuning-step>D</tuning-step><tuning-octave>3</tuning-octave></staff-tuning>
    <staff-tuning line="5"><tuning-step>G</tuning-step><tuning-octave>3</tuning-octave></staff-tuning>
    <staff-tuning line="6"><tuning-step>B</tuning-step><tuning-octave>3</tuning-octave></staff-tuning>
    <staff-tuning line="7"><tuning-step>E</tuning-step><tuning-octave>4</tuning-octave></staff-tuning>
  </staff-details><clef><sign>TAB</sign><line>5</line></clef></attributes>
  <note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><technical><string>1</string><fret>3</fret></technical></notations></note>
  </measure></part></score-partwise>`;
  const result = readMusicXml(source);
  const setup = result.score.parts[0].stringSetup;
  assert.equal(setup?.count, 7);
  assert.equal(setup?.capo, 2);
  assert.deepEqual(setup?.tuning.map((pitch) => `${pitch.step}${pitch.octave}`), ["B1", "E2", "A2", "D3", "G3", "B3", "E4"]);
  assert.ok(result.diagnostics.some((diagnostic) => diagnostic.code === "STRING_FRET_PITCH_MISMATCH"));
  const layout = layoutScore(result.score);
  assert.equal(layout.staves[0].lines, 7);
});

test("MIDI guitar, 7-string, drop-D and bass tracks get their own setup", () => {
  const guitar = midiToScoreWithDiagnostics(midi("Guitar", 24, [64, 59, 55]));
  assert.equal(guitar.score.parts[0].stringSetup?.count, 6);
  assert.deepEqual(guitar.score.parts[0].staves[0].measures[0].voices[0].events.filter((event) => event.kind === "note").map((event) => [event.string, event.fret]), [[1, 0], [2, 0], [3, 0]]);
  assert.deepEqual(guitar.diagnostics.filter((diagnostic) => diagnostic.severity !== "info"), []);
  assert.ok(guitar.diagnostics.some((diagnostic) => diagnostic.code === "MIDI_PREVIEW_APPROXIMATED"));

  const seven = midiToScoreWithDiagnostics(midi("Guitar 7-string", 24, [59]));
  assert.equal(seven.score.parts[0].stringSetup?.count, 7);
  assert.deepEqual([seven.score.parts[0].staves[0].measures[0].voices[0].events[0].string, seven.score.parts[0].staves[0].measures[0].voices[0].events[0].fret], [2, 0]);

  const drop = midiToScoreWithDiagnostics(midi("Guitar Drop D", 24, [50]));
  assert.equal(drop.score.parts[0].stringSetup?.tuning[0].step, "D");
  assert.deepEqual([drop.score.parts[0].staves[0].measures[0].voices[0].events[0].string, drop.score.parts[0].staves[0].measures[0].voices[0].events[0].fret], [4, 0]);

  const bass = midiToScoreWithDiagnostics(midi("Bass", 32, [43]));
  assert.equal(bass.score.parts[0].stringSetup?.count, 4);
  assert.deepEqual([bass.score.parts[0].staves[0].measures[0].voices[0].events[0].string, bass.score.parts[0].staves[0].measures[0].voices[0].events[0].fret], [1, 0]);
});

test("ABC with a guitar program assigns string/fret and skips the directive line", () => {
  const source = `X:1\nT:Guitar tune\nM:4/4\nL:1/4\nK:C\n%%MIDI program 24\nC D E F|\n`;
  const result = readAbc(source);
  const events = result.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(result.score.parts[0].stringSetup?.count, 6);
  assert.deepEqual(events.map((event) => event.kind), ["note", "note", "note", "note"]);
  assert.deepEqual(events.map((event) => [event.pitch.step, event.string, event.fret]), [["C", 2, 1], ["D", 2, 3], ["E", 1, 0], ["F", 1, 1]]);
  assert.deepEqual(result.diagnostics.filter((diagnostic) => diagnostic.code.includes("STRING")), []);
});

test("an invalid string setup is rejected by validation", () => {
  const part = guitarPart([note("n1", "E", 4)], { stringSetup: makeStringSetup({ count: 6, tuning: [makePitch("E", 0, 2)] }) });
  const diagnostics = validateScore(scoreWith(part));
  assert.ok(diagnostics.some((diagnostic) => diagnostic.code === "INVALID_STRING_SETUP"));
});

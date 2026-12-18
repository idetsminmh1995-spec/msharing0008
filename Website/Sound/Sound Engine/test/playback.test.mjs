import test from "node:test";
import assert from "node:assert/strict";
import { readMusicXml } from "m-sharing-notation-engine";
import { buildPlaybackEvents, SOUND_FONT_MODELS, SoundEngine, soundFontUrl } from "../dist/index.js";

const note = (id, midiOctave = 4, onset = 0) => ({
  kind: "note", id, duration: { numerator: 1, denominator: 4 }, onsetPosition: { numerator: onset, denominator: 4 },
  pitch: { step: "C", alter: 0, octave: midiOctave },
});
const score = (event, instrument) => ({ schemaVersion: 1, id: "score", title: "test", parts: [{ id: "part", name: "Part", instrument, staves: [{ id: "staff", name: "Staff", measures: [{ id: "m1", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" }, tempo: { beatsPerMinute: 120, beatUnit: 4 }, voices: [{ id: "voice", events: [event] }] }] }] }] });

test("registers the three verified R2 models without changing MS Basic's sf3 format", () => {
  assert.equal(Object.keys(SOUND_FONT_MODELS).length, 3);
  assert.equal(SOUND_FONT_MODELS["ms-basic"].format, "sf3");
  assert.match(soundFontUrl("muse-score-general"), /SoundEngine\/Model%201\/MuseScore_General\.sf2$/);
});

test("maps exact quarter timing to note-on and note-off seconds", () => {
  const result = buildPlaybackEvents(score(note("n1", 4, 1)));
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(result.events.map(({ type, midiNote, timeSeconds }) => ({ type, midiNote, timeSeconds })), [
    { type: "note-on", midiNote: 60, timeSeconds: 0.5 },
    { type: "note-off", midiNote: 60, timeSeconds: 1 },
  ]);
});

test("applies concert transposition and percussion channel routing", () => {
  const result = buildPlaybackEvents(score(note("n1"), { name: "Bb Clarinet", family: "woodwind", transposition: { chromaticSemitones: 2, diatonicSteps: 1 } }));
  assert.equal(result.events[0].midiNote, 62);
  const drumEvent = { ...note("d1"), pitch: { step: "F", alter: 0, octave: 4 } };
  const drum = buildPlaybackEvents(score(drumEvent, { name: "Drums", family: "percussion" }));
  assert.equal(drum.events[0].channel, 9);
  assert.equal(drum.events[0].midiNote, 36);
});

test("maps Notation Engine unpitched drum events to General MIDI drum keys", () => {
  const drumEvent = {
    kind: "unpitched", id: "kick", duration: { numerator: 1, denominator: 4 }, onsetPosition: { numerator: 0, denominator: 1 },
    displayStep: "F", displayOctave: 4, instrumentId: "P1-I1",
  };
  const base = score(drumEvent, { name: "Drums", family: "percussion" });
  const drumScore = {
    ...base,
    parts: [{ ...base.parts[0], instrumentDeclarations: [{ id: "P1-I1", name: "Bass Drum 1" }] }],
  };
  const result = buildPlaybackEvents(drumScore);
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(result.events.map(({ type, channel, midiNote }) => ({ type, channel, midiNote })), [
    { type: "note-on", channel: 9, midiNote: 36 },
    { type: "note-off", channel: 9, midiNote: 36 },
  ]);
});

test("Writer drum notes use the written lane table instead of their pitch", () => {
  const cases = [
    ["kick", "F", 4, undefined, "down", 36],
    ["snare", "C", 5, "normal", "up", 38],
    ["closed-hat", "G", 5, "x", "up", 42],
    ["open-hat", "G", 5, "x-open", "up", 46],
    ["pedal-hat", "D", 4, "x", "down", 44],
    ["low-tom", "A", 4, "normal", "down", 45],
    ["crash", "A", 5, "x", "up", 49],
    ["ride", "F", 5, "x", "up", 51],
  ];
  const events = cases.map(([id, step, octave, notehead, stem]) => ({
    kind: "note", id, duration: { numerator: 1, denominator: 4 }, onsetPosition: { numerator: 0, denominator: 1 },
    pitch: { step, alter: 0, octave },
    ...(notehead === undefined ? {} : { notehead }), stem,
  }));
  const drumScore = score(events[0], { name: "Drums", family: "percussion" });
  drumScore.parts[0].staves[0].measures[0].voices[0].events = events;
  const result = buildPlaybackEvents(drumScore);
  const noteOns = result.events.filter(({ type }) => type === "note-on");
  assert.deepEqual(noteOns.map(({ midiNote }) => midiNote).sort((left, right) => left - right), cases.map(([, , , , , key]) => key).sort((left, right) => left - right));
  assert.equal(noteOns.some(({ midiNote }) => [65, 72, 79].includes(midiNote)), false);
  assert.deepEqual(result.diagnostics, []);
});

test("legacy drum notes prefer an explicit sounding key over the written lane", () => {
  const explicit = {
    kind: "note", id: "explicit", duration: { numerator: 1, denominator: 4 }, onsetPosition: { numerator: 0, denominator: 1 },
    pitch: { step: "C", alter: 0, octave: 5 }, soundingPitch: { step: "F", alter: 1, octave: 2 }, notehead: "normal", stem: "up",
  };
  const result = buildPlaybackEvents(score(explicit, { name: "Drums", family: "percussion" }));
  assert.equal(result.events.find(({ type }) => type === "note-on").midiNote, 42);
});

test("legacy drum notes outside the lane table are silent and diagnosed", () => {
  const unsupported = {
    kind: "note", id: "unsupported", duration: { numerator: 1, denominator: 4 }, onsetPosition: { numerator: 0, denominator: 1 },
    pitch: { step: "C", alter: 0, octave: 3 }, stem: "down",
  };
  const result = buildPlaybackEvents(score(unsupported, { name: "Drums", family: "percussion" }));
  assert.equal(result.events.length, 0);
  assert.ok(result.diagnostics.some(({ code }) => code === "UNSUPPORTED_PERCUSSION_MAPPING"));
});

test("legacy unpitched drums without a declaration use the lane table", () => {
  const hiHat = {
    kind: "unpitched", id: "hh", duration: { numerator: 1, denominator: 4 }, onsetPosition: { numerator: 0, denominator: 1 },
    displayStep: "G", displayOctave: 5, notehead: "x", stem: "up",
  };
  const result = buildPlaybackEvents(score(hiHat, { name: "Drums", family: "percussion" }));
  assert.equal(result.events.find(({ type }) => type === "note-on").midiNote, 42);
});

test("legacy drum chords resolve every tone through its lane", () => {
  const chord = {
    kind: "chord", id: "chord", duration: { numerator: 1, denominator: 4 }, onsetPosition: { numerator: 0, denominator: 1 },
    pitches: [{ step: "G", alter: 0, octave: 5 }, { step: "C", alter: 0, octave: 5 }],
    pitchNoteheads: ["x", "normal"], stem: "up",
  };
  const result = buildPlaybackEvents(score(chord, { name: "Drums", family: "percussion" }));
  assert.deepEqual(result.events.filter(({ type }) => type === "note-on").map(({ midiNote }) => midiNote).sort((left, right) => left - right), [38, 42]);
});

test("does not guess an onset that the notation model did not provide", () => {
  const noOnset = { ...note("missing"), onsetPosition: undefined };
  const result = buildPlaybackEvents(score(noOnset));
  assert.equal(result.events.length, 0);
  assert.equal(result.diagnostics[0].code, "MISSING_EVENT_ONSET");
});

test("SoundEngine requires a loaded model and forwards schedules to the backend", async () => {
  const scheduled = [];
  const backend = { loadSoundFont: async () => {}, schedule: (event) => scheduled.push(event), stop() {}, unload() {} };
  const loader = { load: async () => new ArrayBuffer(4) };
  const engine = new SoundEngine(loader, backend);
  assert.throws(() => engine.play(score(note("n1"))), /SOUNDFONT_NOT_LOADED/);
  await engine.load("fluid-r3-gm");
  const result = engine.play(score(note("n1")));
  assert.equal(engine.model, "fluid-r3-gm");
  assert.equal(scheduled.length, result.events.length);
  engine.unload();
  assert.equal(engine.model, null);
});

test("SoundEngine can delay score scheduling for a count-in", async () => {
  const scheduled = [];
  const backend = { loadSoundFont: async () => {}, schedule: (event) => scheduled.push(event), stop() {}, unload() {} };
  const engine = new SoundEngine({ load: async () => new ArrayBuffer(4) }, backend);
  await engine.load("fluid-r3-gm");
  engine.play(score(note("n1")), { startDelaySeconds: 2 });
  assert.deepEqual(scheduled.map(({ timeSeconds }) => timeSeconds), [2, 2.5]);
  engine.stop();
});

test("maps the full General MIDI percussion name set", () => {
  const names = ["Acoustic Bass Drum", "Side Stick", "Low-Mid Tom", "Ride Cymbal 2", "Mute Triangle", "Open Triangle"];
  const events = names.map((_, index) => ({
    kind: "unpitched", id: `d${index}`, duration: { numerator: 1, denominator: 8 }, onsetPosition: { numerator: index, denominator: 8 },
    displayStep: "C", displayOctave: 5, instrumentId: `P1-I${index}`,
  }));
  const base = score(events[0], { name: "Drums", family: "percussion" });
  const drumScore = {
    ...base,
    parts: [{
      ...base.parts[0],
      instrumentDeclarations: names.map((name, index) => ({ id: `P1-I${index}`, name })),
      staves: [{ ...base.parts[0].staves[0], measures: [{ ...base.parts[0].staves[0].measures[0], voices: [{ id: "voice", events }] }] }],
    }],
  };
  assert.deepEqual(buildPlaybackEvents(drumScore).events.filter(({ type }) => type === "note-on").map(({ midiNote }) => midiNote), [35, 37, 47, 59, 80, 81]);
});

test("SoundEngine exposes the loaded backend preset catalog", async () => {
  const preset = { name: "Grand Piano", program: 0, bankMSB: 0, bankLSB: 0, isDrum: false };
  const backend = { loadSoundFont: async () => {}, schedule() {}, stop() {}, unload() {}, listPresets: () => [preset] };
  const engine = new SoundEngine({ load: async () => new ArrayBuffer(4) }, backend);
  assert.deepEqual(engine.presets, [preset]);
  await engine.load("ms-basic");
  assert.deepEqual(engine.presets, [preset]);
});


test("a notation-only hi-hat reaches Sound Engine at the written GM key", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Drum Kit</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes><note><unpitched><display-step>G</display-step><display-octave>5</display-octave></unpitched><duration>4</duration><voice>1</voice><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const result = buildPlaybackEvents(parsed.score);
  const noteOn = result.events.find((event) => event.type === "note-on");
  assert.equal(noteOn.channel, 9);
  assert.equal(noteOn.program, 0);
  assert.equal(noteOn.midiNote, 42);
});
test("Sound Engine forwards swing to the notation timeline", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>8</divisions><time><beats>4</beats><beat-type>4</beat-type></time><tempo><sound tempo="120"/></tempo></attributes>${[0, 1, 2, 3].map((index) => `<note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>eighth</type></note>`).join("")}</measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const straight = buildPlaybackEvents(parsed.score).events.filter((event) => event.type === "note-on").map((event) => event.timeSeconds);
  assert.deepEqual(straight, [0, 0.25, 0.5, 0.75]);
  const swung = buildPlaybackEvents(parsed.score, { swing: { ratio: 2 / 3, unit: 8 } }).events.filter((event) => event.type === "note-on").map((event) => event.timeSeconds);
  assert.ok(Math.abs(swung[1] - 1 / 3) < 0.001);
  assert.ok(Math.abs(swung[3] - 5 / 6) < 0.001);
});

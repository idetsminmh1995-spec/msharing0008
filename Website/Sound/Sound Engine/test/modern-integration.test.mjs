import test from "node:test";
import assert from "node:assert/strict";
import { buildPlaybackEvents, SoundEngine } from "../dist/index.js";

const modernScore = (event, options = {}) => ({
  schemaVersion: 1, id: "modern", title: "Modern",
  instruments: [{ id: "i1", name: "Violin", midiProgram: 40, ...(options.bank === undefined ? {} : { midiBank: options.bank }), ...(options.percussion ? { percussion: true } : {}) }],
  parts: [{ id: "p1", name: "Violin", instrumentId: "i1", staves: [{ id: "s1", number: 1, measures: [{
    id: "m1", number: "1", length: { numerator: 4, denominator: 4 },
    attributes: { time: { beats: 4, beatUnit: 4 }, key: { fifths: 0 }, clef: { sign: "G", line: 2 } },
    directions: [{ id: "d1", position: { numerator: 0, denominator: 1 }, kind: "dynamic", value: "mf" }],
    voices: [{ id: "v1", number: 1, events: [event] }],
  }] }] }],
});

const note = (extra = {}) => ({
  kind: "note", id: "n1", position: { numerator: 0, denominator: 1 },
  duration: { numerator: 1, denominator: 4 }, writtenDuration: { base: 4 },
  pitch: { step: "C", alter: 0, octave: 4 }, soundingPitch: { step: "C", alter: 0, octave: 4 }, ...extra,
});

test("modern scores use the Notation playback timeline and instrument program", () => {
  const result = buildPlaybackEvents(modernScore(note({ articulations: ["staccato"] })));
  assert.equal(result.events[0].program, 40);
  assert.equal(result.events[0].channel, 0);
  assert.equal(result.events[0].velocity, 0.68);
  assert.equal(result.events[1].timeSeconds, 0.125, "staccato releases after half the written value");
});

test("modern scores schedule grace notes before the main onset", () => {
  const result = buildPlaybackEvents(modernScore(note({ grace: true, id: "g1", position: { numerator: 1, denominator: 4 } })));
  assert.equal(result.events[0].timeSeconds, 0.46875);
  assert.equal(result.events[1].timeSeconds, 0.5);
});

test("modern percussion uses channel 10 even without a family field", () => {
  const result = buildPlaybackEvents(modernScore(note({ pitch: { step: "F", alter: 0, octave: 4 }, soundingPitch: { step: "F", alter: 0, octave: 4 } }), { percussion: true }));
  assert.equal(result.events[0].channel, 9);
});

test("modern scores follow Notation navigation targets", () => {
  const measure = (id, number, midi, navigation) => ({
    id, number, length: { numerator: 4, denominator: 4 },
    attributes: { time: { beats: 4, beatUnit: 4 }, key: { fifths: 0 }, clef: { sign: "G", line: 2 } },
    ...(navigation === undefined ? {} : { navigation: [navigation] }),
    voices: [{ id: `${id}-v`, number: 1, events: [{
      kind: "note", id: `${id}-n`, position: { numerator: 0, denominator: 1 }, duration: { numerator: 1, denominator: 4 },
      writtenDuration: { base: 4 }, pitch: { step: "C", alter: 0, octave: 4 }, soundingPitch: { step: "C", alter: 0, octave: 4 },
    }] }],
  });
  const score = {
    schemaVersion: 1, id: "nav", title: "Nav", instruments: [{ id: "i1", name: "Violin", midiProgram: 40 }],
    parts: [{ id: "p1", name: "Violin", instrumentId: "i1", staves: [{ id: "s1", number: 1, measures: [
      measure("m1", "1", 60),
      measure("m2", "2", 62, { kind: "fine" }),
      measure("m3", "3", 64),
    ] }] }],
  };
  const result = buildPlaybackEvents(score);
  assert.deepEqual(result.events.filter(({ type }) => type === "note-on").map(({ midiNote }) => midiNote), [60, 60]);
});

test("modern scores interpolate crescendo hairpins", () => {
  const measure = (id, number, extra = {}) => ({
    id, number, length: { numerator: 4, denominator: 4 },
    attributes: { time: { beats: 4, beatUnit: 4 }, key: { fifths: 0 }, clef: { sign: "G", line: 2 } },
    voices: [{ id: `${id}-v`, number: 1, events: [{
      kind: "note", id: `${id}-n`, position: { numerator: 1, denominator: 4 }, duration: { numerator: 1, denominator: 4 },
      writtenDuration: { base: 4 }, pitch: { step: "C", alter: 0, octave: 4 }, soundingPitch: { step: "C", alter: 0, octave: 4 },
    }] }],
    ...extra,
  });
  const score = {
    schemaVersion: 1, id: "hairpin", title: "Hairpin", instruments: [{ id: "i1", name: "Violin", midiProgram: 40 }],
    parts: [{ id: "p1", name: "Violin", instrumentId: "i1", staves: [{ id: "s1", number: 1, measures: [
      measure("m1", "1", { directions: [
        { id: "p", position: { numerator: 0, denominator: 1 }, kind: "dynamic", value: "p" },
        { id: "cresc", position: { numerator: 0, denominator: 1 }, kind: "hairpin", value: "crescendo" },
      ] }),
      measure("m2", "2", { directions: [
        { id: "stop", position: { numerator: 0, denominator: 1 }, kind: "hairpin", value: "stop" },
        { id: "f", position: { numerator: 0, denominator: 1 }, kind: "dynamic", value: "f" },
      ] }),
    ] }] }],
  };
  const result = buildPlaybackEvents(score);
  const first = result.events.find(({ type, partId }) => type === "note-on" && partId === "p1");
  assert.equal(first.velocity, 0.515);
});

test("modern scores carry the declared MIDI bank", () => {
  const result = buildPlaybackEvents(modernScore(note(), { bank: 1 }));
  assert.equal(result.events[0].bank, 1);
});

test("modern scores use an exact General MIDI name before a broad guitar alias", () => {
  const score = modernScore(note());
  score.instruments = [{ id: "i1", name: "Electric Guitar (clean)" }];
  assert.equal(buildPlaybackEvents(score).events[0].program, 27);
});

test("percussion never falls through to a pitched name that contains drum", () => {
  const score = modernScore(note());
  score.instruments = [{ id: "i1", name: "Steel Drums" }];
  assert.equal(buildPlaybackEvents(score).events[0].program, 114);
  score.instruments = [{ id: "i1", name: "Drums", percussion: true }];
  score.parts[0].staves[0].measures[0].voices[0].events[0] = note({ pitch: { step: "F", alter: 0, octave: 4 }, soundingPitch: { step: "F", alter: 0, octave: 4 } });
  assert.equal(buildPlaybackEvents(score).events[0].program, 0);
});

test("modern scores keep a declared MIDI program for the guitar", () => {
  const score = modernScore(note());
  score.instruments = [{ id: "i1", name: "Electric Guitar (clean)", midiProgram: 30 }];
  assert.equal(buildPlaybackEvents(score).events[0].program, 30);
});

test("modern parts get distinct melodic channels and percussion stays on channel 10", () => {
  const part = (id, instrumentId, noteId) => ({
    id, name: id, instrumentId,
    staves: [{ id: `${id}-s`, number: 1, measures: [{
      id: `${id}-m`, number: "1", length: { numerator: 4, denominator: 4 },
      attributes: { time: { beats: 4, beatUnit: 4 }, key: { fifths: 0 }, clef: { sign: "G", line: 2 } },
      voices: [{ id: `${id}-v`, number: 1, events: [note({ id: noteId, ...(instrumentId === "i3" ? { pitch: { step: "F", alter: 0, octave: 4 }, soundingPitch: { step: "F", alter: 0, octave: 4 } } : {}) })] }],
    }] }],
  });
  const score = {
    schemaVersion: 1, id: "routing", title: "Routing",
    instruments: [
      { id: "i1", name: "Guitar", midiProgram: 24, midiChannel: 0 },
      { id: "i2", name: "Piano", midiProgram: 0, midiChannel: 0 },
      { id: "i3", name: "Drums", percussion: true },
    ],
    parts: [part("p1", "i1", "n1"), part("p2", "i2", "n2"), part("p3", "i3", "n3")],
  };
  const noteOns = buildPlaybackEvents(score).events.filter(({ type }) => type === "note-on");
  assert.deepEqual(noteOns.map(({ partId, channel, program }) => [partId, channel, program]).sort((left, right) => left[0].localeCompare(right[0])), [
    ["p1", 0, 24],
    ["p2", 1, 0],
    ["p3", 9, 0],
  ]);
});

test("SoundEngine reaches an explicit ended state at the timeline end", async () => {
  let now = 0;
  let ended = 0;
  const backend = { loadSoundFont: async () => {}, schedule() {}, stop() {}, unload() {} };
  const engine = new SoundEngine({ load: async () => new ArrayBuffer(4) }, backend, { nowSeconds: () => now, onEnded: () => { ended += 1; } });
  await engine.load("fluid-r3-gm");
  engine.play(modernScore(note()));
  now = 10;
  assert.equal(engine.status, "ended");
  assert.equal(engine.positionSeconds, 0.5);
  assert.equal(ended, 1);
});

test("SoundEngine falls back to the full General MIDI name catalog", () => {
  const score = modernScore(note());
  score.instruments = [{ id: "i1", name: "Flute" }];
  const result = buildPlaybackEvents(score);
  assert.equal(result.events[0].program, 73);
});

test("SoundEngine load honours an abort signal without marking a model loaded", async () => {
  const controller = new AbortController();
  controller.abort();
  const loader = { load: async () => { throw new DOMException("Aborted", "AbortError"); } };
  const backend = { loadSoundFont: async () => {}, schedule() {}, stop() {}, unload() {} };
  const engine = new SoundEngine(loader, backend);
  await assert.rejects(engine.load("fluid-r3-gm", { signal: controller.signal }));
  assert.equal(engine.status, "idle");
  assert.equal(engine.model, null);
});

test("modern scores prefer an explicit MIDI velocity over the dynamic default", () => {
  const result = buildPlaybackEvents(modernScore(note({ velocity: 0.4 })));
  assert.equal(result.events[0].velocity, 0.4);
});

test("modern scores turn pedal directions into CC64 events", () => {
  const score = modernScore(note());
  score.parts[0].staves[0].measures[0].directions.push(
    { id: "p-start", position: { numerator: 0, denominator: 1 }, kind: "pedal", value: "start", pedal: { type: "start" } },
    { id: "p-stop", position: { numerator: 1, denominator: 2 }, kind: "pedal", value: "stop", pedal: { type: "stop" } },
  );
  const controllers = buildPlaybackEvents(score).events.filter(({ type }) => type === "controller-change");
  assert.deepEqual(controllers.map(({ controller, value, timeSeconds }) => ({ controller, value, timeSeconds })), [
    { controller: 64, value: 127, timeSeconds: 0 },
    { controller: 64, value: 0, timeSeconds: 1 },
  ]);
});

test("modern scores carry part volume and pan", () => {
  const score = modernScore(note());
  score.instruments[0].midiVolume = 0.8;
  score.instruments[0].midiPan = -0.5;
  const event = buildPlaybackEvents(score).events.find(({ type }) => type === "note-on");
  assert.equal(event.volume, 0.8);
  assert.equal(event.pan, -0.5);
});

test("SoundEngine restores a held controller when seeking into its span", async () => {
  const score = modernScore(note());
  score.parts[0].staves[0].measures[0].directions.push(
    { id: "p-start", position: { numerator: 0, denominator: 1 }, kind: "pedal", value: "start", pedal: { type: "start" } },
    { id: "p-stop", position: { numerator: 1, denominator: 2 }, kind: "pedal", value: "stop", pedal: { type: "stop" } },
  );
  const scheduled = [];
  const backend = { loadSoundFont: async () => {}, schedule(event) { scheduled.push(event); }, stop() {}, unload() {} };
  const engine = new SoundEngine({ load: async () => new ArrayBuffer(4) }, backend);
  await engine.load("fluid-r3-gm");
  engine.play(score);
  scheduled.length = 0;
  engine.seek(0.5);
  assert.deepEqual(scheduled.filter(({ type }) => type === "controller-change").map(({ controller, value, timeSeconds }) => ({ controller, value, timeSeconds })), [
    { controller: 64, value: 127, timeSeconds: 0 },
    { controller: 64, value: 0, timeSeconds: 0.5 },
  ]);
});

test("modern scores forward pitch bend and modulation performance events", () => {
  const score = modernScore(note());
  score.performance = [
    { id: "bend", partId: "p1", tick: 0, kind: "pitch-bend", value: 0.5 },
    { id: "mod", partId: "p1", tick: 480, kind: "modulation", value: 0.5 },
  ];
  const events = buildPlaybackEvents(score).events;
  assert.deepEqual(events.filter(({ type }) => type === "pitch-bend").map(({ value, timeSeconds }) => ({ value, timeSeconds })), [{ value: 0.5, timeSeconds: 0 }]);
  assert.deepEqual(events.filter(({ type, controller }) => type === "controller-change" && controller === 1).map(({ value, timeSeconds }) => ({ value, timeSeconds })), [{ value: 64, timeSeconds: 0.25 }]);
});

test("SoundEngine mute and solo filter the scheduled parts", async () => {
  const score = modernScore(note());
  score.instruments.push({ id: "i2", name: "Flute", midiProgram: 73 });
  const second = structuredClone(score.parts[0]);
  second.id = "p2";
  second.name = "Flute";
  second.instrumentId = "i2";
  score.parts.push(second);
  const scheduled = [];
  const backend = { loadSoundFont: async () => {}, schedule(event) { scheduled.push(event); }, stop() {}, unload() {} };
  const engine = new SoundEngine({ load: async () => new ArrayBuffer(4) }, backend, { nowSeconds: () => 0 });
  await engine.load("fluid-r3-gm");
  engine.play(score);
  scheduled.length = 0;
  engine.setMuted("p1", true);
  assert.deepEqual([...new Set(scheduled.filter(({ type }) => type === "note-on").map(({ partId }) => partId))], ["p2"]);
  assert.equal(engine.isMuted("p1"), true);
  engine.clearMixer();
  scheduled.length = 0;
  engine.setSoloed("p2", true);
  assert.deepEqual([...new Set(scheduled.filter(({ type }) => type === "note-on").map(({ partId }) => partId))], ["p2"]);
  assert.equal(engine.isSoloed("p2"), true);
  engine.unload();
  assert.equal(engine.isMuted("p1"), false);
  assert.equal(engine.isSoloed("p2"), false);
});

test("modern dynamics apply from their own position, not the measure start", () => {
  const score = modernScore(note({ id: "n1" }));
  const measure = score.parts[0].staves[0].measures[0];
  measure.directions = [
    { id: "d1", position: { numerator: 0, denominator: 1 }, kind: "dynamic", value: "p" },
    { id: "d2", position: { numerator: 1, denominator: 2 }, kind: "dynamic", value: "f" },
  ];
  measure.voices[0].events = [
    note({ id: "n1" }),
    note({ id: "n2", position: { numerator: 1, denominator: 2 }, pitch: { step: "D", alter: 0, octave: 4 }, soundingPitch: { step: "D", alter: 0, octave: 4 } }),
  ];
  const events = buildPlaybackEvents(score).events.filter(({ type }) => type === "note-on");
  assert.deepEqual(events.map(({ velocity }) => velocity), [0.42, 0.8]);
});

test("arpeggiated chords roll in their stated direction", () => {
  const chord = (direction) => ({
    kind: "chord", id: "c1", position: { numerator: 0, denominator: 1 },
    duration: { numerator: 1, denominator: 4 }, writtenDuration: { base: 4 },
    tones: [
      { id: "t1", pitch: { step: "C", alter: 0, octave: 4 }, soundingPitch: { step: "C", alter: 0, octave: 4 } },
      { id: "t2", pitch: { step: "E", alter: 0, octave: 4 }, soundingPitch: { step: "E", alter: 0, octave: 4 } },
      { id: "t3", pitch: { step: "G", alter: 0, octave: 4 }, soundingPitch: { step: "G", alter: 0, octave: 4 } },
    ],
    arpeggio: { direction },
  });
  const onsets = (direction) => buildPlaybackEvents(modernScore(chord(direction))).events
    .filter(({ type }) => type === "note-on")
    .map(({ timeSeconds, midiNote }) => [timeSeconds, midiNote]);
  assert.deepEqual(onsets("up"), [[0, 60], [0.04, 64], [0.08, 67]]);
  assert.deepEqual(onsets("down"), [[0, 67], [0.04, 64], [0.08, 60]]);
});

test("single tremolo repeats the note at its stroke speed", () => {
  const onsets = (marks) => buildPlaybackEvents(modernScore(note({ tremolo: { marks, type: "single" } }))).events
    .filter(({ type }) => type === "note-on")
    .map(({ timeSeconds }) => timeSeconds);
  assert.deepEqual(onsets(1), [0, 0.25]);
  assert.deepEqual(onsets(2), [0, 0.125, 0.25, 0.375]);
});

test("double tremolo alternates its two notes across the written span", () => {
  const score = modernScore(note({
    id: "n1", duration: { numerator: 1, denominator: 2 }, writtenDuration: { base: 2 },
    tremolo: { marks: 1, type: "start" },
  }));
  score.parts[0].staves[0].measures[0].voices[0].events.push(note({
    id: "n2", position: { numerator: 1, denominator: 2 },
    duration: { numerator: 1, denominator: 2 }, writtenDuration: { base: 2 },
    pitch: { step: "D", alter: 0, octave: 4 }, soundingPitch: { step: "D", alter: 0, octave: 4 },
    tremolo: { marks: 1, type: "stop" },
  }));
  const events = buildPlaybackEvents(score).events.filter(({ type }) => type === "note-on");
  assert.deepEqual(events.map(({ timeSeconds }) => timeSeconds), [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75]);
  assert.deepEqual(events.map(({ midiNote }) => midiNote), [60, 62, 60, 62, 60, 62, 60, 62]);
});

test("glissando bends the start note toward the stop pitch", () => {
  const score = modernScore(note({ id: "n1", glissando: { type: "start" } }));
  score.parts[0].staves[0].measures[0].voices[0].events.push(note({
    id: "n2", position: { numerator: 1, denominator: 4 },
    pitch: { step: "G", alter: 0, octave: 4 }, soundingPitch: { step: "G", alter: 0, octave: 4 },
    glissando: { type: "stop" },
  }));
  const events = buildPlaybackEvents(score).events;
  const controllers = events.filter(({ type }) => type === "controller-change");
  assert.deepEqual(controllers.slice(0, 6).map(({ controller, value }) => [controller, value]), [[101, 0], [100, 0], [6, 7], [38, 0], [101, 127], [100, 127]]);
  assert.deepEqual(controllers.slice(6).map(({ controller, value }) => [controller, value]), [[101, 0], [100, 0], [6, 2], [38, 0], [101, 127], [100, 127]]);
  const bends = events.filter(({ type }) => type === "pitch-bend");
  assert.equal(bends.length, 17);
  assert.ok(bends[0].value > 0);
  assert.equal(bends.at(-1).value, 0);
  assert.ok(bends.at(-2).value > 0.9);
});

test("D.S. al Coda ignores the first-pass coda jump and takes it after the segno return", () => {
  const pitches = ["C", "D", "E", "F", "G", "A", "B"];
  const nav = { m2: { kind: "segno" }, m4: { kind: "to-coda", targetId: "m6" }, m5: { kind: "dal-segno", targetId: "m2" }, m6: { kind: "coda" } };
  const score = {
    schemaVersion: 1, id: "ds-coda", title: "D.S. al Coda", instruments: [{ id: "i1", name: "Violin", midiProgram: 40 }],
    parts: [{ id: "p1", name: "Violin", instrumentId: "i1", staves: [{ id: "s1", number: 1, measures: pitches.map((step, index) => ({
      id: `m${index + 1}`, number: String(index + 1), length: { numerator: 1, denominator: 4 },
      attributes: { time: { beats: 1, beatUnit: 4 }, key: { fifths: 0 }, clef: { sign: "G", line: 2 } },
      ...(nav[`m${index + 1}`] === undefined ? {} : { navigation: [nav[`m${index + 1}`]] }),
      voices: [{ id: `m${index + 1}-v`, number: 1, events: [{
        kind: "note", id: `m${index + 1}-n`, position: { numerator: 0, denominator: 1 }, duration: { numerator: 1, denominator: 4 },
        writtenDuration: { base: 4 }, pitch: { step, alter: 0, octave: 4 }, soundingPitch: { step, alter: 0, octave: 4 },
      }] }],
    })) }] }],
  };
  assert.deepEqual(buildPlaybackEvents(score).events.filter(({ type }) => type === "note-on").map(({ midiNote }) => midiNote), [60, 62, 64, 65, 67, 62, 64, 65, 69, 71]);
});

test("D.S. al Fine and D.C. al Fine stop at the fine after returning", () => {
  const pitches = ["C", "D", "E", "F", "G"];
  const make = (nav) => ({
    schemaVersion: 1, id: "dc-fine", title: "D.C. al Fine", instruments: [{ id: "i1", name: "Violin", midiProgram: 40 }],
    parts: [{ id: "p1", name: "Violin", instrumentId: "i1", staves: [{ id: "s1", number: 1, measures: pitches.map((step, index) => ({
      id: `m${index + 1}`, number: String(index + 1), length: { numerator: 1, denominator: 4 },
      attributes: { time: { beats: 1, beatUnit: 4 }, key: { fifths: 0 }, clef: { sign: "G", line: 2 } },
      ...(nav[`m${index + 1}`] === undefined ? {} : { navigation: [nav[`m${index + 1}`]] }),
      voices: [{ id: `m${index + 1}-v`, number: 1, events: [{
        kind: "note", id: `m${index + 1}-n`, position: { numerator: 0, denominator: 1 }, duration: { numerator: 1, denominator: 4 },
        writtenDuration: { base: 4 }, pitch: { step, alter: 0, octave: 4 }, soundingPitch: { step, alter: 0, octave: 4 },
      }] }],
    })) }] }],
  });
  const noteOns = (score) => buildPlaybackEvents(score).events.filter(({ type }) => type === "note-on").map(({ midiNote }) => midiNote);
  assert.deepEqual(noteOns(make({ m2: { kind: "segno" }, m3: { kind: "fine" }, m5: { kind: "dal-segno", targetId: "m2" } })), [60, 62, 64, 65, 67, 62, 64]);
  assert.deepEqual(noteOns(make({ m2: { kind: "fine" }, m5: { kind: "da-capo" } })), [60, 62, 64, 65, 67, 60, 62]);
});

test("modern playback returns to the inner repeat before the outer one", () => {
  const pitches = ["C", "D", "E", "F"];
  const barlines = {
    m1: [{ location: "left", repeat: { direction: "forward" } }],
    m2: [{ location: "left", repeat: { direction: "forward" } }],
    m3: [{ location: "right", repeat: { direction: "backward", times: 2 } }],
    m4: [{ location: "right", repeat: { direction: "backward", times: 2 } }],
  };
  const score = {
    schemaVersion: 1, id: "nested", title: "Nested repeats", instruments: [{ id: "i1", name: "Violin", midiProgram: 40 }],
    parts: [{ id: "p1", name: "Violin", instrumentId: "i1", staves: [{ id: "s1", number: 1, measures: pitches.map((step, index) => ({
      id: `m${index + 1}`, number: String(index + 1), length: { numerator: 1, denominator: 4 },
      attributes: { time: { beats: 1, beatUnit: 4 }, key: { fifths: 0 }, clef: { sign: "G", line: 2 } },
      ...(barlines[`m${index + 1}`] === undefined ? {} : { barlines: barlines[`m${index + 1}`] }),
      voices: [{ id: `m${index + 1}-v`, number: 1, events: [{
        kind: "note", id: `m${index + 1}-n`, position: { numerator: 0, denominator: 1 }, duration: { numerator: 1, denominator: 4 },
        writtenDuration: { base: 4 }, pitch: { step, alter: 0, octave: 4 }, soundingPitch: { step, alter: 0, octave: 4 },
      }] }],
    })) }] }],
  };
  assert.deepEqual(buildPlaybackEvents(score).events.filter(({ type }) => type === "note-on").map(({ midiNote }) => midiNote), [60, 62, 64, 62, 64, 65, 60, 62, 64, 62, 64, 65]);
});

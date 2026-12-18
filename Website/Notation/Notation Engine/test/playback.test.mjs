import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPlaybackTimeline,
  DRUM_INSTRUMENTS,
  drumKeyForPitch,
  fraction,
  makeAttributes,
  makeBarline,
  makeChord,
  makeClef,
  makeInstrument,
  makeKey,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeRest,
  makeScore,
  makeStaff,
  makeTempo,
  makeTime,
  makeVoice,
  makeWrittenDuration,
  readMusicXml,
} from "../dist/index.js";

const quarter = makeWrittenDuration(4);
const half = makeWrittenDuration(2);

function attrs(tempo = 120) {
  return makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4), tempo: makeTempo(tempo, 4) });
}

function scoreWith(measures, options = {}) {
  return makeScore({
    id: "playback-score",
    title: "Playback",
    instruments: [makeInstrument({ id: options.instrumentId ?? "instrument-p", name: options.instrumentName ?? "Piano", ...(options.percussion === undefined ? {} : { percussion: options.percussion }) })],
    parts: [makePart({ id: "p1", name: "Piano", instrumentId: options.instrumentId ?? "instrument-p", staves: [makeStaff({ id: "s1", number: 1, measures })] })],
  });
}

test("exact ticks, tempo changes, tie merging, and deterministic ordering", () => {
  const measure1 = makeMeasure({
    id: "m1", number: "1", attributes: attrs(120),
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(3, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4), tie: { start: true } }),
      makeNote({ id: "n2", position: fraction(1, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4) }),
    ] })],
  });
  const measure2 = makeMeasure({
    id: "m2", number: "2", attributes: attrs(60),
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n3", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4), tie: { stop: true } }),
      makeRest({ id: "r1", position: fraction(1, 4), writtenDuration: half }),
    ] })],
  });
  const timeline = buildPlaybackTimeline(scoreWith([measure1, measure2]));
  assert.equal(timeline.ticksPerQuarter, 960);
  assert.equal(timeline.durationTicks, 7680);
  assert.deepEqual(timeline.tempoEvents.map((event) => [event.tick, event.beatsPerMinute]), [[0, 120], [3840, 60]]);
  assert.equal(timeline.timeSignatureEvents.length, 1);
  assert.equal(timeline.keySignatureEvents.length, 1);
  assert.equal(timeline.notes.length, 2);
  const tied = timeline.notes.find((note) => note.sourceId === "n1");
  assert.equal(tied.startTick, 2880);
  assert.equal(tied.durationTicks, 1920);
  assert.equal(tied.endTick, 4800);
  assert.equal(tied.midiNote, 60);
  assert.equal(tied.tieGroup !== undefined, true);
  const d = timeline.notes.find((note) => note.sourceId === "n2");
  assert.equal(d.startTick, 960);
  assert.deepEqual(buildPlaybackTimeline(scoreWith([measure1, measure2])), timeline);
});

test("repeats expand measures with stable occurrence IDs", () => {
  const repeated = makeMeasure({
    id: "m1", number: "1", attributes: attrs(),
    barlines: [makeBarline({ location: "left", repeat: { direction: "forward" } }), makeBarline({ location: "right", repeat: { direction: "backward", times: 2 } })],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const final = makeMeasure({
    id: "m2", number: "2", attributes: attrs(),
    voices: [makeVoice({ id: "v2", number: 1, events: [makeNote({ id: "n2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4) })] })],
  });
  const timeline = buildPlaybackTimeline(scoreWith([repeated, final]));
  assert.equal(timeline.measures.length, 3);
  assert.deepEqual(timeline.measures.map((measure) => measure.index), [0, 0, 1]);
  assert.deepEqual(timeline.measures.map((measure) => measure.startTick), [0, 3840, 7680]);
  assert.equal(timeline.durationTicks, 11520);
  assert.equal(timeline.notes.filter((note) => note.sourceId === "n1").length, 2);
  assert.equal(new Set(timeline.notes.map((note) => note.id)).size, timeline.notes.length);
});

test("fine and navigation controls stop or jump deterministically", () => {
  const first = makeMeasure({ id: "m1", number: "1", attributes: attrs(), voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })] });
  const fine = makeMeasure({ id: "m2", number: "2", attributes: attrs(), navigation: [{ kind: "fine" }], voices: [makeVoice({ id: "v2", number: 1, events: [makeNote({ id: "n2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4) })] })] });
  const after = makeMeasure({ id: "m3", number: "3", attributes: attrs(), voices: [makeVoice({ id: "v3", number: 1, events: [makeNote({ id: "n3", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4) })] })] });
  const timeline = buildPlaybackTimeline(scoreWith([first, fine, after]));
  assert.deepEqual(timeline.measures.map((measure) => measure.index), [0, 1]);
  assert.equal(timeline.durationTicks, 7680);
  assert.equal(timeline.notes.length, 2);
});

test("percussion identity uses channel 9 and the written drum lane", () => {
  const measure = makeMeasure({ id: "m1", number: "1", attributes: attrs(), voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("F", 0, 4) })] })] });
  const timeline = buildPlaybackTimeline(scoreWith([measure], { instrumentId: "instrument-drums", instrumentName: "Drums", percussion: true }));
  assert.equal(timeline.notes[0].percussion, true);
  assert.equal(timeline.notes[0].channel, 9);
  assert.equal(timeline.notes[0].midiNote, 36);
  assert.equal(timeline.tracks[0].percussion, true);
});

function drumScore(events) {
  const measure = makeMeasure({ id: "m1", number: "1", attributes: attrs(), voices: [makeVoice({ id: "v1", number: 1, events })] });
  return scoreWith([measure], { instrumentId: "instrument-drums", instrumentName: "Drums", percussion: true });
}

test("Writer-style drum notes use the lane table, never their written pitch", () => {
  const cases = [
    ["kick", "F", 4, undefined, "down", 36],
    ["snare", "C", 5, "normal", "up", 38],
    ["closed-hat", "G", 5, "x", "up", 42],
    ["open-hat", "G", 5, "x-open", "up", 46],
    ["pedal-hat", "D", 4, "x", "down", 44],
    ["low-floor-tom", "E", 4, "normal", "down", 41],
    ["high-floor-tom", "G", 4, "normal", "down", 43],
    ["low-tom", "A", 4, "normal", "down", 45],
    ["low-mid-tom", "B", 4, "normal", "up", 47],
    ["hi-mid-tom", "D", 5, "normal", "up", 48],
    ["high-tom", "E", 5, "normal", "up", 50],
    ["crash", "A", 5, "x", "up", 49],
    ["ride", "F", 5, "x", "up", 51],
  ];
  const events = cases.map(([id, step, octave, notehead, stem]) => makeNote({
    id, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch(step, 0, octave),
    ...(notehead === undefined ? {} : { notehead }), stem,
  }));
  const timeline = buildPlaybackTimeline(drumScore(events));
  for (const [id, , , , , expected] of cases) {
    assert.equal(timeline.notes.find((note) => note.sourceId === id)?.midiNote, expected, `${id} resolved to the wrong drum key`);
  }
  assert.equal(timeline.notes.some((note) => [65, 72, 79].includes(note.midiNote)), false, "a whistle or cuica key leaked into a drum part");
});

test("Writer-style drum chords resolve each tone through its own lane", () => {
  const chord = makeChord({
    id: "c1", position: fraction(0, 4), writtenDuration: quarter,
    pitches: [makePitch("G", 0, 5), makePitch("C", 0, 5)],
    toneNoteheads: ["x", "normal"], stem: "up",
  });
  const timeline = buildPlaybackTimeline(drumScore([chord]));
  assert.deepEqual(timeline.notes.map((note) => note.midiNote), [42, 38]);
});

test("an explicit GM drum key in soundingPitch wins over the written lane", () => {
  const note = makeNote({
    id: "explicit", position: fraction(0, 4), writtenDuration: quarter,
    pitch: makePitch("C", 0, 5), soundingPitch: makePitch("F", 1, 2), notehead: "normal",
  });
  const timeline = buildPlaybackTimeline(drumScore([note]));
  assert.equal(timeline.notes[0].midiNote, 42);
});

test("a percussion note outside the lane table is diagnosed and stays silent", () => {
  const note = makeNote({ id: "unsupported", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 3) });
  const timeline = buildPlaybackTimeline(drumScore([note]));
  assert.equal(timeline.notes.length, 0);
  assert.ok(timeline.diagnostics.some((diagnostic) => diagnostic.code === "UNSUPPORTED_PERCUSSION_MAPPING"));
});

test("every GM drum lane resolves to its one key and display", () => {
  for (const mapping of Object.values(DRUM_INSTRUMENTS)) {
    const key = drumKeyForPitch({ step: mapping.step, octave: mapping.octave }, mapping.notehead, mapping.stem);
    assert.equal(key, mapping.aliasOf ?? mapping.key, `GM ${mapping.key} did not resolve back to its lane`);
  }
});

test("MusicXML midi-unpitched keeps its explicit GM drum key", () => {
  const xml = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Drum Kit</part-name><score-instrument id="P1-I38"><instrument-name>Acoustic Snare</instrument-name></score-instrument><midi-instrument id="P1-I38"><midi-channel>10</midi-channel><midi-program>1</midi-program><midi-unpitched>39</midi-unpitched></midi-instrument></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes><note><unpitched><display-step>C</display-step><display-octave>5</display-octave></unpitched><duration>4</duration><instrument id="P1-I38"/><voice>1</voice><type>quarter</type></note></measure></part></score-partwise>`;
  const timeline = buildPlaybackTimeline(readMusicXml(xml).score);
  assert.equal(timeline.notes[0].midiNote, 38);
});

test("playback expansion is bounded and reports the limit", () => {
  const measure = makeMeasure({ id: "m1", number: "1", attributes: attrs(), voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })] });
  const timeline = buildPlaybackTimeline(scoreWith([measure]), { maxMeasures: 1 });
  assert.equal(timeline.measures.length, 1);
  assert.ok(timeline.diagnostics.some((diagnostic) => diagnostic.code === "PLAYBACK_LIMIT_REACHED"));
});

test("a grace note sounds briefly before its main note", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes: attrs(120),
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeRest({ id: "r1", position: fraction(0, 4), writtenDuration: quarter }),
      makeNote({ id: "g1", position: fraction(1, 4), writtenDuration: makeWrittenDuration(8), pitch: makePitch("B", 0, 4), grace: true }),
      makeNote({ id: "n1", position: fraction(1, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5) }),
    ] })],
  });
  const timeline = buildPlaybackTimeline(scoreWith([measure]));
  const grace = timeline.notes.find((note) => note.sourceId === "g1");
  const main = timeline.notes.find((note) => note.sourceId === "n1");
  assert.ok(grace !== undefined);
  assert.equal(grace.startTick, 900);
  assert.equal(grace.durationTicks, 60);
  assert.equal(main.startTick, 960);
});

test("first and second endings skip the wrong pass and keep repeat timing", () => {
  const m1 = makeMeasure({
    id: "m1", number: "1", attributes: attrs(),
    barlines: [
      makeBarline({ location: "left", repeat: { direction: "forward" } }),
      makeBarline({ location: "right", endings: [{ number: "1", type: "start" }] }),
    ],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const m2 = makeMeasure({
    id: "m2", number: "2", attributes: attrs(),
    barlines: [makeBarline({ location: "right", repeat: { direction: "backward", times: 2 }, endings: [{ number: "1", type: "stop" }, { number: "2", type: "start" }] })],
    voices: [makeVoice({ id: "v2", number: 1, events: [makeNote({ id: "n2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4) })] })],
  });
  const m3 = makeMeasure({
    id: "m3", number: "3", attributes: attrs(),
    barlines: [makeBarline({ location: "right", endings: [{ number: "2", type: "stop" }] })],
    voices: [makeVoice({ id: "v3", number: 1, events: [makeNote({ id: "n3", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4) })] })],
  });
  const m4 = makeMeasure({
    id: "m4", number: "4", attributes: attrs(),
    voices: [makeVoice({ id: "v4", number: 1, events: [makeNote({ id: "n4", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("F", 0, 4) })] })],
  });
  const timeline = buildPlaybackTimeline(scoreWith([m1, m2, m3, m4]));
  assert.deepEqual(timeline.measures.map((measure) => measure.index), [0, 1, 0, 2, 3]);
  assert.equal(timeline.notes.filter((note) => note.sourceId === "n1").length, 2);
  assert.equal(timeline.notes.filter((note) => note.sourceId === "n2").length, 1);
  assert.equal(timeline.notes.filter((note) => note.sourceId === "n3").length, 1);
  assert.equal(timeline.durationTicks, 5 * 3840);
});

test("to-coda and da-capo use their resolved targets", () => {
  const first = makeMeasure({ id: "m1", number: "1", attributes: attrs(), voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })] });
  const toCoda = makeMeasure({ id: "m2", number: "2", attributes: attrs(), navigation: [{ kind: "to-coda", targetId: "m4" }], voices: [makeVoice({ id: "v2", number: 1, events: [makeNote({ id: "n2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4) })] })] });
  const skipped = makeMeasure({ id: "m3", number: "3", attributes: attrs(), voices: [makeVoice({ id: "v3", number: 1, events: [makeNote({ id: "n3", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4) })] })] });
  const coda = makeMeasure({ id: "m4", number: "4", attributes: attrs(), navigation: [{ kind: "fine" }], voices: [makeVoice({ id: "v4", number: 1, events: [makeNote({ id: "n4", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("F", 0, 4) })] })] });
  const after = makeMeasure({ id: "m5", number: "5", attributes: attrs(), voices: [makeVoice({ id: "v5", number: 1, events: [makeNote({ id: "n5", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("G", 0, 4) })] })] });
  const timeline = buildPlaybackTimeline(scoreWith([first, toCoda, skipped, coda, after]));
  assert.deepEqual(timeline.measures.map((measure) => measure.index), [0, 1, 3]);
  assert.equal(timeline.notes.length, 3);

  const dc1 = makeMeasure({ id: "d1", number: "1", attributes: attrs(), voices: [makeVoice({ id: "dv1", number: 1, events: [makeNote({ id: "dn1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })] });
  const dc2 = makeMeasure({ id: "d2", number: "2", attributes: attrs(), navigation: [{ kind: "fine" }], voices: [makeVoice({ id: "dv2", number: 1, events: [makeNote({ id: "dn2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4) })] })] });
  const dc3 = makeMeasure({ id: "d3", number: "3", attributes: attrs(), navigation: [{ kind: "da-capo" }], voices: [makeVoice({ id: "dv3", number: 1, events: [makeNote({ id: "dn3", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4) })] })] });
  const dc = buildPlaybackTimeline(scoreWith([dc1, dc2, dc3]));
  assert.deepEqual(dc.measures.map((measure) => measure.index), [0, 1, 2, 0, 1]);
});

test("dal-segno, to-coda and fine form a complete D.S. al Coda traversal", () => {
  const segno = makeMeasure({ id: "s1", number: "1", attributes: attrs(), navigation: [{ kind: "segno" }], voices: [makeVoice({ id: "sv1", number: 1, events: [makeNote({ id: "sn1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })] });
  const second = makeMeasure({ id: "s2", number: "2", attributes: attrs(), voices: [makeVoice({ id: "sv2", number: 1, events: [makeNote({ id: "sn2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4) })] })] });
  const toCoda = makeMeasure({ id: "s3", number: "3", attributes: attrs(), navigation: [{ kind: "to-coda", targetId: "s5" }], voices: [makeVoice({ id: "sv3", number: 1, events: [makeNote({ id: "sn3", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4) })] })] });
  const dalSegno = makeMeasure({ id: "s4", number: "4", attributes: attrs(), navigation: [{ kind: "dal-segno", targetId: "s1" }], voices: [makeVoice({ id: "sv4", number: 1, events: [makeNote({ id: "sn4", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("F", 0, 4) })] })] });
  const coda = makeMeasure({ id: "s5", number: "5", attributes: attrs(), navigation: [{ kind: "fine" }], voices: [makeVoice({ id: "sv5", number: 1, events: [makeNote({ id: "sn5", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("G", 0, 4) })] })] });
  const after = makeMeasure({ id: "s6", number: "6", attributes: attrs(), voices: [makeVoice({ id: "sv6", number: 1, events: [makeNote({ id: "sn6", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("A", 0, 4) })] })] });
  const timeline = buildPlaybackTimeline(scoreWith([segno, second, toCoda, dalSegno, coda, after]));
  assert.deepEqual(timeline.measures.map((measure) => measure.index), [0, 1, 2, 3, 0, 1, 2, 4]);
  assert.equal(timeline.notes.filter((note) => note.sourceId === "sn1").length, 2);
  assert.equal(timeline.notes.filter((note) => note.sourceId === "sn3").length, 2);
  assert.equal(timeline.notes.filter((note) => note.sourceId === "sn5").length, 1);
  assert.equal(timeline.notes.filter((note) => note.sourceId === "sn6").length, 0);
});

test("octave shifts change sounding pitch without changing written pitch", () => {
  const up = makeMeasure({
    id: "m1", number: "1", attributes: attrs(),
    directions: [{ id: "o1", position: fraction(0, 4), kind: "ottava", value: "8", octaveShift: { type: "up", size: 8, number: 1 } }],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const held = makeMeasure({
    id: "m2", number: "2", attributes: attrs(),
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const stop = makeMeasure({
    id: "m3", number: "3", attributes: attrs(),
    directions: [{ id: "o2", position: fraction(0, 4), kind: "ottava", value: "8", octaveShift: { type: "stop", size: 8, number: 1 } }],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n3", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const down = makeMeasure({
    id: "m4", number: "4", attributes: attrs(),
    directions: [{ id: "o3", position: fraction(0, 4), kind: "ottava", value: "8", octaveShift: { type: "down", size: 8, number: 1 } }],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n4", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const timeline = buildPlaybackTimeline(scoreWith([up, held, stop, down]));
  assert.equal(timeline.notes.find((note) => note.sourceId === "n1")?.midiNote, 72);
  assert.equal(timeline.notes.find((note) => note.sourceId === "n2")?.midiNote, 72);
  assert.equal(timeline.notes.find((note) => note.sourceId === "n3")?.midiNote, 60);
  assert.equal(timeline.notes.find((note) => note.sourceId === "n4")?.midiNote, 48);
  assert.equal(timeline.notes.find((note) => note.sourceId === "n1")?.pitch.octave, 4);
  assert.equal(timeline.notes.find((note) => note.sourceId === "n1")?.soundingPitch.octave, 5);
});

test("dynamics set playback velocity and carry across measures", () => {
  const measure1 = makeMeasure({
    id: "m1", number: "1", attributes: attrs(),
    directions: [
      { id: "d1", position: fraction(0, 4), kind: "dynamic", value: "p" },
      { id: "d2", position: fraction(2, 4), kind: "dynamic", value: "f" },
    ],
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) }),
      makeNote({ id: "n2", position: fraction(1, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4) }),
      makeNote({ id: "n3", position: fraction(2, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4) }),
      makeNote({ id: "n4", position: fraction(3, 4), writtenDuration: quarter, pitch: makePitch("F", 0, 4) }),
    ] })],
  });
  const measure2 = makeMeasure({
    id: "m2", number: "2", attributes: attrs(),
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n5", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("G", 0, 4) }),
      makeNote({ id: "n6", position: fraction(1, 4), writtenDuration: quarter, pitch: makePitch("A", 0, 4), dynamics: [{ value: "pp" }] }),
    ] })],
  });
  const timeline = buildPlaybackTimeline(scoreWith([measure1, measure2]));
  assert.deepEqual(timeline.notes.map(({ velocity }) => velocity), [0.42, 0.42, 0.8, 0.8, 0.8, 0.32]);
  assert.deepEqual(timeline.notes.map(({ velocityExplicit }) => velocityExplicit), [true, true, true, true, true, true]);
});

test("the default playback velocity is normalized like file velocity", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes: attrs(),
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) }),
    ] })],
  });
  const timeline = buildPlaybackTimeline(scoreWith([measure]));
  assert.equal(timeline.notes[0].velocity, 0.8);
  assert.equal(timeline.notes[0].velocityExplicit, undefined);
});

test("more than one dal-segno return is followed once per mark", () => {
  const m = (id, number, navigation) => makeMeasure({
    id, number, attributes: attrs(), ...(navigation === undefined ? {} : { navigation }),
    voices: [makeVoice({ id: `v${id}`, number: 1, events: [makeNote({ id: `n${id}`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const measures = [
    m("a1", "1", [{ kind: "segno" }]),
    m("a2", "2"),
    m("a3", "3", [{ kind: "dal-segno", targetId: "a1" }]),
    m("b1", "4", [{ kind: "segno" }]),
    m("b2", "5"),
    m("b3", "6", [{ kind: "dal-segno", targetId: "b1" }]),
    m("c1", "7"),
  ];
  const timeline = buildPlaybackTimeline(scoreWith(measures));
  assert.deepEqual(timeline.measures.map((measure) => measure.index), [0, 1, 2, 0, 1, 2, 3, 4, 5, 3, 4, 5, 6]);
  assert.equal(timeline.notes.filter((note) => note.sourceId === "na3").length, 2);
  assert.equal(timeline.notes.filter((note) => note.sourceId === "nb3").length, 2);
  assert.deepEqual(timeline.diagnostics, []);
});

test("swing delays off-beat eighths and shortens them to the beat", () => {
  const eighth = makeWrittenDuration(8);
  const measure = makeMeasure({
    id: "m1", number: "1", attributes: attrs(),
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 8), writtenDuration: eighth, pitch: makePitch("C", 0, 4) }),
      makeNote({ id: "n2", position: fraction(1, 8), writtenDuration: eighth, pitch: makePitch("D", 0, 4) }),
      makeNote({ id: "n3", position: fraction(2, 8), writtenDuration: eighth, pitch: makePitch("E", 0, 4) }),
      makeNote({ id: "n4", position: fraction(3, 8), writtenDuration: eighth, pitch: makePitch("F", 0, 4) }),
    ] })],
  });
  const straight = buildPlaybackTimeline(scoreWith([measure]));
  assert.deepEqual(straight.notes.map((note) => note.startTick), [0, 480, 960, 1440]);
  const swung = buildPlaybackTimeline(scoreWith([measure]), { swing: { ratio: 2 / 3, unit: 8 } });
  assert.deepEqual(swung.notes.map((note) => note.startTick), [0, 640, 960, 1600]);
  assert.deepEqual(swung.notes.map((note) => note.durationTicks), [480, 320, 480, 320]);
});

test("staccato shortens notes and accents raise velocity", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes: attrs(),
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "plain", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) }),
      makeNote({ id: "staccato", position: fraction(1, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4), articulations: ["staccato"] }),
      makeNote({ id: "staccatissimo", position: fraction(2, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4), articulations: ["staccatissimo"] }),
      makeNote({ id: "accent", position: fraction(3, 4), writtenDuration: quarter, pitch: makePitch("F", 0, 4), articulations: ["accent", "staccato"] }),
    ] })],
  });
  const timeline = buildPlaybackTimeline(scoreWith([measure]));
  const byId = Object.fromEntries(timeline.notes.map((note) => [note.sourceId, note]));
  assert.equal(byId.plain.durationTicks, 960);
  assert.equal(byId.staccato.durationTicks, 480);
  assert.equal(byId.staccatissimo.durationTicks, 240);
  assert.equal(byId.accent.durationTicks, 480);
  assert.equal(byId.plain.velocity, 0.8);
  assert.equal(byId.accent.velocity, 0.95);
});

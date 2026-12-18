import assert from "node:assert/strict";
import test from "node:test";
import {
  DRUM_DISPLAY, GM_PROGRAM_NAMES, accidentalGlyph, buildPlaybackTimeline, drumDisplayFor, drumKeyForPitch, layoutScore,
  midiToScore, noteheadGlyphFor, pitchAtStaffY, profileForInstrumentName, profileForMidiProgram, readMidiFile, readMusicXml, staffY,
} from "../dist/index.js";

function midiFile(overrides = {}) {
  return {
    format: 0,
    ticksPerQuarter: 480,
    tracks: [{ index: 0, name: "Track 1", eventCount: 2 }],
    notes: [{ track: 0, channel: 0, note: 48, velocity: 100, startTick: 0, endTick: 480 }],
    tempos: [{ tick: 0, microsecondsPerQuarter: 500000 }],
    timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
    keySignatures: [],
    ...overrides,
  };
}

test("GM program profiles choose names, clefs, and written transposition", () => {
  assert.equal(GM_PROGRAM_NAMES.length, 128);
  assert.equal(profileForMidiProgram(0).name, "Acoustic Grand Piano");
  assert.deepEqual(profileForMidiProgram(40).clef, { sign: "G", line: 2 });
  assert.deepEqual(profileForMidiProgram(41).clef, { sign: "C", line: 3 });
  assert.deepEqual(profileForMidiProgram(42).clef, { sign: "F", line: 4 });
  assert.equal(profileForMidiProgram(24).transposeChromatic, -12);
  assert.equal(profileForMidiProgram(32).transposeChromatic, -12);
  assert.equal(profileForMidiProgram(65).transposeChromatic, -9);
  assert.equal(profileForMidiProgram(72).transposeChromatic, 12);
  assert.equal(profileForInstrumentName("Drum Kit")?.percussion, true);
  assert.equal(profileForInstrumentName("Cello")?.clef.sign, "F");
  assert.equal(profileForInstrumentName("Bass Clarinet")?.id, "woodwind.bass-clarinet");
  assert.equal(profileForInstrumentName("Bass Clarinet")?.transposeChromatic, -14);
  assert.equal(profileForInstrumentName("Bass Trombone")?.clef.sign, "F");
  assert.equal(profileForInstrumentName("Bassoon")?.clef.sign, "F");
  assert.equal(profileForInstrumentName("Saxophone")?.clef.sign, "G");
  assert.equal(profileForInstrumentName("Trombone")?.clef.sign, "F");
  assert.equal(profileForInstrumentName("Tuba")?.clef.sign, "F");
  assert.equal(profileForInstrumentName("Timpani")?.clef.sign, "F");
  assert.equal(profileForInstrumentName("Bass Flute")?.id, "woodwind.bass-flute");
  assert.equal(profileForInstrumentName("Bass Drum")?.percussion, true);
  assert.equal(profileForInstrumentName("Piccolo")?.transposeChromatic, 12);
  assert.equal(profileForInstrumentName("Bass Guitar")?.transposeChromatic, -12);
  assert.equal(profileForInstrumentName("Guitar")?.clef.octaveChange, -1);
  assert.equal(profileForInstrumentName("Bass")?.transposeChromatic, -12);
});

test("named transposing instruments keep their written octave", () => {
  assert.equal(profileForInstrumentName("Bass Flute")?.transposeChromatic, -12);
  assert.equal(profileForInstrumentName("Alto Flute")?.transposeChromatic, -5);
  assert.equal(profileForInstrumentName("Contrabass Flute")?.transposeChromatic, -24);
  assert.equal(profileForInstrumentName("Eb Clarinet")?.transposeChromatic, 3);
  assert.equal(profileForInstrumentName("Clarinet in A")?.transposeChromatic, -3);
  assert.equal(profileForInstrumentName("Contrabass Clarinet")?.transposeChromatic, -26);
  assert.equal(profileForInstrumentName("Trumpet in C")?.transposeChromatic, 0);
  assert.equal(profileForInstrumentName("Trumpet in D")?.transposeChromatic, 2);
  assert.equal(profileForInstrumentName("Flugelhorn")?.transposeChromatic, -2);
  assert.equal(profileForInstrumentName("Cornet")?.transposeChromatic, -2);
  assert.equal(profileForInstrumentName("Celesta")?.transposeChromatic, 12);
  assert.equal(profileForInstrumentName("Glockenspiel")?.transposeChromatic, 24);
  assert.equal(profileForInstrumentName("Xylophone")?.transposeChromatic, 12);
  assert.equal(profileForInstrumentName("Tubular Bells")?.transposeChromatic, 12);
  assert.equal(profileForInstrumentName("Alto Trombone")?.clef.sign, "C");
  assert.equal(profileForMidiProgram(8).transposeChromatic, 12);
  assert.equal(profileForMidiProgram(9).transposeChromatic, 24);
  assert.equal(profileForMidiProgram(13).transposeChromatic, 12);
  assert.equal(profileForMidiProgram(14).transposeChromatic, 12);
});

test("a real MIDI track name wins over its General MIDI program", () => {
  const bassClarinet = midiToScore(midiFile({
    tracks: [{ index: 0, name: "Bass Clarinet", eventCount: 1 }],
    notes: [{ track: 0, channel: 0, note: 58, velocity: 100, startTick: 0, endTick: 480 }],
    programChanges: [{ track: 0, channel: 0, tick: 0, program: 71 }],
  }));
  assert.equal(bassClarinet.parts[0].name, "Bass Clarinet");
  assert.deepEqual(bassClarinet.parts[0].staves[0].measures[0].attributes.clef, { sign: "G", line: 2 });
  const bassClarinetNote = bassClarinet.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.deepEqual(bassClarinetNote.pitch, { step: "C", alter: 0, octave: 5 });
  assert.deepEqual(bassClarinetNote.soundingPitch, { step: "A", alter: 1, octave: 3 });

  const cello = midiToScore(midiFile({
    tracks: [{ index: 0, name: "Cello", eventCount: 1 }],
    notes: [{ track: 0, channel: 0, note: 48, velocity: 100, startTick: 0, endTick: 480 }],
    programChanges: [{ track: 0, channel: 0, tick: 0, program: 0 }],
  }));
  assert.deepEqual(cello.parts[0].staves[0].measures[0].attributes.clef, { sign: "F", line: 4 });

  const piccolo = midiToScore(midiFile({
    tracks: [{ index: 0, name: "Piccolo", eventCount: 1 }],
    notes: [{ track: 0, channel: 0, note: 84, velocity: 100, startTick: 0, endTick: 480 }],
    programChanges: [{ track: 0, channel: 0, tick: 0, program: 73 }],
  }));
  assert.deepEqual(piccolo.parts[0].staves[0].measures[0].attributes.clef, { sign: "G", line: 2 });
  assert.deepEqual(piccolo.parts[0].staves[0].measures[0].voices[0].events[0].pitch, { step: "C", alter: 0, octave: 5 });
});

test("an octave clef changes the glyph, not the written staff position", () => {
  const xml = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><key><fifths>1</fifths></key><clef><sign>G</sign><line>2</line><clef-octave-change>-1</clef-octave-change></clef></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(xml);
  const layout = layoutScore(parsed.score);
  const staff = layout.staves[0];
  assert.deepEqual(parsed.score.parts[0].staves[0].measures[0].voices[0].events[0].soundingPitch, { step: "C", alter: 0, octave: 3 });
  assert.equal(layout.symbols.find((symbol) => symbol.kind === "clef")?.glyphName, "gClef8vb");
  assert.equal(layout.events[0].noteheads[0].y, staffY({ step: "C", alter: 0, octave: 4 }, { sign: "G", line: 2 }, staff.y, staff.height));
  const keyYs = layout.symbols.filter((symbol) => symbol.kind === "key").map((symbol) => symbol.y);
  const plain = layoutScore(readMusicXml(xml.replace("<clef-octave-change>-1</clef-octave-change>", "")).score);
  assert.deepEqual(keyYs, plain.symbols.filter((symbol) => symbol.kind === "key").map((symbol) => symbol.y));
});

test("staffY and pitchAtStaffY keep the written position under an octave clef", () => {
  const y = staffY({ step: "C", alter: 0, octave: 5 }, { sign: "G", line: 2 }, 0, 4);
  assert.deepEqual(pitchAtStaffY(y, { sign: "G", line: 2, octaveChange: -1 }, 0, 4), { step: "C", alter: 0, octave: 5 });
});

test("an extreme clef octave change is a diagnostic, not a crash", () => {
  const xml = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><clef><sign>G</sign><line>2</line><clef-octave-change>100</clef-octave-change></clef></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(xml);
  assert.ok(parsed.diagnostics.some((diagnostic) => diagnostic.code === "INVALID_CLEF_OCTAVE" && diagnostic.severity === "warning"));
  assert.equal(parsed.score.parts[0].staves[0].measures[0].voices[0].events[0].pitch.octave, 4);
});

test("a percussion clef line places the glyph but does not move the drum lanes", () => {
  const xml = (line) => `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Drums</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><key><fifths>2</fifths></key><clef><sign>percussion</sign>${line === undefined ? "" : `<line>${line}</line>`}</clef></attributes><note><unpitched><display-step>C</display-step><display-octave>5</display-octave></unpitched><duration>4</duration><type>whole</type></note></measure></part></score-partwise>`;
  const plain = layoutScore(readMusicXml(xml(undefined)).score);
  const lined = layoutScore(readMusicXml(xml(3)).score);
  assert.equal(lined.events[0].noteheads[0].y, plain.events[0].noteheads[0].y);
  assert.equal(lined.symbols.find((symbol) => symbol.kind === "clef")?.glyphName, "unpitchedPercussionClef1");
  assert.equal(lined.symbols.filter((symbol) => symbol.kind === "key").length, 0);
  assert.equal(lined.events.flatMap((event) => event.accidentals ?? []).length, 0);
});

test("MusicXML lower staves without a clef default to bass clef", () => {
  const xml = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Organ</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><staves>3</staves></attributes><note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><type>whole</type><staff>1</staff></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(xml);
  assert.deepEqual(parsed.score.parts[0].staves[0].measures[0].attributes.clef, { sign: "G", line: 2 });
  assert.deepEqual(parsed.score.parts[0].staves[1].measures[0].attributes.clef, { sign: "F", line: 4 });
  assert.deepEqual(parsed.score.parts[0].staves[2].measures[0].attributes.clef, { sign: "F", line: 4 });
});

test("MIDI program changes are read and drive the generated part", () => {
  const bytes = [];
  const u16 = (value) => bytes.push((value >> 8) & 255, value & 255);
  const u32 = (value) => bytes.push((value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255);
  const track = [0x00, 0xc0, 0x2a, 0x00, 0x90, 0x30, 0x64, 0x83, 0x60, 0x80, 0x30, 0x40, 0x00, 0xff, 0x2f, 0x00];
  bytes.push(0x4d, 0x54, 0x68, 0x64); u32(6); u16(0); u16(1); u16(480);
  bytes.push(0x4d, 0x54, 0x72, 0x6b); u32(track.length); bytes.push(...track);
  const parsed = readMidiFile(new Uint8Array(bytes));
  assert.deepEqual(parsed.midi.programChanges, [{ track: 0, channel: 0, tick: 0, program: 42 }]);
  const score = midiToScore(parsed.midi);
  assert.equal(score.parts[0].name, "Cello");
  assert.deepEqual(score.parts[0].staves[0].measures[0].attributes.clef, { sign: "F", line: 4 });
});

test("MIDI bank-select controllers are read and attached to the program change", () => {
  const bytes = [];
  const u16 = (value) => bytes.push((value >> 8) & 255, value & 255);
  const u32 = (value) => bytes.push((value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255);
  const track = [0x00, 0xb0, 0x00, 0x01, 0x00, 0xb0, 0x20, 0x02, 0x00, 0xc0, 0x2a, 0x00, 0xff, 0x2f, 0x00];
  bytes.push(0x4d, 0x54, 0x68, 0x64); u32(6); u16(0); u16(1); u16(480);
  bytes.push(0x4d, 0x54, 0x72, 0x6b); u32(track.length); bytes.push(...track);
  const parsed = readMidiFile(new Uint8Array(bytes));
  assert.deepEqual(parsed.midi.controllerChanges, [
    { track: 0, channel: 0, tick: 0, controller: 0, value: 1 },
    { track: 0, channel: 0, tick: 0, controller: 32, value: 2 },
  ]);
  assert.deepEqual(parsed.midi.programChanges, [{ track: 0, channel: 0, tick: 0, program: 42, bank: 130 }]);
});

test("an empty generated MIDI measure gets a whole-measure rest", () => {
  const score = midiToScore(midiFile({
    notes: [{ track: 0, channel: 0, note: 60, velocity: 100, startTick: 1920, endTick: 2400 }],
  }));
  const measures = score.parts[0].staves[0].measures;
  const events = measures[0].voices[0].events;
  assert.equal(events.length, 1);
  assert.equal(events[0].kind, "rest");
  assert.equal(events[0].writtenDuration.base, 1);
});

test("overlapping MIDI notes are split into separate voices", () => {
  const score = midiToScore(midiFile({
    notes: [
      { track: 0, channel: 0, note: 60, velocity: 100, startTick: 0, endTick: 1920 },
      { track: 0, channel: 0, note: 64, velocity: 100, startTick: 480, endTick: 960 },
    ],
  }));
  const voices = score.parts[0].staves[0].measures[0].voices;
  assert.equal(voices.length, 2);
  assert.equal(voices[0].events[0].writtenDuration.base, 1);
  assert.deepEqual(voices[1].events[0].position, { numerator: 1, denominator: 4 });
});

test("MIDI time, key and tempo changes reach the generated measures", () => {
  const score = midiToScore(midiFile({
    notes: [
      { track: 0, channel: 0, note: 60, velocity: 100, startTick: 0, endTick: 480 },
      { track: 0, channel: 0, note: 62, velocity: 100, startTick: 1920, endTick: 2400 },
    ],
    timeSignatures: [
      { tick: 0, numerator: 4, denominator: 4 },
      { tick: 1920, numerator: 3, denominator: 4 },
    ],
    keySignatures: [
      { tick: 0, fifths: 0, mode: "major" },
      { tick: 1920, fifths: 2, mode: "major" },
    ],
    tempos: [
      { tick: 0, microsecondsPerQuarter: 500000 },
      { tick: 1920, microsecondsPerQuarter: 1000000 },
    ],
  }));
  const measures = score.parts[0].staves[0].measures;
  assert.equal(measures.length, 2);
  assert.deepEqual(measures[1].attributes.time, { beats: 3, beatUnit: 4 });
  assert.equal(measures[1].attributes.key.fifths, 2);
  assert.equal(measures[1].attributes.tempo.beatsPerMinute, 60);
});

test("a MIDI note crossing a barline gets tie start and stop", () => {
  const score = midiToScore(midiFile({
    notes: [{ track: 0, channel: 0, note: 60, velocity: 100, startTick: 1440, endTick: 2400 }],
  }));
  const first = score.parts[0].staves[0].measures[0].voices[0].events[0];
  const second = score.parts[0].staves[0].measures[1].voices[0].events[0];
  assert.equal(first.tie?.start, true);
  assert.equal(second.tie?.stop, true);
});

test("a MIDI gap between notes becomes a rest in the generated preview", () => {
  const score = midiToScore(midiFile({
    notes: [
      { track: 0, channel: 0, note: 60, velocity: 100, startTick: 0, endTick: 480 },
      { track: 0, channel: 0, note: 62, velocity: 100, startTick: 960, endTick: 1440 },
    ],
  }));
  const events = score.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events.length, 4);
  assert.equal(events[1].kind, "rest");
  assert.deepEqual(events[1].position, { numerator: 1, denominator: 4 });
  assert.equal(events[3].kind, "rest");
  assert.deepEqual(events[3].position, { numerator: 3, denominator: 4 });
});

test("a MIDI track with two programs becomes two generated parts", () => {
  const score = midiToScore(midiFile({
    notes: [
      { track: 0, channel: 0, note: 48, velocity: 100, startTick: 0, endTick: 480 },
      { track: 0, channel: 0, note: 60, velocity: 100, startTick: 480, endTick: 960 },
    ],
    programChanges: [
      { track: 0, channel: 0, tick: 0, program: 0 },
      { track: 0, channel: 0, tick: 480, program: 42 },
    ],
  }));
  assert.equal(score.parts.length, 2);
  assert.match(score.parts[0].name, /Piano/);
  assert.match(score.parts[1].name, /Cello/);
  assert.equal(score.parts[0].staves[0].measures[0].voices[0].events.filter((event) => event.kind === "note").length, 1);
  assert.equal(score.parts[1].staves[0].measures[0].voices[0].events.filter((event) => event.kind === "note").length, 1);
});

test("a MIDI SysEx message is skipped without losing the following note", () => {
  const bytes = [];
  const u16 = (value) => bytes.push((value >> 8) & 255, value & 255);
  const u32 = (value) => bytes.push((value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255);
  const sysex = [0x00, 0xf0, 0x05, 0x7e, 0x7f, 0x09, 0x01, 0xf7];
  const note = [0x00, 0x90, 0x3c, 0x64, 0x83, 0x60, 0x80, 0x3c, 0x40, 0x00, 0xff, 0x2f, 0x00];
  const track = [...sysex, ...note];
  bytes.push(0x4d, 0x54, 0x68, 0x64); u32(6); u16(0); u16(1); u16(480);
  bytes.push(0x4d, 0x54, 0x72, 0x6b); u32(track.length); bytes.push(...track);
  const parsed = readMidiFile(new Uint8Array(bytes));
  assert.equal(parsed.midi.notes.length, 1);
  assert.equal(parsed.midi.notes[0].note, 60);
});

test("an explicit drum notehead disambiguates a shared display pitch", () => {
  assert.equal(drumKeyForPitch({ step: "C", octave: 5 }), 38);
  assert.equal(drumKeyForPitch({ step: "C", octave: 5 }, "x"), 37);
  assert.equal(drumKeyForPitch({ step: "C", octave: 5 }, "normal"), 38);
  assert.equal(drumKeyForPitch({ step: "F", octave: 4 }), 36);
});

test("MIDI program, bank and channel reach the generated score instrument", () => {
  const score = midiToScore(midiFile({
    notes: [{ track: 0, channel: 3, note: 48, velocity: 100, startTick: 0, endTick: 480 }],
    programChanges: [{ track: 0, channel: 3, tick: 0, program: 30, bank: 2 }],
  }));
  assert.deepEqual(
    { program: score.instruments[0].midiProgram, bank: score.instruments[0].midiBank, channel: score.instruments[0].midiChannel },
    { program: 30, bank: 2, channel: 3 },
  );
  assert.equal(buildPlaybackTimeline(score).notes[0].channel, 3);
});

test("a guitar profile writes an octave above the sounding MIDI pitch", () => {
  const score = midiToScore(midiFile({ programChanges: [{ track: 0, channel: 0, tick: 0, program: 24 }] }));
  const event = score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.equal(event.pitch.octave, 4);
  assert.equal(event.soundingPitch.octave, 3);
  const timeline = buildPlaybackTimeline(score);
  assert.equal(timeline.notes[0].midiNote, 48);
});

test("a MIDI guitar keeps written note positions under its octave clef", () => {
  const score = midiToScore(midiFile({ programChanges: [{ track: 0, channel: 0, tick: 0, program: 24 }] }));
  const layout = layoutScore(score);
  const staff = layout.staves[0];
  const written = score.parts[0].staves[0].measures[0].voices[0].events[0].pitch;
  assert.equal(layout.events[0].noteheads[0].y, staffY(written, { sign: "G", line: 2 }, staff.y, staff.height));
});

test("the GM drum map covers GM1 35-81 and GM2 27-34, 82-87", () => {
  assert.equal(Object.keys(DRUM_DISPLAY).length, 61);
  assert.deepEqual(drumDisplayFor(36), { step: "F", octave: 4, stem: "down" });
  assert.deepEqual(drumDisplayFor(37), { step: "C", octave: 5, notehead: "x", stem: "up" });
  assert.deepEqual(drumDisplayFor(38), { step: "C", octave: 5, stem: "up" });
  assert.deepEqual(drumDisplayFor(42), { step: "G", octave: 5, notehead: "x", stem: "up" });
  assert.deepEqual(drumDisplayFor(46), { step: "G", octave: 5, notehead: "x-open", stem: "up" });
  assert.deepEqual(drumDisplayFor(44), { step: "D", octave: 4, notehead: "x", stem: "down" });
  assert.deepEqual(drumDisplayFor(45), { step: "A", octave: 4, stem: "down" });
  assert.deepEqual(drumDisplayFor(48), { step: "D", octave: 5, stem: "up" });
  assert.deepEqual(drumDisplayFor(60), { step: "B", octave: 5, stem: "up" });
  assert.deepEqual(drumDisplayFor(81), { step: "A", octave: 6, notehead: "diamond", stem: "up" });
  assert.deepEqual(drumDisplayFor(27), { step: "A", octave: 3, notehead: "x", stem: "down" });
  assert.deepEqual(drumDisplayFor(34), { step: "G", octave: 3, notehead: "circle-x", stem: "down" });
  assert.deepEqual(drumDisplayFor(87), { step: "G", octave: 3, stem: "down" });
});

test("GM2 effect keys use dedicated low ledger lanes outside the kit", () => {
  for (const key of [27, 28, 29, 30, 31, 32, 33, 34]) {
    const value = drumDisplayFor(key);
    assert.ok(value !== undefined, `GM2 key ${key} has no display`);
    assert.equal(value.octave, 3, `GM2 key ${key} left the low ledger lanes`);
    assert.equal(value.stem, "down", `GM2 key ${key} should stem down`);
  }
  for (const key of [82, 83, 84, 85]) {
    const value = drumDisplayFor(key);
    assert.ok(value !== undefined, `GM2 key ${key} has no display`);
    assert.equal(value.octave, 6, `GM2 key ${key} left the auxiliary ledger lanes`);
    assert.equal(value.stem, "up", `GM2 key ${key} should stem up`);
  }
  assert.deepEqual(drumDisplayFor(28), { step: "A", octave: 3, notehead: "triangle", stem: "down" });
  assert.deepEqual(drumDisplayFor(31), { step: "G", octave: 3, notehead: "x", stem: "down" });
  assert.deepEqual(drumDisplayFor(82), { step: "B", octave: 6, notehead: "diamond", stem: "up" });
  const notes = [27, 28, 29, 30, 31, 32, 33, 34].map((note, index) => ({
    track: 0, channel: 9, note, velocity: 100, startTick: index * 120, endTick: index * 120 + 120,
  }));
  const score = midiToScore(midiFile({
    tracks: [{ index: 0, name: "Drums", eventCount: notes.length }],
    notes,
  }));
  const layout = layoutScore(score);
  const staff = layout.staves[0];
  for (const event of layout.events) {
    assert.ok(event.noteheads[0] !== undefined);
    assert.ok(event.noteheads[0].y > staff.y + 4 * staff.lineSpacing, `${event.sourceId} should draw below the staff`);
  }
});

test("MusicXML midi-unpitched notes use the canonical lane table", () => {
  const cases = [
    [53, { step: "F", octave: 5 }, "diamond", "up"],
    [66, { step: "A", octave: 6 }, "normal", "up"],
    [86, { step: "A", octave: 3 }, "normal", "down"],
    [87, { step: "G", octave: 3 }, "normal", "down"],
  ];
  for (const [key, pitch, notehead, stem] of cases) {
    const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Drum Kit</part-name><score-instrument id="P1-I${key}"><instrument-name>Drum ${key}</instrument-name></score-instrument><midi-instrument id="P1-I${key}"><midi-channel>10</midi-channel><midi-program>1</midi-program><midi-unpitched>${key + 1}</midi-unpitched></midi-instrument></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes><note><unpitched><display-step>C</display-step><display-octave>5</display-octave></unpitched><duration>4</duration><instrument id="P1-I${key}"/><voice>1</voice><type>quarter</type></note></measure></part></score-partwise>`;
    const event = readMusicXml(source).score.parts[0].staves[0].measures[0].voices[0].events[0];
    assert.deepEqual(event.pitch, { step: pitch.step, alter: 0, octave: pitch.octave }, `GM ${key} written pitch`);
    assert.equal(event.notehead, notehead === "normal" ? undefined : notehead, `GM ${key} notehead`);
    assert.equal(event.stem, stem, `GM ${key} stem`);
  }
});

test("a written drum lane resolves to the one instrument that owns it", () => {
  assert.equal(drumKeyForPitch({ step: "A", octave: 5 }, "x"), 49);
  assert.equal(drumKeyForPitch({ step: "C", octave: 5 }, "x"), 37);
  assert.equal(drumKeyForPitch({ step: "C", octave: 5 }, "normal"), 38);
  assert.equal(drumKeyForPitch({ step: "B", octave: 5 }, "circle-x"), 39);
  assert.equal(drumKeyForPitch({ step: "B", octave: 6 }, "diamond"), 82);
  assert.equal(drumKeyForPitch({ step: "A", octave: 3 }, "x"), 27);
  assert.equal(drumKeyForPitch({ step: "A", octave: 3 }, "normal"), 86);
  assert.equal(drumKeyForPitch({ step: "F", octave: 5 }, "x"), 51);
});

test("open hi-hat draws one x head with a small o above", () => {
  const notes = [42, 46].map((note, index) => ({
    track: 0, channel: 9, note, velocity: 100, startTick: index * 480, endTick: index * 480 + 240,
  }));
  const score = midiToScore(midiFile({
    tracks: [{ index: 0, name: "Drums", eventCount: notes.length }],
    notes,
  }));
  const modelEvents = score.parts[0].staves[0].measures[0].voices.flatMap((voice) => voice.events);
  assert.deepEqual(modelEvents.map((event) => event.notehead), ["x", "x-open"]);
  const openModel = modelEvents.find((event) => event.notehead === "x-open");
  assert.ok(openModel !== undefined);
  const layout = layoutScore(score);
  const open = layout.events.find((event) => event.sourceId === openModel.id);
  assert.ok(open !== undefined);
  assert.equal(open.noteheads.length, 1);
  assert.equal(open.noteheads[0]?.glyphName, "noteheadXBlack");
  const mark = layout.marks.find((candidate) => candidate.kind === "articulation" && candidate.value === "open-hi-hat");
  assert.ok(mark !== undefined, "open hi-hat produced no o mark");
  assert.equal(mark.glyphName, "brassMuteOpen");
  assert.equal(mark.placement, "above");
  assert.ok(mark.y < open.noteheads[0].y, "o mark should sit above the x head");
  assert.equal(layout.marks.filter((candidate) => candidate.kind === "articulation" && candidate.value === "open-hi-hat").length, 1);
});

test("MIDI drum notes keep their display pitch and their sounding GM key", () => {
  const notes = [35, 42, 49, 60, 81].map((note, index) => ({
    track: 0, channel: 9, note, velocity: 100, startTick: index * 120, endTick: index * 120 + 120,
  }));
  const score = midiToScore(midiFile({
    tracks: [{ index: 0, name: "Drums", eventCount: notes.length }],
    notes,
  }));
  const events = score.parts[0].staves[0].measures[0].voices.flatMap((voice) => voice.events);
  assert.deepEqual(events.map((event) => event.soundingPitch.step), ["B", "F", "C", "C", "A"]);
  const timeline = buildPlaybackTimeline(score);
  assert.deepEqual(timeline.notes.map((note) => note.midiNote), [35, 42, 49, 60, 81]);
  const layout = layoutScore(score);
  assert.deepEqual(layout.events.map((event) => event.noteheads[0]?.pitch), ["F4", "G5", "A5", "B5", "A6"]);
  assert.equal(layout.events.filter((event) => event.noteheads[0]?.glyphName === "noteheadXBlack").length, 2);
  assert.equal(layout.events.filter((event) => event.noteheads[0]?.glyphName === "noteheadDiamondBlack").length, 1);
});

test("a named MusicXML instrument supplies its default clef when the file omits one", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Cello</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>3</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  assert.deepEqual(parsed.score.parts[0].staves[0].measures[0].attributes.clef, { sign: "F", line: 4 });
});

test("a MusicXML midi-program supplies a default clef for a generic part name", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Part 1</part-name><midi-instrument id="P1-I1"><midi-program>43</midi-program></midi-instrument></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>3</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  assert.deepEqual(parsed.score.parts[0].staves[0].measures[0].attributes.clef, { sign: "F", line: 4 });
});

test("MusicXML unpitched instruments keep the GM key as their sounding pitch", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Drum Kit</part-name><score-instrument id="P1-I43"><instrument-name>Closed Hi-Hat</instrument-name></score-instrument><midi-instrument id="P1-I43"><midi-channel>10</midi-channel><midi-program>1</midi-program><midi-unpitched>43</midi-unpitched></midi-instrument></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes><note><unpitched><display-step>G</display-step><display-octave>5</display-octave></unpitched><duration>4</duration><instrument id="P1-I43"/><voice>1</voice><type>quarter</type><notehead>x</notehead></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const event = parsed.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.deepEqual(event.pitch, { step: "G", alter: 0, octave: 5 });
  assert.deepEqual(event.soundingPitch, { step: "F", alter: 1, octave: 2 });
  const timeline = buildPlaybackTimeline(parsed.score);
  assert.equal(timeline.notes[0].midiNote, 42);
});

test("MusicXML part groups keep their parts and bracket symbol", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><part-group type="start" number="1"><group-symbol>bracket</group-symbol><group-name>Strings</group-name></part-group><score-part id="P1"><part-name>Violin</part-name></score-part><score-part id="P2"><part-name>Viola</part-name></score-part><part-group type="stop" number="1"/></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note></measure></part><part id="P2"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  assert.deepEqual(parsed.score.partGroups, [{ id: "part-group-1", symbol: "bracket", name: "Strings", partIds: ["P1", "P2"] }]);
});

test("MusicXML TAB string and fret are kept with the staff line count", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><staff-details number="1"><staff-lines>6</staff-lines></staff-details><clef><sign>TAB</sign><line>5</line></clef></attributes><note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><technical><string>1</string><fret>3</fret></technical></notations></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  assert.equal(parsed.score.parts[0].staves[0].lines, 6);
  const event = parsed.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.equal(event.string, 1);
  assert.equal(event.fret, 3);
});

test("a slashed MusicXML grace note keeps its slash flag", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><grace slash="yes"/><pitch><step>B</step><octave>4</octave></pitch><voice>1</voice><type>eighth</type></note><note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const event = parsed.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.equal(event.grace, true);
  assert.equal(event.graceSlash, true);
});

test("a MusicXML grace note is kept before the main note and does not advance time", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><grace/><pitch><step>B</step><octave>4</octave></pitch><voice>1</voice><type>eighth</type></note><note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const events = parsed.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events.length, 2);
  assert.equal(events[0].grace, true);
  assert.deepEqual(events[0].duration, { numerator: 0, denominator: 1 });
  assert.deepEqual(events[1].position, { numerator: 0, denominator: 1 });
});

test("a MusicXML cue note keeps its cue flag", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><cue/><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const event = parsed.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.equal(event.cue, true);
});

test("a MusicXML unpitched note without a notehead infers it from the GM key", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Drum Kit</part-name><score-instrument id="P1-I43"><instrument-name>Closed Hi-Hat</instrument-name></score-instrument><midi-instrument id="P1-I43"><midi-channel>10</midi-channel><midi-program>1</midi-program><midi-unpitched>43</midi-unpitched></midi-instrument></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes><note><unpitched><display-step>G</display-step><display-octave>5</display-octave></unpitched><duration>4</duration><instrument id="P1-I43"/><voice>1</voice><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const event = parsed.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.equal(event.notehead, "x");
  assert.equal(event.stem, "up");
});

test("a MusicXML unpitched note without a GM key keeps the inferred GM key as its sounding pitch", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Drum Kit</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes><note><unpitched><display-step>G</display-step><display-octave>5</display-octave></unpitched><duration>4</duration><voice>1</voice><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const event = parsed.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.equal(event.notehead, "x");
  assert.equal(event.stem, "up");
  assert.deepEqual(event.soundingPitch, { step: "F", alter: 1, octave: 2 });
  assert.equal(buildPlaybackTimeline(parsed.score).notes[0].midiNote, 42);
});

test("inferred unpitched GM keys are not shifted by one semitone", () => {
  const note = (step, octave) => `<note><unpitched><display-step>${step}</display-step><display-octave>${octave}</display-octave></unpitched><duration>4</duration><voice>1</voice><type>quarter</type></note>`;
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Drum Kit</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>${note("F", 4)}${note("C", 5)}${note("G", 5)}</measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const events = parsed.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events.map((event) => event.soundingPitch), [
    { step: "C", alter: 0, octave: 2 },
    { step: "D", alter: 0, octave: 2 },
    { step: "F", alter: 1, octave: 2 },
  ]);
  assert.deepEqual(buildPlaybackTimeline(parsed.score).notes.map((note) => note.midiNote), [36, 38, 42]);
});

test("a staccato MIDI eighth is written as an eighth, not a triple-dotted value", () => {
  const score = midiToScore(midiFile({
    notes: [{ track: 0, channel: 0, note: 60, velocity: 100, startTick: 0, endTick: 225 }],
  }));
  const event = score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.equal(event.writtenDuration.base, 8);
  assert.equal(event.writtenDuration.dots ?? 0, 0);
});

test("MIDI spelling follows the key signature instead of always using flats", () => {
  const score = midiToScore(midiFile({
    notes: [{ track: 0, channel: 0, note: 61, velocity: 100, startTick: 0, endTick: 480 }],
    keySignatures: [{ tick: 0, fifths: -3, mode: "major" }],
  }));
  const event = score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.deepEqual(event.pitch, { step: "D", alter: -1, octave: 4 });
});

test("MusicXML transpose changes sounding pitch without moving the written note", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Clarinet</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><transpose><chromatic>-2</chromatic><diatonic>-1</diatonic></transpose></attributes><note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  assert.deepEqual(parsed.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);
  const event = parsed.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.deepEqual(event.pitch, { step: "C", alter: 0, octave: 5 });
  assert.deepEqual(event.soundingPitch, { step: "B", alter: -1, octave: 4 });
  const timeline = buildPlaybackTimeline(parsed.score);
  assert.equal(timeline.notes[0].midiNote, 70);
});

test("MusicXML transpose applies to every chord tone", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Clarinet</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><transpose><chromatic>-2</chromatic><diatonic>-1</diatonic></transpose></attributes><note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note><note><chord/><pitch><step>E</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const chord = parsed.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.equal(chord.kind, "chord");
  assert.deepEqual(chord.tones.map((tone) => tone.soundingPitch), [
    { step: "B", alter: -1, octave: 4 },
    { step: "D", alter: 0, octave: 5 },
  ]);
});

test("accidental glyphs cover triple sharps and flats", () => {
  assert.equal(accidentalGlyph(3), "accidentalTripleSharp");
  assert.equal(accidentalGlyph(2), "accidentalDoubleSharp");
  assert.equal(accidentalGlyph(0), "accidentalNatural");
  assert.equal(accidentalGlyph(-3), "accidentalTripleFlat");
});

test("MusicXML notehead names map to the matching SMuFL notehead", () => {
  assert.equal(noteheadGlyphFor(4, "cross"), "noteheadPlusBlack");
  assert.equal(noteheadGlyphFor(2, "cross"), "noteheadPlusHalf");
  assert.equal(noteheadGlyphFor(1, "cross"), "noteheadPlusWhole");
  assert.equal(noteheadGlyphFor(4, "square"), "noteheadSquareBlack");
  assert.equal(noteheadGlyphFor(2, "square"), "noteheadSquareWhite");
  assert.equal(noteheadGlyphFor(1, "square"), "noteheadSquareWhite");
  assert.equal(noteheadGlyphFor(4, "normal"), "noteheadBlack");
  assert.equal(noteheadGlyphFor(4, "triangle"), "noteheadTriangleUpBlack");
  assert.equal(noteheadGlyphFor(2, "triangle"), "noteheadTriangleUpHalf");
  assert.equal(noteheadGlyphFor(1, "triangle"), "noteheadTriangleUpWhole");
  assert.equal(noteheadGlyphFor(4, "inverted triangle"), "noteheadTriangleDownBlack");
  assert.equal(noteheadGlyphFor(2, "inverted triangle"), "noteheadTriangleDownHalf");
  assert.equal(noteheadGlyphFor(1, "inverted triangle"), "noteheadTriangleDownWhole");
  assert.equal(noteheadGlyphFor(4, "circle-x"), "noteheadCircleX");
  assert.equal(noteheadGlyphFor(2, "circle-x"), "noteheadCircleXHalf");
  assert.equal(noteheadGlyphFor(1, "circle-x"), "noteheadCircleXWhole");
  assert.equal(noteheadGlyphFor(4, "harmonic"), "noteheadDiamondBlack");
  assert.equal(noteheadGlyphFor(2, "harmonic"), "noteheadDiamondHalf");
  assert.equal(noteheadGlyphFor(1, "harmonic"), "noteheadDiamondWhole");
  assert.equal(noteheadGlyphFor(4, "arrow up"), "noteheadLargeArrowUpBlack");
  assert.equal(noteheadGlyphFor(2, "arrow down"), "noteheadLargeArrowDownHalf");
  assert.equal(noteheadGlyphFor(4, "circled"), "noteheadCircledBlack");
  assert.equal(noteheadGlyphFor(2, "circled large"), "noteheadCircledHalfLarge");
  assert.equal(noteheadGlyphFor(4, "slash"), "noteheadSlashHorizontalEnds");
  assert.equal(noteheadGlyphFor(2, "slash"), "noteheadSlashWhiteHalf");
  assert.equal(noteheadGlyphFor(1, "slash"), "noteheadSlashWhiteWhole");
  assert.equal(noteheadGlyphFor(4, "do"), "noteShapeTriangleUpBlack");
  assert.equal(noteheadGlyphFor(2, "re"), "noteShapeMoonWhite");
  assert.equal(noteheadGlyphFor(1, "mi"), "noteShapeDiamondDoubleWhole");
  assert.equal(noteheadGlyphFor(4, "fa"), "noteShapeTriangleRightBlack");
  assert.equal(noteheadGlyphFor(4, "fa up"), "noteShapeTriangleLeftBlack");
  assert.equal(noteheadGlyphFor(4, "so"), "noteShapeRoundBlack");
  assert.equal(noteheadGlyphFor(4, "la"), "noteShapeSquareBlack");
  assert.equal(noteheadGlyphFor(4, "ti"), "noteShapeTriangleRoundBlack");
});

function midiWithSysex(payload, noteNumber) {
  const bytes = [];
  const u16 = (value) => bytes.push((value >> 8) & 255, value & 255);
  const u32 = (value) => bytes.push((value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255);
  const track = [
    0x00, 0xf0, payload.length, ...payload,
    0x00, 0x99, noteNumber, 0x64,
    0x83, 0x60, 0x89, noteNumber, 0x40,
    0x00, 0xff, 0x2f, 0x00,
  ];
  bytes.push(0x4d, 0x54, 0x68, 0x64); u32(6); u16(0); u16(1); u16(480);
  bytes.push(0x4d, 0x54, 0x72, 0x6b); u32(track.length); bytes.push(...track);
  return new Uint8Array(bytes);
}

test("an XG reset selects the extended percussion display", () => {
  const parsed = readMidiFile(midiWithSysex([0x43, 0x10, 0x4c, 0x00, 0x00, 0x7e, 0x00, 0xf7], 13));
  assert.equal(parsed.midi.drumMode, "xg");
  const score = midiToScore(parsed.midi);
  const event = score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.equal(event.pitch.step, "F");
  assert.equal(event.pitch.octave, 4);
});

test("a GS reset selects the extended percussion display", () => {
  const parsed = readMidiFile(midiWithSysex([0x41, 0x10, 0x42, 0x12, 0x40, 0x00, 0x7f, 0x00, 0x41, 0xf7], 14));
  assert.equal(parsed.midi.drumMode, "gs");
  const score = midiToScore(parsed.midi);
  const event = score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.equal(event.pitch.step, "F");
  assert.equal(event.pitch.octave, 4);
});

test("MIDI note velocity survives into the note and playback timeline", () => {
  const score = midiToScore(midiFile({
    notes: [{ track: 0, channel: 0, note: 60, velocity: 40, startTick: 0, endTick: 480 }],
  }));
  const event = score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.equal(event.velocity, 40 / 127);
  const note = buildPlaybackTimeline(score).notes[0];
  assert.equal(note.velocity, 40 / 127);
  assert.equal(note.velocityExplicit, true);
});

test("MIDI CC64 becomes pedal directions on the generated measures", () => {
  const score = midiToScore(midiFile({
    notes: [{ track: 0, channel: 0, note: 60, velocity: 90, startTick: 0, endTick: 3840 }],
    controllerChanges: [
      { track: 0, channel: 0, tick: 0, controller: 64, value: 127 },
      { track: 0, channel: 0, tick: 1920, controller: 64, value: 0 },
    ],
  }));
  const measures = score.parts[0].staves[0].measures;
  assert.equal(measures.length, 2);
  assert.deepEqual(measures[0].directions?.[0]?.pedal, { type: "start" });
  assert.deepEqual(measures[1].directions?.[0]?.pedal, { type: "stop" });
});

test("MusicXML part volume and pan reach the score instrument", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Acoustic Guitar</part-name><midi-instrument id="P1-I1"><midi-program>25</midi-program><midi-channel>1</midi-channel><volume>80</volume><pan>-90</pan></midi-instrument></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note></measure></part></score-partwise>`;
  const instrument = readMusicXml(source).score.instruments[0];
  assert.equal(instrument.midiProgram, 24);
  assert.equal(instrument.midiVolume, 0.8);
  assert.equal(instrument.midiPan, -0.5);
});

test("MIDI pitch bend and modulation are read and carried into playback", () => {
  const bytes = [];
  const u16 = (value) => bytes.push((value >> 8) & 255, value & 255);
  const u32 = (value) => bytes.push((value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255);
  const track = [0x00, 0x90, 0x30, 0x64, 0x83, 0x60, 0x80, 0x30, 0x40, 0x00, 0xe0, 0x7f, 0x7f, 0x00, 0xb0, 0x01, 0x40, 0x00, 0xff, 0x2f, 0x00];
  bytes.push(0x4d, 0x54, 0x68, 0x64); u32(6); u16(0); u16(1); u16(480);
  bytes.push(0x4d, 0x54, 0x72, 0x6b); u32(track.length); bytes.push(...track);
  const parsed = readMidiFile(new Uint8Array(bytes));
  assert.deepEqual(parsed.midi.pitchBends, [{ track: 0, channel: 0, tick: 480, value: 16383 }]);
  const score = midiToScore(parsed.midi);
  assert.deepEqual(score.performance, [
    { id: "midi-bend-0-0-480", partId: "midi-p0", tick: 960, kind: "pitch-bend", value: 16383 / 8192 - 1 },
    { id: "midi-mod-0-0-480", partId: "midi-p0", tick: 960, kind: "modulation", value: 64 / 127 },
  ]);
  assert.deepEqual(buildPlaybackTimeline(score).performanceEvents, score.performance);
  assert.deepEqual(buildPlaybackTimeline(score, { ticksPerQuarter: 480 }).performanceEvents.map(({ tick }) => tick), [480, 480]);
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { strToU8, zipSync } from "fflate";
import { buildPlaybackTimeline, createGlyphLibrary, layoutScore, midiToScore, readMusicFile, readMusicXml, readScore, renderSvg, validateScore } from "../dist/index.js";

const simple = readFileSync(fileURLToPath(new URL("./fixtures/simple.musicxml", import.meta.url)), "utf8");
const grand = readFileSync(fileURLToPath(new URL("./fixtures/grand.musicxml", import.meta.url)), "utf8");
const drum = readFileSync(fileURLToPath(new URL("./fixtures/drum-44-30.musicxml", import.meta.url)), "utf8");
const midi = readFileSync(fileURLToPath(new URL("./fixtures/simple.mid", import.meta.url)));
const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));

test("MusicXML partwise reads title, composer, attributes, notes, chord, rest, and voices", () => {
  const result = readMusicXml(simple);
  assert.equal(result.format, "musicxml");
  assert.equal(result.score.title, "Test & Tune");
  assert.equal(result.score.composer, "A. Composer");
  assert.equal(result.score.parts.length, 1);
  const part = result.score.parts[0];
  assert.equal(part.name, "Piano");
  assert.equal(part.staves.length, 1);
  assert.equal(part.staves[0].measures.length, 2);
  const first = part.staves[0].measures[0];
  assert.equal(first.attributes.clef.sign, "G");
  assert.equal(first.attributes.key.fifths, 1);
  assert.equal(first.attributes.time.beats, 4);
  assert.equal(first.attributes.tempo.beatsPerMinute, 120);
  assert.equal(first.voices[0].events.length, 3);
  const chord = first.voices[0].events[0];
  assert.equal(chord.kind, "chord");
  assert.deepEqual(chord.tones.map((tone) => tone.pitch.step), ["C", "E"]);
  assert.equal(chord.tones[0].tie.start, true);
  assert.equal(chord.lyrics[0].text, "la");
  assert.equal(chord.articulations[0], "staccato");
  assert.equal(chord.slur.start, true);
  assert.equal(chord.position.numerator, 0);
  assert.equal(chord.duration.numerator, 1);
  assert.equal(chord.duration.denominator, 4);
  const second = first.voices[0].events[1];
  assert.equal(second.kind, "note");
  assert.equal(second.tie.stop, true);
  assert.equal(second.slur.stop, true);
  assert.equal(first.voices[0].events[2].kind, "rest");
  const secondMeasure = part.staves[0].measures[1];
  assert.equal(secondMeasure.voices.length, 2);
  assert.equal(secondMeasure.voices[0].events[0].position.numerator, 0);
  assert.equal(secondMeasure.voices[1].events[0].position.numerator, 0);
  assert.deepEqual(result.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);
});

test("MusicXML rest display-step places a rest on the requested staff position", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes>
    <note><rest><display-step>C</display-step><display-octave>4</display-octave></rest><duration>4</duration><voice>1</voice><type>quarter</type></note>
    <note><rest><display-step>G</display-step><display-octave>4</display-octave></rest><duration>4</duration><voice>1</voice><type>quarter</type></note>
  </measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const events = parsed.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events[0].displayPitch, { step: "C", alter: 0, octave: 4 });
  assert.deepEqual(events[1].displayPitch, { step: "G", alter: 0, octave: 4 });
  const layout = layoutScore(parsed.score);
  const rests = layout.events.filter((event) => event.kind === "rest");
  assert.equal(rests.length, 2);
  assert.ok(rests[0].y > rests[1].y, "C4 must sit lower than G4");
  assert.notEqual(rests[0].y, layout.staves[0].y + 2 * (layout.staves[0].height / 4));
  const invalid = readMusicXml(source.replace("<display-step>C</display-step>", "<display-step>H</display-step>"));
  assert.ok(invalid.diagnostics.some((diagnostic) => diagnostic.code === "INVALID_REST_DISPLAY_PITCH"));
});

test("MusicXML grand staff assigns notes to both staves", () => {
  const result = readMusicXml(grand);
  assert.equal(result.score.parts[0].staves.length, 2);
  assert.equal(result.score.parts[0].staves[0].measures.length, 1);
  assert.equal(result.score.parts[0].staves[1].measures.length, 1);
  assert.equal(result.score.parts[0].staves[0].measures[0].attributes.clef.sign, "G");
  assert.equal(result.score.parts[0].staves[1].measures[0].attributes.clef.sign, "F");
  assert.equal(result.score.parts[0].staves[0].measures[0].voices[0].events[0].pitch.step, "C");
  assert.equal(result.score.parts[0].staves[1].measures[0].voices[0].events[0].pitch.step, "C");
  assert.equal(result.score.parts[0].staves[0].measures[0].voices.length, 1);
  assert.equal(result.score.parts[0].staves[1].measures[0].voices.length, 1);
  assert.notEqual(result.score.parts[0].staves[0].measures[0].voices[0].events[0].id, result.score.parts[0].staves[1].measures[0].voices[0].events[0].id);
});

test("MusicXML unpitched drums keep display pitch and explicit x noteheads", () => {
  const result = readMusicXml(drum);
  assert.equal(result.format, "musicxml");
  assert.deepEqual(result.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);
  assert.equal(result.diagnostics.some((diagnostic) => diagnostic.code === "INVALID_PITCH"), false);
  const notes = result.score.parts[0].staves[0].measures.flatMap((measure) => measure.voices.flatMap((voice) => voice.events));
  assert.ok(notes.length > 0);
  assert.equal(notes[0].notehead, "x");
  assert.equal(notes[0].pitch.step, "G");
  assert.equal(notes[0].pitch.octave, 5);
  const layout = layoutScore(result.score);
  assert.ok(layout.events.some((event) => event.noteheads.some((notehead) => notehead.glyphName === "noteheadXBlack")));
  assert.ok(layout.events.some((event) => event.noteheads.some((notehead) => notehead.glyphName === "noteheadBlack")));
  const mixedChord = layout.events.find((event) => event.noteheads.length === 2 && event.measureIndex === 1);
  assert.deepEqual(mixedChord?.noteheads.map((notehead) => notehead.glyphName), ["noteheadBlack", "noteheadXBlack"], "a snare and hi-hat chord keeps both noteheads");
  const firstMeasure = layout.events.filter((event) => event.measureIndex === 0);
  const hats = firstMeasure.filter((event) => event.voiceNumber === 1);
  const kicks = firstMeasure.filter((event) => event.voiceNumber === 2);
  const staff = layout.staves[0];
  assert.ok(hats.length > 0 && kicks.length > 0);
  assert.ok(hats.every((event) => event.y < staff.y));
  assert.ok(kicks.every((event) => event.y > staff.y && event.y < staff.y + staff.height));
  assert.equal(hats[0].x, kicks[0].x);
});

test("MusicXML keeps an additive time signature numerator", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>3+2+2</beats><beat-type>8</beat-type></time></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>eighth</type></note></measure></part></score-partwise>`;
  const time = readMusicXml(source).score.parts[0].staves[0].measures[0].attributes.time;
  assert.equal(time.beats, 7);
  assert.equal(time.beatUnit, 8);
  assert.deepEqual(time.beatsDisplay, [3, 2, 2]);
});

test("MIDI is read as a timeline and converted to a bounded notation preview", () => {
  const parsed = readMusicFile(new Uint8Array(midi), { filename: "simple.mid" });
  assert.equal(parsed.format, "midi");
  assert.equal(parsed.midi.notes.length, 2);
  assert.deepEqual(parsed.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);
  const score = midiToScore(parsed.midi, { title: "simple.mid" });
  assert.deepEqual(validateScore(score).filter((diagnostic) => diagnostic.severity === "error"), []);
  assert.equal(score.parts[0].staves[0].measures.length, 1);
  assert.equal(layoutScore(score).events.filter((event) => event.kind === "note").length, 2);
});

test("MIDI percussion uses the drum staff, GM positions, and x noteheads", () => {
  const score = midiToScore({
    format: 0, ticksPerQuarter: 480,
    tracks: [{ index: 0, name: "Drums", eventCount: 4 }],
    notes: [
      { track: 0, channel: 9, note: 42, velocity: 100, startTick: 0, endTick: 240 },
      { track: 0, channel: 9, note: 36, velocity: 100, startTick: 0, endTick: 240 },
      { track: 0, channel: 9, note: 38, velocity: 100, startTick: 480, endTick: 720 },
    ],
    tempos: [{ tick: 0, microsecondsPerQuarter: 500000 }],
    timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
    keySignatures: [],
  });
  assert.deepEqual(validateScore(score).filter((diagnostic) => diagnostic.severity === "error"), []);
  const measure = score.parts[0].staves[0].measures[0];
  assert.equal(measure.attributes.clef.sign, "percussion");
  const layout = layoutScore(score);
  const hat = layout.events.find((event) => event.noteheads[0]?.glyphName === "noteheadXBlack");
  const kick = layout.events.find((event) => event.noteheads[0]?.glyphName === "noteheadBlack");
  assert.equal(hat.noteheads[0].glyphName, "noteheadXBlack");
  assert.equal(kick.noteheads[0].glyphName, "noteheadBlack");
  assert.ok(hat.y < kick.y);
  assert.equal(hat.x, kick.x);
});

test("MIDI drum values follow each drum's own onset grid", () => {
  const note = (drum, startTick) => ({ track: 0, channel: 9, note: drum, velocity: 100, startTick, endTick: startTick + 10 });
  const hats = Array.from({ length: 16 }, (_, index) => note(42, index * 120));
  const kicks = [0, 480, 960, 1440].map((tick) => note(36, tick));
  const snares = [480, 1440].map((tick) => note(38, tick));
  const score = midiToScore({
    format: 0, ticksPerQuarter: 480,
    tracks: [{ index: 0, name: "Drums", eventCount: hats.length + kicks.length + snares.length }],
    notes: [...hats, ...kicks, ...snares],
    tempos: [{ tick: 0, microsecondsPerQuarter: 500000 }],
    timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
    keySignatures: [],
  });
  const voices = score.parts[0].staves[0].measures[0].voices;
  const valuesFor = (step, octave) => voices
    .find((voice) => voice.events[0]?.soundingPitch?.step === step && voice.events[0]?.soundingPitch?.octave === octave)
    ?.events.map((event) => event.writtenDuration.base);
  assert.deepEqual(valuesFor("F", 2), [16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16], "16th hi-hats stay 16ths");
  assert.deepEqual(valuesFor("C", 2), [4, 4, 4, 4], "quarter kicks stay quarters");
  assert.deepEqual(valuesFor("D", 2), [4, 4], "quarter snares stay quarters");
});

test("pedal hi-hat is drawn below the staff, not on the hi-hat line", () => {
  const score = midiToScore({
    format: 0, ticksPerQuarter: 480,
    tracks: [{ index: 0, name: "Drums", eventCount: 1 }],
    notes: [{ track: 0, channel: 9, note: 44, velocity: 100, startTick: 0, endTick: 240 }],
    tempos: [{ tick: 0, microsecondsPerQuarter: 500000 }],
    timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
    keySignatures: [],
  });
  const layout = layoutScore(score);
  const pedal = layout.events.find((event) => event.noteheads[0]?.glyphName === "noteheadXBlack");
  const staff = layout.staves[0];
  assert.ok(pedal !== undefined);
  assert.ok(pedal.y > staff.y + staff.height, "D4 is the space below the five-line staff");
});

test("short MIDI drum note-offs follow the onset grid", () => {
  const score = midiToScore({
    format: 0, ticksPerQuarter: 480,
    tracks: [{ index: 0, name: "Drums", eventCount: 4 }],
    notes: [
      ...[0, 120, 240, 360].map((startTick) => ({
        track: 0, channel: 9, note: 42, velocity: 100, startTick, endTick: startTick + 10,
      })),
      ...[0, 480, 960, 1440].map((startTick) => ({
        track: 0, channel: 9, note: 36, velocity: 100, startTick, endTick: startTick + 10,
      })),
    ],
    tempos: [{ tick: 0, microsecondsPerQuarter: 500000 }],
    timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
    keySignatures: [],
  });
  const voices = score.parts[0].staves[0].measures[0].voices;
  assert.deepEqual(voices.map((voice) => voice.events.map((event) => event.writtenDuration.base)), [[4, 4, 4, 4], [16, 16, 16, 16]], "short note-offs follow each drum's onset grid");
});

test("open hi-hat draws a hollow x head with a small o above while closed stays filled", () => {
  const score = midiToScore({
    format: 0, ticksPerQuarter: 480,
    tracks: [{ index: 0, name: "Drums", eventCount: 2 }],
    notes: [
      { track: 0, channel: 9, note: 42, velocity: 100, startTick: 0, endTick: 120 },
      { track: 0, channel: 9, note: 46, velocity: 100, startTick: 120, endTick: 240 },
    ],
    tempos: [], timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }], keySignatures: [],
  });
  const layout = layoutScore(score);
  assert.deepEqual(layout.events.map((event) => event.noteheads[0]?.glyphName), ["noteheadXBlack", "noteheadXHalf"]);
  const open = layout.events[1];
  assert.ok(open !== undefined);
  const mark = layout.marks.find((candidate) => candidate.kind === "articulation" && candidate.value === "open-hi-hat");
  assert.ok(mark !== undefined, "open hi-hat produced no o mark");
  assert.equal(mark.glyphName, "brassMuteOpen");
  assert.equal(mark.placement, "above");
  assert.ok(mark.y < open.noteheads[0].y, "o mark should sit above the x head");
});

test("32nd-note drum hits collapse onto the 16th grid", () => {
  const score = midiToScore({
    format: 0, ticksPerQuarter: 480,
    tracks: [{ index: 0, name: "Drums", eventCount: 8 }],
    notes: Array.from({ length: 8 }, (_, index) => ({
      track: 0, channel: 9, note: 42, velocity: 100, startTick: index * 60, endTick: index * 60 + 30,
    })),
    tempos: [], timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }], keySignatures: [],
  });
  const layout = layoutScore(score);
  assert.equal(layout.events.length, 4);
  assert.equal(layout.beams[0]?.beamCount, 2);
});
test("near-duplicate MIDI drum hits collapse to one notehead", () => {
  const score = midiToScore({
    format: 0, ticksPerQuarter: 480,
    tracks: [{ index: 0, name: "Drums", eventCount: 2 }],
    notes: [
      { track: 0, channel: 9, note: 38, velocity: 100, startTick: 0, endTick: 120 },
      { track: 0, channel: 9, note: 38, velocity: 90, startTick: 2, endTick: 122 },
    ],
    tempos: [], timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }], keySignatures: [],
  });
  assert.equal(layoutScore(score).events.length, 1);
});

test("open and closed hi-hat on one onset stay separate", () => {
  const score = midiToScore({
    format: 0, ticksPerQuarter: 480,
    tracks: [{ index: 0, name: "Drums", eventCount: 4 }],
    notes: [
      { track: 0, channel: 9, note: 42, velocity: 100, startTick: 0, endTick: 240 },
      { track: 0, channel: 9, note: 46, velocity: 90, startTick: 0, endTick: 240 },
      { track: 0, channel: 9, note: 36, velocity: 100, startTick: 0, endTick: 240 },
    ],
    tempos: [], timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }], keySignatures: [],
  });
  const layout = layoutScore(score);
  assert.equal(layout.events.length, 3);
  assert.equal(layout.events.filter((event) => event.noteheads[0]?.glyphName === "noteheadXBlack").length, 1);
  assert.equal(layout.events.filter((event) => event.noteheads[0]?.glyphName === "noteheadXHalf").length, 1);
  assert.equal(layout.marks.filter((candidate) => candidate.kind === "articulation" && candidate.value === "open-hi-hat").length, 1);
});

test("a MIDI track named Drums uses the percussion clef even off channel 10", () => {
  const score = midiToScore({
    format: 0, ticksPerQuarter: 480,
    tracks: [{ index: 0, name: "Drum Kit", eventCount: 2 }],
    notes: [{ track: 0, channel: 0, note: 42, velocity: 100, startTick: 0, endTick: 240 }],
    tempos: [], timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }], keySignatures: [],
  });
  assert.equal(score.parts[0].staves[0].measures[0].attributes.clef.sign, "percussion");
});

test("a drum part without a clef gets the percussion clef, never treble", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Drum Kit</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes><note><unpitched><display-step>G</display-step><display-octave>5</display-octave></unpitched><duration>4</duration><voice>1</voice><type>quarter</type><notehead>x</notehead></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  assert.deepEqual(parsed.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);
  assert.equal(parsed.score.parts[0].staves[0].measures[0].attributes.clef.sign, "percussion");
  const layout = layoutScore(parsed.score);
  assert.equal(layout.symbols.find((symbol) => symbol.kind === "clef").glyphName, "unpitchedPercussionClef1");
});

test("a long eighth-note run without explicit beams groups in fours", () => {
  const notes = Array.from({ length: 8 }, (_, index) => ({
    track: 0, channel: 0, note: 60 + index, velocity: 100, startTick: index * 240, endTick: index * 240 + 240,
  }));
  const score = midiToScore({
    format: 0, ticksPerQuarter: 480, tracks: [{ index: 0, name: "Piano", eventCount: 16 }],
    notes, tempos: [], timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }], keySignatures: [],
  });
  const layout = layoutScore(score);
  assert.equal(layout.beams.length, 2);
  assert.deepEqual(layout.events.map((event) => event.flags.length), [0, 0, 0, 0, 0, 0, 0, 0]);
  const sixteenths = midiToScore({
    format: 0, ticksPerQuarter: 480, tracks: [{ index: 0, name: "Piano", eventCount: 8 }],
    notes: Array.from({ length: 4 }, (_, index) => ({
      track: 0, channel: 0, note: 60 + index, velocity: 100, startTick: index * 120, endTick: index * 120 + 120,
    })),
    tempos: [], timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }], keySignatures: [],
  });
  const sixteenthBeam = layoutScore(sixteenths).beams[0];
  assert.equal(sixteenthBeam.beamCount, 2);
  assert.deepEqual(sixteenthBeam.segments?.map((segment) => segment.level), [0, 1]);
  assert.equal(sixteenthBeam.segments?.[1].x1, sixteenthBeam.segments?.[0].x1);
  assert.equal(sixteenthBeam.segments?.[1].x2, sixteenthBeam.segments?.[0].x2);
});

test("a 2/4 run of four eighths groups in one beam", () => {
  const notes = Array.from({ length: 4 }, (_, index) => ({
    track: 0, channel: 0, note: 60 + index, velocity: 100, startTick: index * 240, endTick: index * 240 + 240,
  }));
  const score = midiToScore({
    format: 0, ticksPerQuarter: 480, tracks: [{ index: 0, name: "Piano", eventCount: 8 }],
    notes, tempos: [], timeSignatures: [{ tick: 0, numerator: 2, denominator: 4 }], keySignatures: [],
  });
  const layout = layoutScore(score);
  assert.equal(layout.beams.length, 1);
  assert.deepEqual(layout.events.map((event) => event.flags.length), [0, 0, 0, 0]);
});

test("timewise MusicXML is converted to the same partwise score model", () => {
  const source = readFileSync(fileURLToPath(new URL("./fixtures/simple-timewise.musicxml", import.meta.url)), "utf8");
  const parsed = readMusicFile(new TextEncoder().encode(source), { filename: "simple-timewise.musicxml" });
  assert.deepEqual(parsed.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);
  assert.equal(parsed.score.parts.length, 1);
  assert.equal(parsed.score.parts[0].staves[0].measures.length, 2);
  assert.equal(parsed.score.parts[0].staves[0].measures[0].voices[0].events.length, 3);
  assert.equal(layoutScore(parsed.score).events.length, 5);
});

test("MXL is read through its container rootfile", () => {
  const zip = zipSync({
    "META-INF/container.xml": strToU8('<?xml version="1.0"?><container><rootfiles><rootfile full-path="score.musicxml"/></rootfiles></container>'),
    "score.musicxml": strToU8(simple),
  });
  const result = readMusicFile(zip, { filename: "score.mxl" });
  assert.equal(result.format, "mxl");
  assert.deepEqual(result.score, readMusicXml(simple).score);
});

test("malformed and unsupported input is bounded and never throws", () => {
  const malformed = readMusicXml("<score-partwise><part>");
  assert.ok(malformed.diagnostics.some((diagnostic) => diagnostic.code === "XML_UNCLOSED_ELEMENT" || diagnostic.code === "XML_MISMATCHED_CLOSE"));
  const unsupported = readMusicFile(new TextEncoder().encode("not music"), { filename: "song.mid" });
  assert.equal(unsupported.format, "unknown");
  assert.equal(unsupported.diagnostics[0].code, "UNSUPPORTED_FORMAT");
  const tooLarge = readMusicFile(new Uint8Array(4), { maxBytes: 1 });
  assert.equal(tooLarge.diagnostics[0].code, "FILE_TOO_LARGE");
});

test("readScore dispatches text and bytes through the same reader", () => {
  const xml = readFileSync(new URL("./fixtures/simple.musicxml", import.meta.url), "utf8");
  assert.equal(readScore(xml, { filename: "simple.musicxml" }).format, "musicxml");
  assert.equal(readScore(new TextEncoder().encode(xml), { filename: "simple.musicxml" }).format, "musicxml");
});

test("later chord tones preserve reader semantics through layout", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes>
    <note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note>
    <note><chord/><pitch><step>E</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><dynamics><mf/></dynamics><slur type="start" number="1"/><ornaments><wavy-line type="start" number="1"/></ornaments></notations><lyric number="1"><syllabic>single</syllabic><text>la</text></lyric></note>
  </measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const event = parsed.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.equal(event.kind, "chord");
  assert.deepEqual(event.lyrics, [{ verse: "1", text: "la", syllabic: "single" }]);
  assert.deepEqual(event.dynamics, [{ value: "mf" }]);
  assert.deepEqual(event.slur, { start: true, number: 1 });
  assert.deepEqual(event.wavyLines, [{ type: "start", number: 1 }]);
  const layout = layoutScore(parsed.score);
  assert.equal(layout.events[0]?.lyrics[0]?.text, "la");
  assert.equal(layout.marks.find((mark) => mark.kind === "dynamic")?.glyphName, "dynamicMF");
});

test("MusicXML note dynamic placement survives chord aggregation and layout", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes>
    <note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><dynamics placement="above"><mf/></dynamics></notations></note>
    <note><chord/><pitch><step>E</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><dynamics placement="below"><p/></dynamics></notations></note>
  </measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const event = parsed.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.equal(event.kind, "chord");
  assert.deepEqual(event.dynamics, [{ value: "mf", placement: "above" }, { value: "p", placement: "below" }]);
  const layout = layoutScore(parsed.score);
  const staffTop = layout.staves[0].y;
  const marks = layout.marks.filter((mark) => mark.kind === "dynamic");
  assert.deepEqual(marks.map(({ value, placement }) => ({ value, placement })), [{ value: "mf", placement: "above" }, { value: "p", placement: "below" }]);
  assert.ok(marks[0].y < staffTop, "an above dynamic must sit above the staff");
  assert.ok(marks[1].y > staffTop, "a below dynamic must sit below the staff");
});

test("MusicXML slur placement below draws the arc under the noteheads", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes>
    <note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><slur type="start" number="1" placement="below"/></notations></note>
    <note><pitch><step>D</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><slur type="stop" number="1"/></notations></note>
  </measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const events = parsed.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events[0].slur, { start: true, number: 1, placement: "below" });
  const layout = layoutScore(parsed.score);
  const slur = layout.spans.find((span) => span.kind === "slur");
  assert.ok(slur);
  assert.ok(slur.y1 > layout.events[0].y, "a below slur must sit under the first notehead");
  assert.ok(slur.y2 > layout.events[1].y, "a below slur must sit under the last notehead");
  assert.ok(slur.height < 0, "a below slur must bulge downward");
});

test("a slashed turn ornament is parsed as its own ornament name", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><ornaments><turn slash="yes"/></ornaments></notations></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  assert.deepEqual(parsed.score.parts[0].staves[0].measures[0].voices[0].events[0].ornaments, ["turn-slash"]);
});

test("delayed and vertical turns keep their MusicXML ornament names", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><ornaments><delayed-inverted-turn/><vertical-turn/></ornaments></notations></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  assert.deepEqual(parsed.score.parts[0].staves[0].measures[0].voices[0].events[0].ornaments, ["delayed-inverted-turn", "vertical-turn"]);
});

test("MusicXML ornament children stay distinct from ordinary ornaments", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><ornaments><inverted-vertical-turn placement="below"/><accidental-mark>sharp</accidental-mark><tremolo type="single">3</tremolo><wavy-line type="start" number="2"/></ornaments></notations></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const event = parsed.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.deepEqual(event.ornaments, ["inverted-vertical-turn"]);
  assert.deepEqual(event.ornamentPlacements, { "inverted-vertical-turn": "below" });
  assert.deepEqual(event.wavyLines, [{ type: "start", number: 2 }]);
  assert.deepEqual(event.tremolo, { marks: 3, type: "single" });
  const ornament = layoutScore(parsed.score).marks.find((mark) => mark.kind === "ornament");
  assert.equal(ornament?.value, "inverted-vertical-turn");
  assert.equal(ornament?.glyphName, "ornamentTurnUpS");
  assert.equal(ornament?.placement, "below");
});

test("MusicXML ornament placement survives chord aggregation and layout", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes>
    <note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><type>quarter</type><notations><ornaments><mordent placement="below"/></ornaments></notations></note>
    <note><chord/><pitch><step>E</step><octave>5</octave></pitch><duration>4</duration><type>quarter</type><notations><ornaments><trill-mark placement="below"/></ornaments></notations></note>
    <note><pitch><step>G</step><octave>5</octave></pitch><duration>4</duration><type>quarter</type><notations><ornaments><turn slash="yes" placement="below"/></ornaments></notations></note>
    <note><pitch><step>A</step><octave>5</octave></pitch><duration>4</duration><type>quarter</type><notations><ornaments><inverted-turn/></ornaments></notations></note>
  </measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const events = parsed.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events[0].kind, "chord");
  assert.deepEqual(events[0].ornaments, ["mordent", "trill"]);
  assert.deepEqual(events[0].ornamentPlacements, { mordent: "below", trill: "below" });
  assert.deepEqual(events[1].ornamentPlacements, { "turn-slash": "below" });
  assert.equal(events[2].ornamentPlacements, undefined);
  const layout = layoutScore(parsed.score);
  for (const name of ["mordent", "trill", "turn-slash"]) assert.equal(layout.marks.find((mark) => mark.kind === "ornament" && mark.value === name)?.placement, "below", `${name} must respect its explicit placement`);
  const defaultOrnament = layout.marks.find((mark) => mark.kind === "ornament" && mark.value === "inverted-turn");
  assert.equal(defaultOrnament?.placement, undefined);
  assert.ok((defaultOrnament?.y ?? 0) < (layout.staves[0]?.y ?? 0), "unset placement keeps the existing above-staff default");
});

test("MusicXML note-size is parsed as a scale", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><cue/><note-size type="cue">80</note-size></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  assert.equal(parsed.score.parts[0].staves[0].measures[0].voices[0].events[0].noteSize, 0.8);
});

test("MusicXML midi-instrument program, bank and channel reach the score instrument", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Strings</part-name><midi-instrument id="P1-I1"><midi-program>41</midi-program><midi-bank>2</midi-bank><midi-channel>3</midi-channel></midi-instrument></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  assert.deepEqual(
    { program: parsed.score.instruments[0].midiProgram, bank: parsed.score.instruments[0].midiBank, channel: parsed.score.instruments[0].midiChannel },
    { program: 40, bank: 1, channel: 2 },
  );
});

test("MusicXML wedge directions become hairpin directions", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><direction><direction-type><wedge type="crescendo"/></direction-type></direction><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  assert.equal(parsed.score.parts[0].staves[0].measures[0].directions[0].kind, "hairpin");
  assert.equal(parsed.score.parts[0].staves[0].measures[0].directions[0].value, "crescendo");
  const layout = layoutScore(parsed.score);
  assert.equal(layout.hairpins.length, 1);
  assert.equal(layout.hairpins[0].kind, "crescendo");
  assert.ok(layout.hairpins[0].endSpread > layout.hairpins[0].startSpread);
});

test("MusicXML harmony becomes a readable chord symbol and reaches layout", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><harmony><root><root-step>C</root-step></root><kind>minor</kind><bass><bass-step>G</bass-step></bass></harmony><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const chord = parsed.score.parts[0].staves[0].measures[0].chordSymbols[0];
  assert.equal(chord.value, "Cm/G");
  const layout = layoutScore(parsed.score);
  assert.equal(layout.chordSymbols[0].value, "Cm/G");
  assert.equal(layout.chordSymbols[0].sourceId, chord.id);
  assert.ok(layout.chordSymbols[0].y < layout.measures[0].y);
});

test("MusicXML harmony kind text and degrees are kept in the chord symbol", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><harmony><root><root-step>D</root-step></root><kind text="m7">minor-seventh</kind><degree><degree-value>9</degree-value><degree-alter>0</degree-alter><degree-type>add</degree-type></degree></harmony><note><pitch><step>D</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  assert.equal(parsed.score.parts[0].staves[0].measures[0].chordSymbols[0].value, "Dm7(add9)");
});

test("MusicXML ending barlines become ending spans for playback and layout", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><barline location="right"><ending number="1" type="start"/></barline><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure><measure number="2"><barline location="right"><ending number="1" type="stop"/></barline><note><pitch><step>D</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const measures = parsed.score.parts[0].staves[0].measures;
  assert.deepEqual(measures[0].barlines?.[0].endings, [{ number: "1", type: "start" }]);
  assert.deepEqual(measures[1].barlines?.[0].endings, [{ number: "1", type: "stop" }]);
  const layout = layoutScore(parsed.score);
  assert.equal(layout.endings.length, 1);
  assert.equal(layout.endings[0].number, "1");
});

test("MusicXML repeat barlines become repeat metadata and drive playback", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><barline location="left"><repeat direction="forward"/></barline><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure><measure number="2"><barline location="right"><repeat direction="backward" times="2"/></barline><note><pitch><step>D</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const measures = parsed.score.parts[0].staves[0].measures;
  assert.deepEqual(measures[0].barlines?.[0].repeat, { direction: "forward" });
  assert.deepEqual(measures[1].barlines?.[0].repeat, { direction: "backward", times: 2 });
  const timeline = buildPlaybackTimeline(parsed.score);
  assert.ok(timeline.notes.length > 0);
  assert.equal(Math.max(...timeline.notes.map((note) => note.occurrence)), 3);
});

test("MusicXML sound-only navigation becomes navigation controls", () => {
  const direction = (inner) => `<direction>${inner}</direction>`;
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">${[
    `<measure number="1">${direction('<sound dacapo="yes"/>')}<note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure>`,
    `<measure number="2">${direction('<sound dalsegno="segno"/>')}<note><pitch><step>D</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure>`,
    `<measure number="3">${direction('<sound fine="yes"/>')}<note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure>`,
    `<measure number="4">${direction('<sound tocoda="coda"/>')}<note><pitch><step>F</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure>`,
  ].join("")}</part></score-partwise>`;
  const parsed = readMusicXml(source);
  const measures = parsed.score.parts[0].staves[0].measures;
  assert.deepEqual(measures.map((measure) => measure.navigation?.[0].kind), ["da-capo", "dal-segno", "fine", "to-coda"]);
});

test("MusicXML fermata and breath-mark variants keep their glyphs", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type><notations><fermata type="short" placement="above"/><articulations><breath-mark value="tick"/></articulations></notations></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const event = parsed.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.deepEqual(event.articulations, ["breath-mark-tick", "fermata-short"]);
  const layout = layoutScore(parsed.score);
  assert.equal(layout.marks.find((mark) => mark.value === "fermata-short")?.glyphName, "fermataShortAbove");
  assert.equal(layout.marks.find((mark) => mark.value === "breath-mark-tick")?.glyphName, "breathMarkTick");
});

test("MusicXML fermata becomes an articulation and unsupported notation is reported", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type><notations><fermata/><other-notation/></notations></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  assert.deepEqual(parsed.score.parts[0].staves[0].measures[0].voices[0].events[0].articulations, ["fermata"]);
  assert.ok(parsed.diagnostics.some((diagnostic) => diagnostic.code === "UNSUPPORTED_NOTATION"));
});

test("MusicXML breath-mark and caesura placement survives chord aggregation and layout", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes>
    <note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><type>quarter</type><notations><articulations><breath-mark placement="below"/></articulations></notations></note>
    <note><chord/><pitch><step>E</step><octave>5</octave></pitch><duration>4</duration><type>quarter</type><notations><articulations><caesura placement="below"/></articulations></notations></note>
    <note><pitch><step>G</step><octave>5</octave></pitch><duration>4</duration><type>quarter</type><notations><articulations><breath-mark/></articulations></notations></note>
  </measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const events = parsed.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events[0].kind, "chord");
  assert.deepEqual(events[0].articulations, ["breath-mark", "caesura"]);
  assert.deepEqual(events[0].articulationPlacements, { "breath-mark": "below", caesura: "below" });
  const layout = layoutScore(parsed.score);
  assert.deepEqual(layout.marks.filter((mark) => mark.value === "breath-mark").map((mark) => mark.placement), ["below", "above"]);
  assert.equal(layout.marks.find((mark) => mark.value === "caesura")?.placement, "below");
});

test("MusicXML navigation directions become resolved navigation controls", () => {
  const direction = (inner) => `<direction><direction-type>${inner}</direction-type></direction>`;
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">${[
    `<measure number="1">${direction("<segno/>")}<note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure>`,
    `<measure number="2">${direction("<dalsegno/>")}<note><pitch><step>D</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure>`,
    `<measure number="3">${direction("<coda/>")}<note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure>`,
    `<measure number="4">${direction("<tocoda/>")}<note><pitch><step>F</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure>`,
    `<measure number="5">${direction("<fine/>")}<note><pitch><step>G</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure>`,
    `<measure number="6">${direction("<dacapo/>")}<note><pitch><step>A</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure>`,
  ].join("")}</part></score-partwise>`;
  const parsed = readMusicXml(source);
  const measures = parsed.score.parts[0].staves[0].measures;
  assert.equal(measures[0].navigation?.[0].kind, "segno");
  assert.equal(measures[1].navigation?.[0].kind, "dal-segno");
  assert.equal(measures[1].navigation?.[0].targetId, measures[0].id);
  assert.equal(measures[2].navigation?.[0].kind, "coda");
  assert.equal(measures[3].navigation?.[0].kind, "to-coda");
  assert.equal(measures[3].navigation?.[0].targetId, measures[2].id);
  assert.equal(measures[4].navigation?.[0].kind, "fine");
  assert.equal(measures[5].navigation?.[0].kind, "da-capo");
  const layout = layoutScore(parsed.score);
  assert.equal(layout.navigations.length, 6);
});

test("MusicXML subtitle, lyricist and copyright metadata are read", () => {
  const source = `<?xml version="1.0"?><score-partwise><work><work-title>Main title</work-title></work><identification><creator type="composer">A. Composer</creator><creator type="lyricist">B. Lyricist</creator><rights>© 2026 M Sharing</rights></identification><credit page="1"><credit-type>subtitle</credit-type><credit-words>A subtitle</credit-words></credit><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  assert.equal(parsed.score.title, "Main title");
  assert.equal(parsed.score.subtitle, "A subtitle");
  assert.equal(parsed.score.composer, "A. Composer");
  assert.equal(parsed.score.lyricist, "B. Lyricist");
  assert.equal(parsed.score.copyright, "© 2026 M Sharing");
  const layout = layoutScore(parsed.score);
  assert.deepEqual(layout.symbols.filter((symbol) => ["title", "subtitle", "lyricist", "composer", "copyright"].includes(symbol.kind)).map((symbol) => symbol.kind), ["title", "subtitle", "lyricist", "composer", "copyright"]);
});

test("MusicXML wavy-line pairs with trill-mark and becomes a wavy span", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type><notations><ornaments><trill-mark/><wavy-line type="start" number="1"/></ornaments></notations></note><note><pitch><step>D</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type><notations><ornaments><wavy-line type="stop" number="1"/></ornaments></notations></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const events = parsed.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events[0].ornaments, ["trill"]);
  assert.deepEqual(events[0].wavyLines, [{ type: "start", number: 1 }]);
  assert.deepEqual(events[1].wavyLines, [{ type: "stop", number: 1 }]);
  const layout = layoutScore(parsed.score);
  const wavy = layout.spans.filter((span) => span.kind === "wavy");
  assert.equal(wavy.length, 1);
  assert.ok(wavy[0].x2 > wavy[0].x1);
  assert.equal(wavy[0].fromSourceId, events[0].id);
  assert.equal(wavy[0].toSourceId, events[1].id);
});

test("MusicXML print breaks, multiple rests and placement reach layout", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">
    <measure number="1"><print new-system="yes"/><attributes><divisions>4</divisions></attributes><direction placement="below"><direction-type><words>sotto voce</words></direction-type></direction><harmony placement="below"><root><root-step>C</root-step></root><kind>major</kind></harmony><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure>
    <measure number="2"><attributes><divisions>4</divisions><measure-style><multiple-rest>4</multiple-rest></measure-style></attributes></measure>
    <measure number="3"><print new-system="yes"/><attributes><divisions>4</divisions></attributes><note><pitch><step>D</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure>
    <measure number="4"><print new-page="yes"/><attributes><divisions>4</divisions></attributes><note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure>
  </part></score-partwise>`;
  const parsed = readMusicXml(source);
  const measures = parsed.score.parts[0].staves[0].measures;
  assert.equal(measures[0].layoutBreak, "system");
  assert.equal(measures[1].multiMeasureRest, 4);
  assert.equal(measures[2].layoutBreak, "system");
  assert.equal(measures[3].layoutBreak, "page");
  assert.equal(measures[0].directions?.[0].placement, "below");
  assert.equal(measures[0].chordSymbols?.[0].placement, "below");
  const layout = layoutScore(parsed.score);
  assert.equal(layout.systems.length, 3);
  assert.equal(layout.pages.length, 2);
  assert.equal(layout.measures.find((measure) => measure.index === 1)?.multiMeasureRest, 4);
  const words = layout.symbols.find((symbol) => symbol.text === "sotto voce");
  assert.equal(words?.placement, "below");
  assert.ok((words?.y ?? 0) > (layout.staves[0]?.y ?? 0));
  assert.equal(layout.chordSymbols[0]?.placement, "below");
  assert.ok((layout.chordSymbols[0]?.y ?? 0) > (layout.staves[0]?.y ?? 0));
});

test("MusicXML unmeasured tremolo keeps zero marks", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type><notations><tremolo>0</tremolo></notations></note></measure></part></score-partwise>`;
  const event = readMusicXml(source).score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.deepEqual(event.tremolo, { marks: 0, type: "single" });
});

test("MusicXML arpeggio, tremolo, breath mark and glissando reach the model and layout", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes>
    <note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type><notations><arpeggiate direction="down"/><tremolo type="single">3</tremolo><articulations><breath-mark/></articulations></notations></note>
    <note><chord/><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type><notations><arpeggiate direction="down"/></notations></note>
    <note><pitch><step>G</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type><notations><glissando type="start" number="1" line-type="wavy">gliss.</glissando></notations></note>
    <note><pitch><step>A</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type><notations><glissando type="stop" number="1"/></notations></note>
  </measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const events = parsed.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events[0].kind, "chord");
  assert.deepEqual(events[0].arpeggio, { direction: "down" });
  assert.deepEqual(events[0].tremolo, { marks: 3, type: "single" });
  assert.ok(events[0].articulations?.includes("breath-mark"));
  const glissandoStart = events.find((event) => event.glissando?.type === "start");
  const glissandoStop = events.find((event) => event.glissando?.type === "stop");
  assert.deepEqual(glissandoStart?.glissando, { type: "start", number: 1, lineType: "wavy", text: "gliss." });
  assert.deepEqual(glissandoStop?.glissando, { type: "stop", number: 1 });
  const layout = layoutScore(parsed.score);
  assert.equal(layout.events[0].arpeggio?.direction, "down");
  assert.equal(layout.events[0].tremolo?.marks, 3);
  const glissando = layout.spans.filter((span) => span.kind === "glissando");
  assert.equal(glissando.length, 1);
  assert.equal(glissando[0].lineType, "wavy");
  assert.equal(glissando[0].text, "gliss.");
  assert.ok(glissando[0].x2 > glissando[0].x1);
  assert.equal(layout.marks.find((mark) => mark.value === "breath-mark")?.glyphName, "breathMarkComma");
});

test("MusicXML double tremolo becomes one tremolo span", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes>
    <note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type><notations><tremolo type="start">3</tremolo></notations></note>
    <note><pitch><step>G</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type><notations><tremolo type="stop">3</tremolo></notations></note>
  </measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const events = parsed.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events[0].tremolo, { marks: 3, type: "start" });
  assert.deepEqual(events[1].tremolo, { marks: 3, type: "stop" });
  const layout = layoutScore(parsed.score);
  const tremolo = layout.spans.filter((span) => span.kind === "tremolo");
  assert.equal(tremolo.length, 1);
  assert.equal(tremolo[0].marks, 3);
  assert.ok(tremolo[0].x2 > tremolo[0].x1);
});

test("MusicXML non-arpeggiate, octave shift and pedal reach the model and layout", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">
    <measure number="1"><attributes><divisions>4</divisions></attributes>
      <note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type><notations><non-arpeggiate direction="up"/></notations></note>
      <direction><direction-type><octave-shift type="up" size="8" number="1"/></direction-type></direction>
      <direction><direction-type><pedal type="start" number="1" line="yes"/></direction-type></direction>
    </measure>
    <measure number="2"><attributes><divisions>4</divisions></attributes>
      <direction><direction-type><octave-shift type="stop" number="1"/></direction-type></direction>
      <direction><direction-type><pedal type="stop" number="1"/></direction-type></direction>
      <note><pitch><step>D</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
    </measure>
  </part></score-partwise>`;
  const parsed = readMusicXml(source);
  const measures = parsed.score.parts[0].staves[0].measures;
  assert.deepEqual(measures[0].voices[0].events[0].nonArpeggiate, { direction: "up" });
  assert.equal(measures[0].directions?.find((direction) => direction.kind === "ottava")?.octaveShift?.type, "up");
  assert.equal(measures[0].directions?.find((direction) => direction.kind === "pedal")?.pedal?.type, "start");
  const layout = layoutScore(parsed.score);
  assert.equal(layout.events[0].nonArpeggiate?.direction, "up");
  const ottava = layout.spans.filter((span) => span.kind === "ottava");
  const pedal = layout.spans.filter((span) => span.kind === "pedal");
  assert.equal(ottava.length, 1);
  assert.equal(ottava[0].text, "8va");
  assert.equal(pedal.length, 1);
  assert.equal(pedal[0].text, "Ped.");
});

test("MusicXML lyric placement reaches the model and the layout", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Voice</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes>
    <note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><lyric number="1" placement="above"><text>high</text></lyric></note>
    <note><pitch><step>D</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><lyric number="1"><text>low</text></lyric></note>
  </measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const events = parsed.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events[0].lyrics, [{ verse: "1", text: "high", placement: "above" }]);
  assert.deepEqual(events[1].lyrics, [{ verse: "1", text: "low" }]);
  const layout = layoutScore(parsed.score);
  const staffTop = layout.staves[0].y;
  const high = layout.lyrics.find((lyric) => lyric.text === "high");
  const low = layout.lyrics.find((lyric) => lyric.text === "low");
  assert.equal(high?.placement, "above");
  assert.ok((high?.y ?? 0) < staffTop, "an above lyric must sit above the staff");
  assert.equal(low?.placement, undefined);
  assert.ok((low?.y ?? 0) > staffTop, "a default lyric must stay below the staff");
});

test("MusicXML lyric syllables and extenders survive the reader and the renderer", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Voice</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><lyric number="1"><syllabic>begin</syllabic><text>hel</text></lyric></note><note><pitch><step>D</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><lyric number="1"><syllabic>end</syllabic><text>lo</text><extend type="start"/></lyric></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const events = parsed.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events[0].lyrics, [{ verse: "1", text: "hel", syllabic: "begin" }]);
  assert.deepEqual(events[1].lyrics, [{ verse: "1", text: "lo", syllabic: "end", extend: "start" }]);
  const layout = layoutScore(parsed.score);
  assert.deepEqual(layout.lyrics.map(({ syllabic, extend }) => ({ syllabic, extend })), [{ syllabic: "begin", extend: undefined }, { syllabic: "end", extend: "start" }]);
  const svg = renderSvg(parsed.score, { glyphs });
  assert.match(svg, />hel-<\/text>/);
  assert.match(svg, />lo_<\/text>/);
});

test("MusicXML direction and harmony offsets move their stated position", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><direction><direction-type><words>dolce</words></direction-type><offset>2</offset></direction><harmony><root><root-step>C</root-step></root><kind>major</kind><offset>2</offset></harmony><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure></part></score-partwise>`;
  const measure = readMusicXml(source).score.parts[0].staves[0].measures[0];
  assert.deepEqual(measure.directions[0].position, { numerator: 1, denominator: 8 });
  assert.deepEqual(measure.chordSymbols[0].position, { numerator: 1, denominator: 8 });
});

test("MusicXML defaults and print read system and staff layout distances", () => {
  const source = `<?xml version="1.0"?><score-partwise><defaults><system-layout><system-distance>130</system-distance><top-system-distance>200</top-system-distance></system-layout><staff-layout number="1"><staff-distance>80</staff-distance></staff-layout></defaults><part-list><score-part id="P1"><part-name>Piano</part-name><staves>2</staves></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><staves>2</staves></attributes><note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note></measure><measure number="2"><print><system-layout><system-distance>100</system-distance></system-layout><staff-layout number="2"><staff-distance>60</staff-distance></staff-layout></print><note><pitch><step>D</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note></measure></part></score-partwise>`;
  const result = readMusicXml(source);
  assert.deepEqual(result.score.layout, { systemDistance: 13, topSystemDistance: 20, staffDistances: { "1": 8 } });
  const second = result.score.parts[0].staves[0].measures[1];
  assert.deepEqual(second.spacing, { systemDistance: 10, staffDistances: { "2": 6 } });
});

test("MusicXML technical fingering stays on the note", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><technical><fingering>1</fingering><fingering>3</fingering></technical></notations></note></measure></part></score-partwise>`;
  const result = readMusicXml(source);
  assert.deepEqual(result.score.parts[0].staves[0].measures[0].voices[0].events[0].fingering, ["1", "3"]);
});

test("MusicXML harmony frame becomes a chord diagram", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><harmony><root><root-step>C</root-step></root><kind>major</kind><frame><frame-strings>6</frame-strings><frame-frets>4</frame-frets><first-fret>1</first-fret><frame-note><string>1</string><fret>3</fret><fingering>3</fingering></frame-note><frame-note><string>2</string><fret>2</fret></frame-note><frame-note><string>3</string><fret>0</fret></frame-note></frame></harmony><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note></measure></part></score-partwise>`;
  const result = readMusicXml(source);
  const frame = result.score.parts[0].staves[0].measures[0].chordSymbols[0].frame;
  assert.equal(frame.strings, 6);
  assert.equal(frame.frets, 4);
  assert.deepEqual(frame.notes.map((note) => [note.string, note.fret]), [[1, 3], [2, 2], [3, 0]]);
  assert.equal(frame.notes[0].fingering, "3");
});

test("MusicXML guitar technical marks are read in order", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><technical><bend><bend-alter>1</bend-alter></bend><hammer-on type="start">H</hammer-on><palm-mute/></technical></notations></note></measure></part></score-partwise>`;
  const result = readMusicXml(source);
  assert.deepEqual(result.score.parts[0].staves[0].measures[0].voices[0].events[0].guitarTechniques, [
    { kind: "bend", alter: 1, bendType: "bend" },
    { kind: "hammer-on", type: "start", text: "H" },
    { kind: "palm-mute" },
  ]);
});

test("MusicXML cautionary, editorial and parenthesized accidentals reach layout and SVG", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><key><fifths>0</fifths></key></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type><accidental cautionary="yes">natural</accidental></note><note><pitch><step>D</step><alter>1</alter><octave>4</octave></pitch><duration>4</duration><type>quarter</type><accidental editorial="yes">sharp</accidental></note><note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type><accidental parentheses="yes">natural</accidental></note></measure></part></score-partwise>`;
  const result = readMusicXml(source);
  const notes = result.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(notes.map((note) => note.accidentalDisplay), ["cautionary", "editorial", "parentheses"]);
  const layout = layoutScore(result.score);
  assert.deepEqual(layout.events.map((event) => event.accidentals?.[0]?.display), ["cautionary", "editorial", "parentheses"]);
  const svg = renderSvg(result.score, { glyphs });
  assert.match(svg, /data-accidental="accidentalNatural"[^>]*data-accidental-display="cautionary"/);
  assert.match(svg, /data-accidental="accidentalSharp"[^>]*data-accidental-display="editorial"/);
  assert.match(svg, /data-accidental="accidentalNatural"[^>]*data-accidental-display="parentheses"/);
  const cautionary = svg.match(/data-accidental="accidentalNatural"[^>]*data-accidental-display="cautionary">([\s\S]*?)<\/g>/);
  assert.equal((cautionary[1].match(/<path/g) ?? []).length, 3, "accidental plus both parenthesis glyphs are drawn");
  const parenAdvance = glyphs.glyph("accidentalParensRight").advanceWidth;
  const parenthesized = layout.events.filter((event) => event.accidentals?.some((accidental) => accidental.display !== undefined && accidental.display !== "normal"));
  assert.equal(parenthesized.length, 3);
  for (const event of parenthesized) {
    const accidental = event.accidentals?.[0];
    const head = event.noteheads[0];
    assert.ok(accidental !== undefined && head !== undefined);
    assert.ok(accidental.x + 0.78 + parenAdvance < head.x, "the right parenthesis must clear the notehead");
  }
});

test("a below-staff chord diagram sits below its chord symbol and keeps its source id", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><harmony placement="below"><root><root-step>C</root-step></root><kind>major</kind><frame><frame-strings>6</frame-strings><frame-frets>4</frame-frets><frame-note><string>1</string><fret>3</fret></frame-note></frame></harmony><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  const layout = layoutScore(parsed.score);
  const chord = layout.chordSymbols[0];
  assert.equal(chord.placement, "below");
  const svg = renderSvg(parsed.score, { glyphs });
  const frame = svg.match(/<g class="chord-frame"[^>]*data-source-id="([^"]+)"[^>]*>([\s\S]*?)<\/g>/);
  assert.ok(frame);
  assert.equal(frame[1], chord.sourceId);
  const ys = [...frame[2].matchAll(/y1="([\d.-]+)"/g)].map((match) => Number(match[1]));
  assert.ok(ys.length > 0);
  assert.ok(Math.min(...ys) > chord.y, "the frame starts below the chord text baseline");
});

test("a long chord name pushes its diagram clear of the text", () => {
  const short = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><harmony><root><root-step>C</root-step></root><kind>major</kind><frame><frame-strings>6</frame-strings><frame-frets>4</frame-frets><frame-note><string>1</string><fret>3</fret></frame-note></frame></harmony><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure></part></score-partwise>`;
  const long = short.replace("<kind>major</kind>", "<kind text=\"maj7/G\">major</kind>");
  const shortChord = layoutScore(readMusicXml(short).score).chordSymbols[0];
  const longChord = layoutScore(readMusicXml(long).score).chordSymbols[0];
  assert.ok(longChord.frameX > shortChord.frameX, "the longer name reserves more room for the frame");
  assert.ok(longChord.frameX > longChord.x + 3, "the frame is not on top of the chord text");
});

test("a repeated accidental is shown once per octave per measure", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><key><fifths>0</fifths></key></attributes><note><pitch><step>C</step><alter>1</alter><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note><note><pitch><step>C</step><alter>1</alter><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note><note><pitch><step>C</step><alter>1</alter><octave>5</octave></pitch><duration>4</duration><type>quarter</type></note><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure></part></score-partwise>`;
  const layout = layoutScore(readMusicXml(source).score);
  const glyphs = layout.events.map((event) => event.accidentals?.[0]?.glyphName);
  assert.deepEqual(glyphs, ["accidentalSharp", undefined, "accidentalSharp", "accidentalNatural"]);
});

test("every MusicXML source event reaches layout and SVG", () => {
  for (const [name, source] of [["simple", simple], ["grand", grand], ["drum", drum]]) {
    const parsed = readMusicXml(source);
    const layout = layoutScore(parsed.score);
    const sourceIds = parsed.score.parts.flatMap((part) => part.staves.flatMap((staff) => staff.measures.flatMap((measure) => measure.voices.flatMap((voice) => voice.events.map((event) => event.id)))));
    const layoutIds = new Set(layout.events.map((event) => event.sourceId));
    assert.deepEqual(sourceIds.filter((id) => !layoutIds.has(id)), [], `${name}: layout lost events`);
    const svgIds = new Set([...renderSvg(parsed.score, { glyphs }).matchAll(/data-source-id="([^"]+)"/g)].map((match) => match[1]));
    assert.deepEqual(sourceIds.filter((id) => !svgIds.has(id)), [], `${name}: SVG lost events`);
  }
});

test("a MusicXML part name line break becomes one spaced line", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Singstimme
Voice</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note></measure></part></score-partwise>`;
  const parsed = readMusicXml(source);
  assert.equal(parsed.score.parts[0].name, "Singstimme Voice");
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  detectMusicFormat,
  isMidiFileBytes,
  readMidiFile,
  readMusicFile,
} from "../dist/index.js";
import {
  controller,
  endTrack,
  event,
  keySignature,
  marker,
  midiFile,
  noteOff,
  noteOn,
  program,
  tempo,
  timeSignature,
  track,
  trackName,
} from "./helpers/midi.mjs";

const codes = (result) => result.diagnostics.map((entry) => entry.code);

function formatZero() {
  return midiFile(0, [track([
    trackName(0, "Piano"),
    timeSignature(0, 4, 2),
    keySignature(0, 0, 0),
    tempo(0, 500000),
    program(0, 0, 0),
    noteOn(0, 0, 60, 100),
    noteOff(480, 0, 60),
    noteOn(0, 0, 64, 100),
    noteOn(240, 0, 67, 100),
    noteOff(240, 0, 64),
    noteOff(0, 0, 67),
    endTrack(),
  ])]);
}

test("format 0 reads notes, timing, tempo, time, key, program, and track data", () => {
  const result = readMidiFile(formatZero());
  assert.equal(result.format, "midi");
  assert.equal(result.container, "binary");
  assert.equal(result.fidelity, "event-timing");
  assert.equal(result.score, undefined);
  assert.ok(result.midi);
  assert.equal(result.midi.format, 0);
  assert.equal(result.midi.ticksPerQuarter, 480);
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(result.losses, []);
  assert.equal(result.midi.tracks.length, 1);
  assert.equal(result.midi.tracks[0].name, "Piano");
  assert.equal(result.midi.tracks[0].noteCount, 3);
  assert.deepEqual(result.midi.tempos.map((entry) => [entry.tick, entry.time, entry.beatsPerMinute]), [[0, 0, 120]]);
  assert.deepEqual(result.midi.timeSignatures.map((entry) => [entry.tick, entry.numerator, entry.denominator]), [[0, 4, 4]]);
  assert.deepEqual(result.midi.keySignatures.map((entry) => [entry.tick, entry.sharpsFlats, entry.majorMinor]), [[0, 0, "major"]]);
  assert.equal(result.midi.programChanges[0].program, 0);
  assert.deepEqual(result.midi.notes.map((note) => [note.pitch, note.startTick, note.endTick, note.startTime, note.duration]), [
    [60, 0, 480, 0, 0.5],
    [64, 480, 960, 0.5, 0.5],
    [67, 720, 960, 0.75, 0.25],
  ]);
  assert.deepEqual(result.midi.notes.map((note) => note.program), [0, 0, 0]);
});

test("format 1 reads tempo/time/key changes and running status", () => {
  const conductor = track([
    trackName(0, "Conductor"),
    tempo(0, 500000),
    timeSignature(0, 4, 2),
    keySignature(0, 0, 0),
    tempo(480, 250000),
    timeSignature(0, 3, 2),
    keySignature(0, 2, 0),
    endTrack(),
  ]);
  const notes = track([
    program(0, 0, 40),
    noteOn(0, 0, 60, 100),
    event(480, [0x3e, 100]),
    noteOff(480, 0, 60),
    event(0, [0x3e, 0]),
    endTrack(),
  ]);
  const result = readMidiFile(midiFile(1, [conductor, notes]));
  assert.equal(result.format, "midi");
  assert.ok(result.midi);
  assert.equal(result.midi.format, 1);
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(result.midi.tempos.map((entry) => [entry.tick, entry.time, entry.beatsPerMinute]), [[0, 0, 120], [480, 0.5, 240]]);
  assert.deepEqual(result.midi.timeSignatures.map((entry) => [entry.tick, entry.time, entry.numerator, entry.denominator]), [[0, 0, 4, 4], [480, 0.5, 3, 4]]);
  assert.deepEqual(result.midi.keySignatures.map((entry) => [entry.tick, entry.time, entry.sharpsFlats]), [[0, 0, 0], [480, 0.5, 2]]);
  assert.deepEqual(result.midi.notes.map((note) => [note.pitch, note.startTick, note.endTick, note.startTime, note.endTime]), [
    [60, 0, 960, 0, 0.75],
    [62, 480, 960, 0.5, 0.75],
  ]);
  assert.equal(result.midi.programChanges[0].program, 40);
});

test("bank select and controller data are recorded", () => {
  const bytes = midiFile(0, [track([
    controller(0, 0, 0, 1),
    controller(0, 0, 32, 2),
    program(0, 0, 10),
    controller(0, 0, 7, 90),
    noteOn(0, 0, 60, 100),
    noteOff(480, 0, 60),
    endTrack(),
  ])]);
  const result = readMidiFile(bytes);
  assert.ok(result.midi);
  assert.equal(result.midi.programChanges[0].program, 10);
  assert.equal(result.midi.programChanges[0].bank, 130);
  assert.deepEqual(result.midi.controllers.map((entry) => [entry.controller, entry.value]), [[0, 1], [32, 2], [7, 90]]);
  assert.equal(result.midi.notes[0].program, 10);
  assert.equal(result.midi.notes[0].bank, 130);
});

test("unmatched note offs and unterminated notes are bounded diagnostics", () => {
  const bytes = midiFile(0, [track([
    noteOff(0, 0, 60),
    noteOn(0, 0, 62, 100),
    endTrack(480),
  ])]);
  const result = readMidiFile(bytes);
  assert.ok(result.midi);
  assert.ok(codes(result).includes("UNMATCHED_NOTE_OFF"));
  assert.ok(codes(result).includes("UNTERMINATED_NOTE"));
  assert.equal(result.midi.notes.length, 1);
  assert.equal(result.midi.notes[0].pitch, 62);
  assert.equal(result.midi.notes[0].endTick, 480);
});

test("detection uses content and ignores the extension", () => {
  const bytes = formatZero();
  assert.equal(isMidiFileBytes(bytes), true);
  assert.equal(detectMusicFormat(bytes).format, "midi");
  const result = readMusicFile(bytes, { filename: "song.xml" });
  assert.equal(result.format, "midi");
  assert.equal(result.container, "binary");
});

test("malformed and unsupported MIDI files are rejected without throwing", () => {
  assert.equal(readMidiFile(new Uint8Array([1, 2, 3])).format, "unknown");
  const truncated = formatZero().slice(0, 20);
  assert.ok(codes(readMidiFile(truncated)).includes("TRUNCATED_MIDI"));
  const badFormat = midiFile(2, [track([endTrack()])]);
  assert.ok(codes(readMidiFile(badFormat)).includes("UNSUPPORTED_MIDI_FORMAT"));
  const smpte = midiFile(0, [track([endTrack()])], 0x8000 | 40);
  assert.ok(codes(readMidiFile(smpte)).includes("UNSUPPORTED_SMPTE_DIVISION"));
  const runningWithoutStatus = midiFile(0, [track([event(0, [0x3c, 100]), endTrack()])]);
  assert.ok(codes(readMidiFile(runningWithoutStatus)).includes("MALFORMED_MIDI"));
});

test("reader limits are enforced", () => {
  const bytes = formatZero();
  assert.ok(codes(readMidiFile(bytes, { maxInputBytes: 10 })).includes("INPUT_TOO_LARGE"));
  assert.ok(codes(readMidiFile(bytes, { maxMidiTracks: 0 })).includes("MIDI_TRACK_LIMIT_EXCEEDED"));
  assert.ok(codes(readMidiFile(bytes, { maxMidiEvents: 1 })).includes("MIDI_EVENT_LIMIT_EXCEEDED"));
  assert.ok(codes(readMidiFile(bytes, { maxMidiTicks: 1 })).includes("MIDI_TICK_LIMIT_EXCEEDED"));
});

test("reading is deterministic, does not modify input, and never produces a score", () => {
  const bytes = formatZero();
  const before = bytes.slice();
  const first = readMidiFile(bytes);
  const second = readMidiFile(bytes);
  assert.deepEqual(bytes, before);
  assert.deepEqual(first.midi, second.midi);
  assert.deepEqual(first.diagnostics, second.diagnostics);
  assert.deepEqual(first.losses, second.losses);
  assert.equal(first.score, undefined);
});

test("SysEx and unsupported channel events are loss-reported", () => {
  const bytes = midiFile(0, [track([
    event(0, [0xf0, 0x03, 0x01, 0x02, 0x03]),
    event(0, [0xe0, 0x00, 0x40]),
    event(0, [0xd0, 0x20]),
    endTrack(),
  ])]);
  const result = readMidiFile(bytes);
  assert.ok(result.losses.some((entry) => entry.code === "SYSEX_NOT_REPRESENTED"));
  assert.ok(result.losses.some((entry) => entry.code === "PITCH_BEND_NOT_REPRESENTED"));
  assert.ok(result.losses.some((entry) => entry.code === "CHANNEL_AFTERTOUCH_NOT_REPRESENTED"));
});

test("the MIDI reader imports nothing from the Sound Engine", () => {
  const source = readFileSync(new URL("../src/midi/read.ts", import.meta.url), "utf8");
  assert.equal(/from\s+["'][^"']*(sound|audio|webaudio)/i.test(source), false);
});

test("MIDI without a tempo uses the documented default", () => {
  const result = readMidiFile(midiFile(0, [track([
    noteOn(0, 0, 60, 100),
    noteOff(480, 0, 60),
    endTrack(),
  ])]));
  assert.ok(result.midi);
  assert.ok(codes(result).includes("DEFAULT_MIDI_TEMPO"));
  assert.equal(result.midi.tempos[0].beatsPerMinute, 120);
  assert.equal(result.midi.notes[0].duration, 0.5);
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { zipSync, strToU8 } from "fflate";
import { readGuitarPro, readGuitarProPackage, readMusicFile } from "../dist/index.js";

const u8 = (value) => [value & 0xff];
const u16 = (value) => [value & 0xff, (value >> 8) & 0xff];
const u32 = (value) => [value & 0xff, (value >>> 8) & 0xff, (value >>> 16) & 0xff, (value >>> 24) & 0xff];
const s32 = (value) => u32(value >>> 0);
const bytes = (text) => [...new TextEncoder().encode(text)];
const fixed = (text, length) => { const raw = bytes(text); return [...u8(raw.length), ...raw, ...Array(Math.max(0, length - raw.length)).fill(0)]; };
const stringIntUnused = (text) => [...u32(0), ...u8(text.length), ...bytes(text)];
const stringInt = (text) => [...u32(bytes(text).length), ...bytes(text)];
const stringIntByte = (text) => [...u32(bytes(text).length + 1), 0, ...bytes(text)];
const header = (version) => { const raw = `FICHIER GUITAR PRO v${version}`.padEnd(30, "\0"); return [...u8(30), ...bytes(raw)]; };

function scoreInfo(version, title = "GP Test", artist = "Tester") {
  const values = version >= 500
    ? [title, "", artist, "", "", "", "", "", ""]
    : [title, "", artist, "", "", "", "", ""];
  return [...values.flatMap(stringIntUnused), ...u32(0)];
}

function playback() {
  return Array.from({ length: 64 }, (_, index) => [...u32(index === 0 ? 24 : 0), 100, 0, 0, 0, 0, 0, 0, 0]).flat();
}

function track(version, { name = "Guitar", tunings = [64, 59, 55, 50, 45, 40, 0], capo = 0 } = {}) {
  const data = [0, ...fixed(name, 40), ...u32(6), ...tunings.flatMap(s32), ...s32(0), ...s32(1), ...s32(1), ...s32(24), ...s32(capo), 0, 0, 0, 0];
  if (version >= 500) {
    data.push(0x01, 0, 0, 0, 0, ...s32(0), ...s32(0), ...s32(0), ...Array(10).fill(0), 0, 0);
    data.push(...Array(16).fill(0));
    if (version >= 510) data.push(...Array(4).fill(0), ...stringIntByte(""), ...stringIntByte(""));
  }
  return data;
}

function note(version, { stringIndex = 0, fret = 3, dynamic = 8, noteType = 1, flags = 0x30, flags2 = 0, effects = false } = {}) {
  const data = [flags, ...u8(noteType)];
  if ((flags & 0x10) !== 0) data.push(dynamic);
  if ((flags & 0x20) !== 0) data.push(fret);
  if (version >= 500) data.push(flags2);
  if (effects) data.push(0, ...(version >= 400 ? [0] : []));
  return data;
}

function bendBlock(value) {
  return [0, ...s32(0), ...u32(1), ...s32(0), ...s32(value), 0];
}

function beat(version, notes, { whammy } = {}) {
  const stringFlags = notes.reduce((mask, entry) => mask | (1 << (6 - entry.stringIndex)), 0);
  const data = [whammy === undefined ? 0x40 : 0x48, 0x02, 0];
  if (whammy !== undefined) data.push(0x00, 0x04, ...bendBlock(whammy));
  data.push(stringFlags);
  for (const entry of notes) data.push(...note(version, entry));
  if (version >= 500) data.push(...u16(0));
  return data;
}

function gp5({ capo = 0, whammy, notes = [{ stringIndex: 0, fret: 3 }, { stringIndex: 1, fret: 5, flags2: 0x02, flags: 0x2A, effects: true }] } = {}) {
  const data = [...header("5.10"), ...scoreInfo(510), ...u32(1)];
  for (let index = 0; index < 5; index += 1) data.push(...u32(1), ...stringInt(""));
  data.push(...Array(19).fill(0), ...Array(28).fill(0), ...u16(0));
  for (let index = 0; index < 10; index += 1) data.push(...stringIntByte(""));
  data.push(...stringIntByte(""), ...u32(120), 0, ...u32(0), 0, ...playback(), ...Array(19 * 2).fill(0), ...Array(4).fill(0));
  data.push(...u32(1), ...u32(1));
  data.push(0x03, 4, 4, ...Array(4).fill(0), 0, 0, 0);
  data.push(...track(510, { capo }));
  data.push(0, ...u32(notes.length));
  for (const entry of notes) data.push(...beat(510, [entry], { whammy }));
  data.push(...u32(0));
  return new Uint8Array(data);
}

function gp4() {
  const data = [...header("4.06"), ...scoreInfo(406), 0, ...u32(1)];
  for (let index = 0; index < 5; index += 1) data.push(...u32(1), ...stringInt(""));
  data.push(...u32(120), ...u32(0), 0, ...playback(), ...u32(1), ...u32(1));
  data.push(0x03, 4, 4);
  data.push(...track(406));
  data.push(...u32(1), ...beat(406, [{ stringIndex: 0, fret: 3 }]));
  return new Uint8Array(data);
}

function gp3() {
  const data = [...header("3.00"), ...scoreInfo(300), 0, ...u32(120), ...u32(0), ...playback(), ...u32(1), ...u32(1)];
  data.push(0x03, 4, 4);
  data.push(...track(300));
  data.push(...u32(1), ...beat(300, [{ stringIndex: 0, fret: 3 }]));
  return new Uint8Array(data);
}

const gpif = `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><GPVersion>6.0</GPVersion><Score><Title>GPX Test</Title><Artist>Package Tester</Artist><Tempo>96</Tempo>
<MasterBars><MasterBar><TimeSignature>4/4</TimeSignature><KeySignature>0</KeySignature><RepeatStart>true</RepeatStart></MasterBar></MasterBars>
<Tracks><Track><Name>Guitar</Name><Tuning><String>64</String><String>59</String><String>55</String><String>50</String><String>45</String><String>40</String></Tuning>
<GeneralMidi><Program>24</Program></GeneralMidi><Staves><Staff><Bars><Bar><Voices><Voice><Beats>
<Beat><Duration>4</Duration><Notes><Note><String>0</String><Fret>3</Fret><Velocity>100</Velocity><Properties><Property name="PalmMute">true</Property><Property name="Bend"><Float>1</Float></Property></Properties></Note></Notes></Beat>
</Beats></Voice></Voices></Bar></Bars></Staff></Staves></Track></Tracks></Score></GPIF>`;

function gpx() { return zipSync({ "Content/score.gpif": strToU8(gpif) }); }

test("GP5 reads tracks, tuning, measures, notes and techniques", () => {
  const result = readGuitarPro(gp5());
  assert.equal(result.format, "gp5");
  assert.deepEqual(result.diagnostics.filter((entry) => entry.severity === "error"), []);
  assert.equal(result.score.title, "GP Test");
  assert.equal(result.score.parts.length, 1);
  assert.equal(result.score.parts[0].stringSetup.count, 6);
  assert.deepEqual(result.score.parts[0].stringSetup.tuning.map((pitch) => `${pitch.step}${pitch.octave}`), ["E2", "A2", "D3", "G3", "B3", "E4"]);
  const measure = result.score.parts[0].staves[0].measures[0];
  assert.equal(measure.attributes.time.beats, 4);
  assert.equal(measure.voices[0].events.length, 2);
  const first = measure.voices[0].events[0];
  assert.equal(first.kind, "note");
  assert.equal(first.string, 1);
  assert.equal(first.fret, 3);
  assert.equal(first.pitch.step, "G");
  assert.equal(first.pitch.octave, 5);
  assert.equal(first.soundingPitch.octave, 4);
  assert.deepEqual(measure.attributes.clef, { sign: "TAB", line: 5 });
  const second = measure.voices[0].events[1];
  assert.ok(second.guitarTechniques.some((entry) => entry.kind === "palm-mute"));
  assert.ok(second.articulations.includes("accent"));
});

test("GP3/4/5 bend points are 1/50 semitone and whammy uses the same unit", () => {
  const bends = readGuitarPro(new Uint8Array(readFileSync(new URL("./corpus/guitarpro/bends.gp4", import.meta.url))));
  const alters = bends.score.parts[0].staves[0].measures.flatMap((measure) => measure.voices.flatMap((voice) => voice.events))
    .flatMap((event) => event.guitarTechniques ?? [])
    .filter((technique) => technique.kind === "bend")
    .map((technique) => technique.alter);
  assert.deepEqual(alters, [2, 2, 6]);
  const whammy = readGuitarPro(gp5({ whammy: 100, notes: [{ stringIndex: 0, fret: 3 }] }));
  const technique = whammy.score.parts[0].staves[0].measures[0].voices[0].events[0].guitarTechniques.find((entry) => entry.kind === "whammy-bar");
  assert.equal(technique.alter, 2);
});

test("GP5 capo and tie destinations reach pitch and tie state", () => {
  const capo = readGuitarPro(gp5({ capo: 2, notes: [{ stringIndex: 0, fret: 3 }] }));
  assert.equal(capo.score.parts[0].stringSetup.capo, 2);
  const capoNote = capo.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.equal(capoNote.pitch.step, "A");
  assert.equal(capoNote.pitch.octave, 5);
  assert.equal(capoNote.soundingPitch.octave, 4);
  const tied = readGuitarPro(gp5({ notes: [{ stringIndex: 0, fret: 3 }, { stringIndex: 0, fret: 3, noteType: 2 }] }));
  const events = tied.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events[0].tie.start, true);
  assert.equal(events[1].tie.stop, true);
});

test("GP4 and GP3 use the pre-GP5 note and track layouts", () => {
  const gp4Result = readGuitarPro(gp4());
  assert.equal(gp4Result.format, "gp4");
  assert.equal(gp4Result.score.parts[0].staves[0].measures[0].voices[0].events[0].pitch.step, "G");
  const gp3Result = readGuitarPro(gp3());
  assert.equal(gp3Result.format, "gp3");
  assert.equal(gp3Result.score.parts[0].staves[0].measures[0].voices[0].events[0].fret, 3);
});

test("GPX and GP packages read score.gpif", () => {
  const result = readGuitarProPackage(gpx());
  assert.equal(result.format, "gpx");
  assert.equal(result.score.title, "GPX Test");
  assert.equal(result.score.parts[0].name, "Guitar");
  const event = result.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.equal(event.pitch.step, "G");
  assert.ok(event.guitarTechniques.some((entry) => entry.kind === "palm-mute"));
  assert.ok(event.guitarTechniques.some((entry) => entry.kind === "bend" && entry.alter === 1));
  const asGp = readMusicFile(gpx(), { filename: "song.gp" });
  assert.equal(asGp.format, "gp");
});

test("GP5 percussion tracks read as drum notation", () => {
  const result = readGuitarPro(new Uint8Array(readFileSync(new URL("./corpus/guitarpro/percussion-all.gp5", import.meta.url))));
  assert.equal(result.diagnostics.some((entry) => entry.code === "GP_PERCUSSION_APPROXIMATED"), false);
  const part = result.score.parts[0];
  assert.equal(result.score.instruments[0].percussion, true);
  assert.equal(part.stringSetup, undefined);
  assert.deepEqual(part.staves[0].measures[0].attributes.clef, { sign: "percussion", line: 3 });
  const event = part.staves[0].measures[0].voices[0].events[0];
  assert.equal(event.kind, "note");
  assert.deepEqual(event.pitch, { step: "A", alter: 0, octave: 3 });
  assert.equal(event.notehead, "x");
  assert.equal(event.stem, "down");
  assert.equal(event.string, undefined);
  assert.equal(event.fret, undefined);
  assert.deepEqual(event.soundingPitch, { step: "D", alter: 1, octave: 1 });
});

test("GP5 and GPX chord diagrams become chord symbols with a frame", () => {
  const gp5Result = readGuitarPro(new Uint8Array(readFileSync(new URL("./corpus/guitarpro/chords.gp5", import.meta.url))));
  const gpxResult = readGuitarProPackage(new Uint8Array(readFileSync(new URL("./corpus/guitarpro/chords.gpx", import.meta.url))));
  for (const [label, result] of [["gp5", gp5Result], ["gpx", gpxResult]]) {
    const chord = result.score.parts[0].staves[0].measures[0].chordSymbols?.[0];
    assert.equal(chord?.value, "C", `${label} chord name`);
    assert.deepEqual(chord?.frame?.notes, [
      { string: 1, fret: 0 }, { string: 2, fret: 1 }, { string: 3, fret: 0 }, { string: 4, fret: 2 }, { string: 5, fret: 3 }, { string: 6, fret: null },
    ], `${label} chord frame`);
  }
});

test("Guitar Pro alternate endings become repeat ending barlines", () => {
  const xml = `<?xml version="1.0"?><GPIF><Score><Title>Endings</Title><MasterBars>
<MasterBar><Time>4/4</Time><Bars>0</Bars><AlternateEndings>1</AlternateEndings></MasterBar>
<MasterBar><Time>4/4</Time><Bars>0</Bars><AlternateEndings>1</AlternateEndings></MasterBar>
<MasterBar><Time>4/4</Time><Bars>0</Bars><AlternateEndings>2</AlternateEndings></MasterBar>
<MasterBar><Time>4/4</Time><Bars>0</Bars><AlternateEndings>2</AlternateEndings></MasterBar>
</MasterBars><Tracks><Track><Name>Guitar</Name><Staves><Staff><Bars><Bar id="0"><Voices><Voice><Beats>
<Beat><Duration>4</Duration><Notes><Note><String>0</String><Fret>3</Fret></Note></Notes></Beat>
</Beats></Voice></Voices></Bar></Bars></Staff></Staves></Track></Tracks></Score></GPIF>`;
  const result = readGuitarProPackage(zipSync({ "Content/score.gpif": strToU8(xml) }));
  const measures = result.score.parts[0].staves[0].measures;
  assert.deepEqual(measures[0].barlines?.[0].endings, [{ number: "1", type: "start" }]);
  assert.deepEqual(measures[1].barlines?.[0].endings, [{ number: "1", type: "stop" }]);
  assert.deepEqual(measures[2].barlines?.[0].endings, [{ number: "2", type: "start" }]);
  assert.deepEqual(measures[3].barlines?.[0].endings, [{ number: "2", type: "stop" }]);
});

test("readMusicFile dispatches binary and package Guitar Pro by content", () => {
  assert.equal(readMusicFile(gp5(), { filename: "song.gp5" }).format, "gp5");
  assert.equal(readMusicFile(gp4(), { filename: "song.gp4" }).format, "gp4");
  assert.equal(readMusicFile(gp3(), { filename: "song.gp3" }).format, "gp3");
  assert.equal(readMusicFile(gpx(), { filename: "song.gpx" }).format, "gpx");
});

test("malformed Guitar Pro input is bounded and diagnosed", () => {
  const truncated = readGuitarPro(gp5().subarray(0, 40));
  assert.ok(truncated.diagnostics.some((entry) => entry.code === "GP_TRUNCATED"));
  const wrong = readMusicFile(new Uint8Array([1, 2, 3]), { filename: "broken.gp5" });
  assert.equal(wrong.format, "unknown");
});

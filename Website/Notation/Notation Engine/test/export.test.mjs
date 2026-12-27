import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  exportMidi,
  exportMusicXml,
  exportScore,
  midiToPitch,
  pitchToMidi,
  readMidiFile,
  readMusicXml,
  serializeScore,
} from "../dist/index.js";

const simple = readFileSync(fileURLToPath(new URL("./fixtures/simple.musicxml", import.meta.url)), "utf8");
const grand = readFileSync(fileURLToPath(new URL("./fixtures/grand.musicxml", import.meta.url)), "utf8");
const drum = readFileSync(fileURLToPath(new URL("./fixtures/drum-44-30.musicxml", import.meta.url)), "utf8");

function simplifyScore(score) {
  return {
    title: score.title,
    subtitle: score.subtitle,
    composer: score.composer,
    lyricist: score.lyricist,
    copyright: score.copyright,
    layout: score.layout,
    instruments: score.instruments.map((instrument) => ({
      name: instrument.name,
      percussion: instrument.percussion,
      midiProgram: instrument.midiProgram,
      midiBank: instrument.midiBank,
      midiChannel: instrument.midiChannel,
      midiVolume: instrument.midiVolume,
      midiPan: instrument.midiPan,
    })),
    partGroups: score.partGroups?.map((group) => ({ symbol: group.symbol, barline: group.barline, name: group.name, partIndexes: group.partIds.map((id) => score.parts.findIndex((part) => part.id === id)) })),
    parts: score.parts.map((part) => ({
      name: part.name,
      stringSetup: part.stringSetup,
      staves: part.staves.map((staff) => ({
        lines: staff.lines,
        display: staff.display,
        measures: staff.measures.map((measure) => ({
          number: measure.number,
          implicit: measure.implicit,
          length: measure.length,
          layoutBreak: measure.layoutBreak,
          multiMeasureRest: measure.multiMeasureRest,
          spacing: measure.spacing,
          attributes: measure.attributes,
          barlines: measure.barlines,
          directions: measure.directions?.map((direction) => ({ kind: direction.kind, value: direction.value, placement: direction.placement, position: direction.position, octaveShift: direction.octaveShift, pedal: direction.pedal })),
          chordSymbols: measure.chordSymbols?.map((harmony) => ({ value: harmony.value, placement: harmony.placement, position: harmony.position, frame: harmony.frame })),
          figuredBass: measure.figuredBass?.map((figured) => ({ value: figured.value, placement: figured.placement, position: figured.position })),
          navigation: measure.navigation?.map((control) => ({ kind: control.kind })),
          voices: measure.voices.map((voice) => ({
            number: voice.number,
            events: voice.events.map((event) => ({
              kind: event.kind,
              position: event.position,
              duration: event.duration,
              writtenDuration: event.writtenDuration,
              grace: event.grace,
              graceSlash: event.graceSlash,
              velocity: event.velocity,
              tie: event.tie,
              slur: event.slur,
              lyrics: event.lyrics,
              articulations: event.articulations,
              articulationPlacements: event.articulationPlacements,
              ornaments: event.ornaments,
              ornamentPlacements: event.ornamentPlacements,
              fingering: event.fingering,
              guitarTechniques: event.guitarTechniques,
              wavyLines: event.wavyLines,
              dynamics: event.dynamics,
              arpeggio: event.arpeggio,
              nonArpeggiate: event.nonArpeggiate,
              tremolo: event.tremolo,
              glissando: event.glissando,
              stem: event.stem,
              notehead: event.notehead,
              noteheadParentheses: event.noteheadParentheses,
              beam: event.beam,
              cue: event.cue,
              noteSize: event.noteSize,
              string: event.string,
              fret: event.fret,
              displayPitch: event.displayPitch,
              pitch: event.kind === "chord" ? event.tones.map((tone) => tone.pitch) : event.pitch,
              soundingPitch: event.kind === "chord" ? event.tones.map((tone) => tone.soundingPitch) : event.soundingPitch,
              toneTie: event.kind === "chord" ? event.tones.map((tone) => tone.tie) : undefined,
              toneNotehead: event.kind === "chord" ? event.tones.map((tone) => tone.notehead) : undefined,
            })),
          })),
        })),
      })),
    })),
  };
}

test("MusicXML export writes a readable score, and read -> write -> read preserves its music", () => {
  const parsed = readMusicXml(simple);
  const first = exportMusicXml(parsed.score);
  assert.equal(first.text?.startsWith('<?xml version="1.0"'), true);
  assert.match(first.text, /<score-partwise version="4\.0">/);
  assert.match(first.text, /<work-title>Test &amp; Tune<\/work-title>/);
  assert.equal(exportMusicXml(parsed.score).text, first.text, "the same score must produce the same bytes");
  const reparsed = readMusicXml(first.text);
  assert.deepEqual(reparsed.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);
  assert.deepEqual(reparsed.score.title, parsed.score.title);
  assert.deepEqual(reparsed.score.composer, parsed.score.composer);
  assert.deepEqual(simplifyScore(reparsed.score), simplifyScore(parsed.score));
});

test("MusicXML export writes a consistent transpose and restores sounding pitch", () => {
  const parsed = readMusicXml(simple);
  const score = {
    ...parsed.score,
    parts: parsed.score.parts.map((part) => ({
      ...part,
      staves: part.staves.map((staff) => ({
        ...staff,
        measures: staff.measures.map((measure) => ({
          ...measure,
          voices: measure.voices.map((voice) => ({
            ...voice,
            events: voice.events.map((event) => {
              if (event.kind === "rest") return event;
              if (event.kind === "note") return { ...event, soundingPitch: midiToPitch(pitchToMidi(event.pitch) - 2) };
              return { ...event, tones: event.tones.map((tone) => ({ ...tone, soundingPitch: midiToPitch(pitchToMidi(tone.pitch) - 2) })) };
            }),
          })),
        })),
      })),
    })),
  };
  const text = exportMusicXml(score).text;
  assert.match(text, /<transpose number="1"><diatonic>-1<\/diatonic><chromatic>-2<\/chromatic><\/transpose>/);
  const reparsed = readMusicXml(text);
  assert.deepEqual(simplifyScore(reparsed.score), simplifyScore(score));
});

test("MusicXML export preserves a grand staff and its per-staff clefs", () => {
  const parsed = readMusicXml(grand);
  const reparsed = readMusicXml(exportMusicXml(parsed.score).text);
  assert.equal(reparsed.score.parts[0].staves.length, 2);
  assert.equal(reparsed.score.parts[0].staves[0].measures[0].attributes.clef.sign, "G");
  assert.equal(reparsed.score.parts[0].staves[1].measures[0].attributes.clef.sign, "F");
  assert.deepEqual(simplifyScore(reparsed.score), simplifyScore(parsed.score));
});

test("MusicXML export preserves a mid-measure clef change", () => {
  const parsed = readMusicXml(simple);
  const measure = parsed.score.parts[0].staves[0].measures[0];
  const score = {
    ...parsed.score,
    parts: [{
      ...parsed.score.parts[0],
      staves: [{
        ...parsed.score.parts[0].staves[0],
        measures: [{
          ...measure,
          attributes: { ...measure.attributes, clef: { sign: "G", line: 2 }, clefChanges: [{ position: { numerator: 1, denominator: 2 }, clef: { sign: "F", line: 4 } }] },
        }, ...parsed.score.parts[0].staves[0].measures.slice(1)],
      }],
    }],
  };
  const reparsed = readMusicXml(exportMusicXml(score).text);
  assert.deepEqual(reparsed.score.parts[0].staves[0].measures[0].attributes.clefChanges, [{ position: { numerator: 1, denominator: 2 }, clef: { sign: "F", line: 4 } }]);
});

test("MusicXML export preserves unpitched percussion display pitch, MIDI pitch and notehead", () => {
  const parsed = readMusicXml(drum);
  const reparsed = readMusicXml(exportMusicXml(parsed.score).text);
  const original = parsed.score.parts[0].staves[0].measures.flatMap((measure) => measure.voices.flatMap((voice) => voice.events));
  const roundtripped = reparsed.score.parts[0].staves[0].measures.flatMap((measure) => measure.voices.flatMap((voice) => voice.events));
  assert.equal(roundtripped.length, original.length);
  for (const [index, event] of original.entries()) {
    if (event.kind === "rest") continue;
    assert.deepEqual(roundtripped[index].pitch, event.pitch);
    assert.deepEqual(roundtripped[index].soundingPitch, event.soundingPitch);
    assert.equal(roundtripped[index].notehead, event.notehead);
  }
  assert.deepEqual(simplifyScore(reparsed.score), simplifyScore(parsed.score));
});

test("MIDI export writes notes, tempo, time signature and key signature", () => {
  const parsed = readMusicXml(simple);
  const result = exportMidi(parsed.score);
  assert.ok(result.bytes !== undefined);
  assert.deepEqual(result.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);
  const midi = readMidiFile(result.bytes);
  assert.equal(midi.format, "midi");
  assert.deepEqual(midi.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);
  assert.equal(midi.midi.ticksPerQuarter, 960);
  assert.equal(midi.midi.notes.length, 5);
  assert.deepEqual(midi.midi.notes.map((note) => midiToPitch(note.note).step), ["C", "E", "D", "C", "C"]);
  assert.deepEqual(midi.midi.notes.map((note) => note.startTick), [0, 0, 960, 3840, 3840]);
  assert.equal(midi.midi.tempos[0].microsecondsPerQuarter, 500000);
  assert.deepEqual(midi.midi.timeSignatures[0], { tick: 0, numerator: 4, denominator: 4 });
  assert.deepEqual(midi.midi.keySignatures[0], { tick: 0, fifths: 1, mode: "major" });
});

test("MIDI export routes a part's program, volume and pan", () => {
  const parsed = readMusicXml(simple);
  const score = {
    ...parsed.score,
    instruments: parsed.score.instruments.map((instrument) => ({
      ...instrument,
      midiProgram: 40,
      midiVolume: 0.5,
      midiPan: -0.5,
    })),
  };
  const result = exportMidi(score);
  const midi = readMidiFile(result.bytes);
  assert.equal(midi.midi.programChanges?.[0]?.program, 40);
  const controllers = new Map((midi.midi.controllerChanges ?? []).map((change) => [change.controller, change.value]));
  assert.equal(controllers.get(7), 64);
  assert.equal(controllers.get(10), 32);
});

test("exportScore dispatches JSON, MusicXML and MIDI", () => {
  const parsed = readMusicXml(simple);
  assert.equal(exportScore(parsed.score, "json").data, serializeScore(parsed.score));
  assert.equal(typeof exportScore(parsed.score, "musicxml").data, "string");
  assert.ok(exportScore(parsed.score, "midi").data instanceof Uint8Array);
});

test("an invalid score is reported instead of written", () => {
  const parsed = readMusicXml(simple);
  const invalid = { ...parsed.score, parts: [] };
  const musicxml = exportMusicXml(invalid);
  assert.equal(musicxml.text, undefined);
  assert.ok(musicxml.diagnostics.some((diagnostic) => diagnostic.severity === "error"));
  const midi = exportMidi(invalid);
  assert.equal(midi.bytes, undefined);
  assert.ok(midi.diagnostics.some((diagnostic) => diagnostic.severity === "error"));
  const json = exportScore(invalid, "json");
  assert.equal(json.data, undefined);
  assert.ok(json.diagnostics.some((diagnostic) => diagnostic.severity === "error"));
});

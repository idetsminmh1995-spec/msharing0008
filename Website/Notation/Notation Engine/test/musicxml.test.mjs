import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { engraveScore, exportMusicXml, parseMusicXml, renderScoreSvg, serializeScore, traverseScore, validateScore } from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-1-subset.musicxml", import.meta.url);
const multistaffFixturePath = new URL("./fixtures/phase-1-multistaff.musicxml", import.meta.url);
const multipartFixturePath = new URL("./fixtures/phase-3-multipart.musicxml", import.meta.url);
const repeatFixturePath = new URL("./fixtures/phase-7-repeats.musicxml", import.meta.url);
const lyricFixturePath = new URL("./fixtures/phase-7-lyrics.musicxml", import.meta.url);
const graceFixturePath = new URL("./fixtures/phase-7-grace.musicxml", import.meta.url);
const graceCrossVoiceFixturePath = new URL("./fixtures/phase-7-grace-cross-voice.musicxml", import.meta.url);
const crossBeatBeamFixturePath = new URL("./fixtures/phase-7-cross-beat-beam.musicxml", import.meta.url);
const beamThroughRestFixturePath = new URL("./fixtures/phase-7-beam-through-rest.musicxml", import.meta.url);
const beamThroughMultipleRestsFixturePath = new URL("./fixtures/phase-7-beam-through-multiple-rests.musicxml", import.meta.url);
const tupletBeamFixturePath = new URL("./fixtures/phase-7-tuplet-beam.musicxml", import.meta.url);
const chordSymbolFixturePath = new URL("./fixtures/phase-7-chord-symbols.musicxml", import.meta.url);
const percussionFixturePath = new URL("./fixtures/phase-7-percussion.musicxml", import.meta.url);
const pianoCrossStaffFixturePath = new URL("./fixtures/phase-7-piano-cross-staff.musicxml", import.meta.url);

function codes(result) {
  return result.diagnostics.map((diagnostic) => diagnostic.code);
}

test("routes a shared piano voice across aligned treble and bass staves with exact MusicXML round-trip", async () => {
  const source = await readFile(pianoCrossStaffFixturePath, "utf8");
  const parsed = parseMusicXml(source);
  assert.ok(parsed.document);
  assert.deepEqual(parsed.diagnostics, []);
  const part = parsed.document.parts[0];
  assert.equal(part.name, "Piano");
  assert.equal(part.staves.length, 2);
  const treble = part.staves[0];
  const bass = part.staves[1];
  assert.deepEqual([treble.measures[0].clef, bass.measures[0].clef], [
    { sign: "G", line: 2 },
    { sign: "F", line: 4 },
  ]);
  assert.deepEqual(treble.measures.map(({ number }) => number), bass.measures.map(({ number }) => number));
  const upperEvents = treble.measures[0].voices[0].events;
  const lowerEvents = bass.measures[0].voices[0].events;
  assert.equal(new Set([...upperEvents, ...lowerEvents].map(({ id }) => id)).size, upperEvents.length + lowerEvents.length, "staff-routed events retain distinct source IDs");
  assert.equal(treble.measures[0].voices[0].id.endsWith("-1"), true);
  assert.equal(bass.measures[0].voices[0].id.endsWith("-1"), true);
  assert.deepEqual(upperEvents.map(({ pitch, onsetPosition, beamMarkers }) => ({ pitch, onsetPosition, beamMarkers })), [
    { pitch: { step: "C", alter: 0, octave: 4 }, onsetPosition: { numerator: 0, denominator: 1 }, beamMarkers: [{ number: 1, value: "begin" }, { number: 2, value: "begin" }] },
    { pitch: { step: "E", alter: 0, octave: 4 }, onsetPosition: { numerator: 1, denominator: 8 }, beamMarkers: [{ number: 1, value: "end" }, { number: 2, value: "end" }] },
  ]);
  assert.deepEqual(lowerEvents.map(({ pitch, onsetPosition, beamMarkers, crossStaffFrom }) => ({ pitch, onsetPosition, beamMarkers, crossStaffFrom })), [
    { pitch: { step: "D", alter: 0, octave: 4 }, onsetPosition: { numerator: 1, denominator: 16 }, beamMarkers: [{ number: 1, value: "continue" }, { number: 2, value: "continue" }], crossStaffFrom: 1 },
  ]);
  assert.deepEqual(validateScore(parsed.document), []);

  const exported = exportMusicXml(parsed.document);
  assert.deepEqual(exported.diagnostics, []);
  const roundTrip = parseMusicXml(exported.source);
  assert.ok(roundTrip.document);
  const eventSemantics = (document) => document.parts[0].staves.map((staff) => staff.measures.map((measure) => measure.voices.flatMap((voice) => voice.events.map(({ kind, pitch, onsetPosition, duration, beamMarkers, crossStaffFrom }) => ({ kind, pitch, onsetPosition, duration, beamMarkers, crossStaffFrom })))));
  assert.deepEqual(eventSemantics(roundTrip.document), eventSemantics(parsed.document));
});

test("honors explicit MusicXML beam markers across beat boundaries", async () => {
  const parsed = parseMusicXml(await readFile(crossBeatBeamFixturePath, "utf8"));
  assert.ok(parsed.document);
  assert.deepEqual(parsed.diagnostics, []);
  assert.deepEqual(validateScore(parsed.document), []);
  const events = parsed.document.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events.map(({ onsetPosition }) => onsetPosition), [
    { numerator: 0, denominator: 1 },
    { numerator: 1, denominator: 8 },
    { numerator: 1, denominator: 4 },
    { numerator: 3, denominator: 8 },
  ]);

  const result = engraveScore(parsed.document);
  const beams = result.geometry.staves[0].measures[0].voices[0].beams;
  assert.deepEqual(beams.map(({ eventIds }) => eventIds), [events.map(({ id }) => id)]);
  assert.deepEqual(result.geometry, engraveScore(parsed.document).geometry);
  const svg = renderScoreSvg(result.geometry, { document: parsed.document }).svg;
  assert.equal((svg.match(/data-kind="beam up"/g) ?? []).length, 1);

  const exported = exportMusicXml(parsed.document);
  assert.deepEqual(exported.diagnostics, []);
  const roundTrip = parseMusicXml(exported.source);
  assert.ok(roundTrip.document);
  assert.deepEqual(roundTrip.document.parts[0].staves[0].measures[0].voices[0].events.map(({ beamMarkers }) => beamMarkers), events.map(({ beamMarkers }) => beamMarkers));

  const implicitDocument = structuredClone(parsed.document);
  for (const event of implicitDocument.parts[0].staves[0].measures[0].voices[0].events) delete event.beamMarkers;
  const implicitBeams = engraveScore(implicitDocument).geometry.staves[0].measures[0].voices[0].beams;
  assert.deepEqual(implicitBeams.map(({ eventIds }) => eventIds), [
    events.slice(0, 2).map(({ id }) => id),
    events.slice(2).map(({ id }) => id),
  ]);
});

test("bridges one short rest only when MusicXML explicitly continues the primary beam through it", async () => {
  const parsed = parseMusicXml(await readFile(beamThroughRestFixturePath, "utf8"));
  assert.ok(parsed.document);
  assert.deepEqual(parsed.diagnostics, []);
  assert.deepEqual(validateScore(parsed.document), []);
  const events = parsed.document.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events.map(({ kind, beamMarkers }) => ({ kind, beamMarkers })), [
    { kind: "note", beamMarkers: [{ number: 1, value: "begin" }] },
    { kind: "rest", beamMarkers: [{ number: 1, value: "continue" }] },
    { kind: "note", beamMarkers: [{ number: 1, value: "continue" }] },
    { kind: "note", beamMarkers: [{ number: 1, value: "end" }] },
  ]);
  const invalidMarkers = structuredClone(parsed.document);
  invalidMarkers.parts[0].staves[0].measures[0].voices[0].events[1].beamMarkers[0].number = 0;
  assert.deepEqual(validateScore(invalidMarkers).map(({ code }) => code), ["INVALID_BEAM_MARKER"]);

  const result = engraveScore(parsed.document);
  const voice = result.geometry.staves[0].measures[0].voices[0];
  assert.deepEqual(voice.beams.map(({ eventIds }) => eventIds), [[events[0].id, events[2].id, events[3].id]]);
  assert.deepEqual(result.geometry, engraveScore(parsed.document).geometry);
  assert.equal((renderScoreSvg(result.geometry, { document: parsed.document }).svg.match(/data-kind="beam up"/g) ?? []).length, 1);

  const exported = exportMusicXml(parsed.document);
  assert.deepEqual(exported.diagnostics, []);
  const roundTrip = parseMusicXml(exported.source);
  assert.ok(roundTrip.document);
  assert.deepEqual(roundTrip.document.parts[0].staves[0].measures[0].voices[0].events.map(({ beamMarkers }) => beamMarkers), events.map(({ beamMarkers }) => beamMarkers));

  const implicitDocument = structuredClone(parsed.document);
  for (const event of implicitDocument.parts[0].staves[0].measures[0].voices[0].events) delete event.beamMarkers;
  const implicitBeams = engraveScore(implicitDocument).geometry.staves[0].measures[0].voices[0].beams;
  assert.deepEqual(implicitBeams.map(({ eventIds }) => eventIds), [[events[2].id, events[3].id]]);
});

test("bridges multiple consecutive short rests only when every rest explicitly continues the primary beam", async () => {
  const parsed = parseMusicXml(await readFile(beamThroughMultipleRestsFixturePath, "utf8"));
  assert.ok(parsed.document);
  assert.deepEqual(parsed.diagnostics, []);
  assert.deepEqual(validateScore(parsed.document), []);
  const events = parsed.document.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events.map(({ kind, beamMarkers }) => ({ kind, beamMarkers })), [
    { kind: "note", beamMarkers: [{ number: 1, value: "begin" }] },
    { kind: "rest", beamMarkers: [{ number: 1, value: "continue" }] },
    { kind: "rest", beamMarkers: [{ number: 1, value: "continue" }] },
    { kind: "note", beamMarkers: [{ number: 1, value: "continue" }] },
    { kind: "note", beamMarkers: [{ number: 1, value: "end" }] },
  ]);

  const result = engraveScore(parsed.document);
  const voice = result.geometry.staves[0].measures[0].voices[0];
  assert.deepEqual(voice.beams.map(({ eventIds }) => eventIds), [[events[0].id, events[3].id, events[4].id]]);
  assert.equal(voice.flags.length, 0);
  assert.deepEqual(result.geometry, engraveScore(parsed.document).geometry);
  const firstSvg = renderScoreSvg(result.geometry, { document: parsed.document });
  const secondSvg = renderScoreSvg(result.geometry, { document: parsed.document });
  assert.deepEqual(firstSvg, secondSvg);
  assert.equal((firstSvg.svg.match(/data-kind="beam up"/g) ?? []).length, 1);

  const exported = exportMusicXml(parsed.document);
  assert.deepEqual(exported.diagnostics, []);
  const roundTrip = parseMusicXml(exported.source);
  assert.ok(roundTrip.document);
  assert.deepEqual(roundTrip.document.parts[0].staves[0].measures[0].voices[0].events.map(({ beamMarkers }) => beamMarkers), events.map(({ beamMarkers }) => beamMarkers));

  const missingMarker = structuredClone(parsed.document);
  delete missingMarker.parts[0].staves[0].measures[0].voices[0].events[2].beamMarkers;
  const unbridged = engraveScore(missingMarker).geometry.staves[0].measures[0].voices[0];
  assert.equal(unbridged.beams.some(({ eventIds }) => eventIds.includes(events[0].id)), false);
});

test("groups same-ratio tuplet notes and does not mix a normal short note in the same beat", async () => {
  const parsed = parseMusicXml(await readFile(tupletBeamFixturePath, "utf8"));
  assert.ok(parsed.document);
  assert.deepEqual(parsed.diagnostics, []);
  assert.deepEqual(validateScore(parsed.document), []);
  const events = parsed.document.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events.map(({ onsetPosition, tuplet }) => ({ onsetPosition, tuplet })), [
    { onsetPosition: { numerator: 0, denominator: 1 }, tuplet: { actual: 3, normal: 2 } },
    { onsetPosition: { numerator: 1, denominator: 24 }, tuplet: { actual: 3, normal: 2 } },
    { onsetPosition: { numerator: 1, denominator: 12 }, tuplet: { actual: 3, normal: 2 } },
    { onsetPosition: { numerator: 1, denominator: 8 }, tuplet: undefined },
  ]);

  const result = engraveScore(parsed.document);
  const voice = result.geometry.staves[0].measures[0].voices[0];
  assert.deepEqual(voice.beams.map(({ eventIds }) => eventIds), [[events[0].id, events[1].id, events[2].id]]);
  assert.deepEqual(voice.flags.map(({ eventId }) => eventId), [events[3].id]);
  assert.deepEqual(result.geometry, engraveScore(parsed.document).geometry);
  const firstSvg = renderScoreSvg(result.geometry, { document: parsed.document });
  const secondSvg = renderScoreSvg(result.geometry, { document: parsed.document });
  assert.deepEqual(firstSvg, secondSvg);
  assert.equal((firstSvg.svg.match(/data-kind="beam up"/g) ?? []).length, 1);

  const exported = exportMusicXml(parsed.document);
  assert.deepEqual(exported.diagnostics, []);
  const roundTrip = parseMusicXml(exported.source);
  assert.ok(roundTrip.document);
  assert.deepEqual(roundTrip.document.parts[0].staves[0].measures[0].voices[0].events.map(({ tuplet }) => tuplet), events.map(({ tuplet }) => tuplet));
});

test("retains an owned unpitched percussion subset through MusicXML round-trip with explicit engraving limits", async () => {
  const source = await readFile(percussionFixturePath, "utf8");
  const parsed = parseMusicXml(source);
  assert.ok(parsed.document);
  assert.deepEqual(parsed.diagnostics, []);
  assert.deepEqual(parsed.document.parts[0].instrumentDeclarations, [{ id: "P1-snare", name: "Snare" }]);
  assert.equal(parsed.document.parts[0].staves[0].measures[0].keySignature.mode, "none");
  const events = parsed.document.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events.map(({ kind, displayStep, displayOctave, instrumentId, articulations }) => ({ kind, displayStep, displayOctave, instrumentId, articulations })), [
    { kind: "unpitched", displayStep: "C", displayOctave: 5, instrumentId: "P1-snare", articulations: ["staccato"] },
    { kind: "unpitched", displayStep: "E", displayOctave: 5, instrumentId: "P1-snare", articulations: undefined },
  ]);
  assert.deepEqual(validateScore(parsed.document), []);
  const exported = exportMusicXml(parsed.document);
  assert.match(exported.source, /<score-instrument id="P1-snare"><instrument-name>Snare<\/instrument-name><\/score-instrument>/);
  assert.match(exported.source, /<unpitched><display-step>C<\/display-step><display-octave>5<\/display-octave><\/unpitched>/);
  assert.match(exported.source, /<instrument id="P1-snare"\/>/);
  const roundTrip = parseMusicXml(exported.source);
  assert.deepEqual(codes(roundTrip), []);
  assert.deepEqual(roundTrip.document.parts[0].staves[0].measures[0].voices[0].events, events);
  assert.match(exported.source, /<key><fifths>0<\/fifths><mode>none<\/mode><\/key>/);
  const geometry = engraveScore(parsed.document);
  assert.equal(geometry.diagnostics.some(({ code }) => code === "GEOMETRY_UNPITCHED_NOTE_NOT_ENGRAVED"), false);
  const measureGeometry = geometry.geometry.staves[0].measures[0];
  const voiceGeometry = measureGeometry.voices[0];
  assert.deepEqual(voiceGeometry.noteheads.map(({ eventId, pitch, unpitched, instrumentId }) => ({ eventId, pitch, unpitched, instrumentId })), [
    { eventId: events[0].id, pitch: { step: "C", alter: 0, octave: 5 }, unpitched: true, instrumentId: "P1-snare" },
    { eventId: events[1].id, pitch: { step: "E", alter: 0, octave: 5 }, unpitched: true, instrumentId: "P1-snare" },
  ]);
  assert.equal(voiceGeometry.stems.length, 2);
  assert.equal(voiceGeometry.beams.length, 1);
  assert.ok(measureGeometry.marks.some(({ kind, value, eventId }) => kind === "articulation" && value === "staccato" && eventId === events[0].id));
  const svg = renderScoreSvg(geometry.geometry, { document: parsed.document }).svg;
  assert.match(svg, /data-instrument-id="P1-snare"/);
  assert.match(svg, /data-kind="unpitched note C5"/);
  assert.match(svg, /data-glyph-id="unpitchedPercussionClef1"/);
  assert.doesNotMatch(svg, /SVG_MISSING_GLYPH/);

  const hiHatDocument = structuredClone(parsed.document);
  hiHatDocument.parts[0].instrumentDeclarations[0].id = "P1-hihat";
  hiHatDocument.parts[0].instrumentDeclarations[0].name = "Closed Hi-Hat";
  for (const event of hiHatDocument.parts[0].staves[0].measures[0].voices[0].events) event.instrumentId = "P1-hihat";
  hiHatDocument.parts[0].staves[0].measures[0].voices[0].events[0].onsetPosition = { numerator: 0, denominator: 1 };
  hiHatDocument.parts[0].staves[0].measures[0].voices[0].events[1].onsetPosition = { numerator: 0, denominator: 1 };
  const hiHatGeometry = engraveScore(hiHatDocument);
  const hiHatVoice = hiHatGeometry.geometry.staves[0].measures[0].voices[0];
  assert.deepEqual(hiHatVoice.noteheads.map(({ noteheadShape, staffPosition }) => ({ noteheadShape, staffPosition })), [
    { noteheadShape: "x", staffPosition: 8 },
    { noteheadShape: "x", staffPosition: 8 },
  ]);
  assert.notEqual(hiHatVoice.noteheads[0].center.y, hiHatVoice.noteheads[1].center.y);
  assert.equal(hiHatGeometry.diagnostics.some(({ code }) => code === "GEOMETRY_COLLISION"), false);
  const hiHatSvg = renderScoreSvg(hiHatGeometry.geometry, { document: hiHatDocument }).svg;
  assert.match(hiHatSvg, /data-glyph-id="noteheadXBlack"/);

  const unmappedSource = source.replaceAll("P1-snare", "P1-cabasa").replaceAll("<instrument-name>Snare</instrument-name>", "<instrument-name>Cabasa</instrument-name>");
  const unmapped = parseMusicXml(unmappedSource);
  assert.ok(unmapped.document);
  const mappingDiagnostics = unmapped.diagnostics.filter(({ code }) => code === "UNSUPPORTED_PERCUSSION_INSTRUMENT_MAPPING");
  assert.equal(mappingDiagnostics.length, 2, "each declared-but-unmapped event has a source-located warning");
  assert.deepEqual(mappingDiagnostics.map(({ line }) => line), [11, 12]);
  assert.ok(mappingDiagnostics.every(({ severity, column }) => severity === "warning" && column > 0));
  const unmappedHeads = engraveScore(unmapped.document).geometry.staves[0].measures[0].voices[0].noteheads;
  assert.deepEqual(unmappedHeads.map(({ pitch, noteheadShape }) => ({ step: pitch.step, noteheadShape })), [
    { step: "C", noteheadShape: undefined },
    { step: "E", noteheadShape: undefined },
  ]);
  assert.equal(Math.abs(unmappedHeads[1].staffPosition - unmappedHeads[0].staffPosition), 2, "unmapped notes follow their distinct MusicXML display pitches");

  const unknownReference = parseMusicXml(source.replace('<instrument id="P1-snare"/>', '<instrument id="P1-unknown"/>'));
  const unknownDiagnostic = unknownReference.diagnostics.find(({ code }) => code === "UNKNOWN_PERCUSSION_INSTRUMENT_REFERENCE");
  assert.ok(unknownDiagnostic);
  assert.equal(unknownReference.diagnostics.some(({ code }) => code === "UNSUPPORTED_PERCUSSION_INSTRUMENT_MAPPING"), false, "an undeclared identity is diagnosed once as an unknown reference");
  assert.equal(unknownDiagnostic.severity, "warning");
  assert.equal(unknownDiagnostic.line, 11);
  assert.ok(unknownDiagnostic.column > 0);
  assert.equal(unknownReference.document.parts[0].staves[0].measures[0].voices[0].events[0].instrumentId, "P1-unknown", "unsupported identity is retained while diagnosed");
  assert.ok(validateScore(unknownReference.document).some(({ code }) => code === "UNDECLARED_PERCUSSION_INSTRUMENT_ID"));
  assert.ok(exportMusicXml(unknownReference.document).diagnostics.some(({ code }) => code === "EXPORT_UNDECLARED_PERCUSSION_INSTRUMENT_ID"));

  const missingReference = parseMusicXml(source.replace('<instrument id="P1-snare"/>', ""));
  const missingDiagnostic = missingReference.diagnostics.find(({ code }) => code === "MISSING_PERCUSSION_INSTRUMENT_REFERENCE");
  assert.ok(missingDiagnostic);
  assert.equal(missingDiagnostic.line, 11);

  const invalid = structuredClone(parsed.document);
  invalid.parts[0].staves[0].measures[0].voices[0].events[0].displayStep = "H";
  assert.ok(validateScore(invalid).some(({ code }) => code === "INVALID_UNPITCHED_DISPLAY_STEP"));
  const missingDisplay = parseMusicXml(`<score-partwise><part id="P1"><measure><note><unpitched><display-step>C</display-step></unpitched><duration>1</duration></note></measure></part></score-partwise>`);
  assert.ok(codes(missingDisplay).includes("MISSING_UNPITCHED_DISPLAY_OCTAVE"));
});

function withoutIds(value) {
  if (Array.isArray(value)) return value.map(withoutIds);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).filter(([key]) => key !== "id").map(([key, item]) => [key, withoutIds(item)]));
  }
  return value;
}

test("round-trips supported chord-symbol semantics and renders deterministic geometry", async () => {
  const source = await readFile(chordSymbolFixturePath, "utf8");
  const parsed = parseMusicXml(source);
  assert.deepEqual(parsed.diagnostics, []);
  assert.ok(parsed.document);
  const measure = parsed.document.parts[0].staves[0].measures[0];
  assert.deepEqual(measure.chordSymbols, [{
    id: "part-1-measure-1-harmony-1",
    onsetPosition: { numerator: 1, denominator: 8 },
    staffNumber: 1,
    root: { step: "C", alter: 0 },
    quality: "major-seventh",
    alterations: [{ degree: 9, alter: -1 }],
    bass: { step: "E", alter: -1 },
  }]);
  assert.deepEqual(validateScore(parsed.document), []);
  const exported = exportMusicXml(parsed.document);
  assert.deepEqual(exported.diagnostics, []);
  assert.match(exported.source, /<kind>major-seventh<\/kind>/);
  assert.match(exported.source, /<offset>4<\/offset>/);
  const reparsed = parseMusicXml(exported.source);
  assert.deepEqual(reparsed.diagnostics, []);
  assert.deepEqual(reparsed.document.parts[0].staves[0].measures[0].chordSymbols, measure.chordSymbols);
  const geometry = engraveScore(parsed.document).geometry;
  assert.deepEqual(geometry, engraveScore(reparsed.document).geometry);
  const mark = geometry.staves[0].measures[0].marks.find(({ kind }) => kind === "chord-symbol");
  assert.equal(mark.value, "CΔ7♭9/E♭");
  const svg = renderScoreSvg(geometry, { document: parsed.document }).svg;
  assert.match(svg, /CΔ7♭9\/E♭/);
  const invalid = structuredClone(parsed.document);
  invalid.parts[0].staves[0].measures[0].chordSymbols[0].alterations[0].degree = 14;
  assert.ok(validateScore(invalid).some(({ code }) => code === "INVALID_CHORD_SYMBOL_ALTERATION"));
});

test("round-trips repeat barlines and first-ending boundaries with semantic validation", async () => {
  const source = await readFile(repeatFixturePath, "utf8");
  const parsed = parseMusicXml(source);
  assert.ok(parsed.document);
  assert.deepEqual(validateScore(parsed.document), []);
  const measure1 = parsed.document.parts[0].staves[0].measures[0];
  const measure2 = parsed.document.parts[0].staves[0].measures[1];
  assert.deepEqual(measure1.barlines, [
    { location: "left", repeat: { direction: "forward" } },
    { location: "right", ending: { number: "1", type: "start" } },
  ]);
  assert.deepEqual(measure2.barlines, [
    { location: "left", ending: { number: "1", type: "stop" } },
    { location: "right", repeat: { direction: "backward", times: 2 } },
  ]);
  const exported = exportMusicXml(parsed.document);
  const reparsed = parseMusicXml(exported.source);
  assert.deepEqual(reparsed.document.parts[0].staves[0].measures.map(({ barlines }) => barlines), [measure1.barlines, measure2.barlines]);

  const invalid = structuredClone(parsed.document);
  invalid.parts[0].staves[0].measures[0].barlines[0].repeat.times = 1;
  invalid.parts[0].staves[0].measures[0].barlines[1].ending.type = "stop";
  const validationCodes = validateScore(invalid).map(({ code }) => code);
  assert.ok(validationCodes.includes("INVALID_REPEAT_TIMES"));
  assert.ok(validationCodes.includes("ENDING_WITHOUT_START"));
});

test("round-trips visual segno/coda marks and retains named D.S. playback controls", () => {
  const source = `<score-partwise><part id="P1"><measure><direction><direction-type><segno/></direction-type><sound segno="segno"/></direction><direction><direction-type><coda/></direction-type><sound dalsegno="segno"/></direction></measure></part></score-partwise>`;
  const result = parseMusicXml(source);
  assert.ok(result.document);
  assert.deepEqual(result.document.parts[0].staves[0].measures[0].directions.map(({ kind, value }) => ({ kind, value })), [
    { kind: "navigation", value: "segno" },
    { kind: "navigation", value: "coda" },
  ]);
  assert.ok(!codes(result).includes("UNSUPPORTED_NAVIGATION_CONTROL"));
  assert.deepEqual(result.document.parts[0].staves[0].measures[0].navigationControls, [{ kind: "dal-segno", targetId: "segno" }]);
  assert.equal(result.document.parts[0].staves[0].measures[0].directions[0].targetId, "segno");
  assert.deepEqual(validateScore(result.document), []);
  const roundTrip = parseMusicXml(exportMusicXml(result.document).source);
  assert.deepEqual(roundTrip.document.parts[0].staves[0].measures[0].directions.map(({ kind, value }) => ({ kind, value })), [
    { kind: "navigation", value: "segno" },
    { kind: "navigation", value: "coda" },
  ]);
  assert.deepEqual(roundTrip.document.parts[0].staves[0].measures[0].navigationControls, [{ kind: "dal-segno", targetId: "segno" }]);
  assert.deepEqual(traverseScore(roundTrip.document).parts[0].visits.map(({ measureNumber }) => measureNumber), [1, 1]);
  const geometryResult = engraveScore(result.document);
  assert.deepEqual(geometryResult.diagnostics, []);
  const svg = renderScoreSvg(geometryResult.geometry, { document: result.document }).svg;
  assert.match(svg, /data-glyph-id="segno"/);
  assert.match(svg, /data-glyph-id="coda"/);
});

test("round-trips lyric verses, syllables, elision, and extensions with deterministic engraving", async () => {
  const source = await readFile(lyricFixturePath, "utf8");
  const parsed = parseMusicXml(source);
  assert.ok(parsed.document);
  assert.deepEqual(validateScore(parsed.document), []);
  const events = parsed.document.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events[0].lyricSyllables, [
    { verse: "1", text: "hel", syllabic: "begin" },
    { verse: "2", text: "hi", syllabic: "single" },
  ]);
  assert.deepEqual(events[1].lyricSyllables, [
    { verse: "1", text: "lo", syllabic: "end", elision: "‿" },
    { verse: "2", text: "there", extend: "start" },
  ]);
  const roundTrip = parseMusicXml(exportMusicXml(parsed.document).source);
  assert.deepEqual(roundTrip.document.parts[0].staves[0].measures[0].voices[0].events.map(({ lyricSyllables }) => lyricSyllables), events.map(({ lyricSyllables }) => lyricSyllables));
  const geometry = engraveScore(parsed.document).geometry;
  assert.deepEqual(geometry, engraveScore(roundTrip.document).geometry);
  const lyrics = geometry.staves[0].measures[0].marks.filter(({ kind }) => kind === "lyric");
  assert.equal(lyrics.length, 4);
  assert.deepEqual(lyrics.map(({ verse, value }) => ({ verse, value })), [
    { verse: "1", value: "hel" },
    { verse: "2", value: "hi" },
    { verse: "1", value: "lo‿" },
    { verse: "2", value: "there ‾" },
  ]);
  const hyphens = geometry.staves[0].measures[0].marks.filter(({ kind }) => kind === "lyric-hyphen");
  assert.equal(hyphens.length, 1);
  assert.equal(hyphens[0].value, "-");
  const firstSyllable = lyrics.find(({ eventId, verse }) => eventId === events[0].id && verse === "1");
  const nextSyllable = lyrics.find(({ eventId, verse }) => eventId === events[1].id && verse === "1");
  assert.ok(hyphens[0].bounds.x >= firstSyllable.bounds.x + firstSyllable.bounds.width);
  assert.ok(hyphens[0].bounds.x + hyphens[0].bounds.width <= nextSyllable.bounds.x);
  assert.ok(lyrics.find(({ verse }) => verse === "2").anchor.y > lyrics.find(({ verse }) => verse === "1").anchor.y);
  const svg = renderScoreSvg(geometry, { document: parsed.document }).svg;
  assert.match(svg, /data-verse="1"/);
  assert.match(svg, /data-verse="2"/);
  assert.match(svg, /hel/);
  assert.match(svg, /data-kind="lyric-hyphen"/);
  assert.match(svg, /aria-label="lyric syllable separator"/);
  assert.match(svg, /there ‾/);

  const invalid = structuredClone(parsed.document);
  invalid.parts[0].staves[0].measures[0].voices[0].events[0].lyricSyllables[0].syllabic = "invalid";
  assert.ok(validateScore(invalid).some(({ code }) => code === "INVALID_LYRIC_SYLLABIC"));
  const unsupportedAttribute = parseMusicXml(`<score-partwise><part id="P1"><measure><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><lyric number="1" placement="above"><text>la</text></lyric></note></measure></part></score-partwise>`);
  assert.ok(codes(unsupportedAttribute).includes("UNSUPPORTED_LYRIC_ATTRIBUTE"));
});

test("attaches ordered grace notes, retains timing-steal semantics, and engraves their geometry", async () => {
  const source = await readFile(graceFixturePath, "utf8");
  const parsed = parseMusicXml(source);
  assert.ok(parsed.document);
  assert.equal(codes(parsed).includes("UNSUPPORTED_GRACE_TIMING_ATTRIBUTE"), false);
  const events = parsed.document.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events.length, 2);
  assert.deepEqual(events[0].graceNotes, [
    { pitch: { step: "A", alter: 0, octave: 4 }, slash: true, stealTimeFollowing: 5 },
    { pitch: { step: "B", alter: 0, octave: 4 }, slash: false, stealTimePrevious: 10, makeTime: { numerator: 1, denominator: 4 } },
  ]);
  assert.deepEqual(events.map(({ onsetPosition }) => onsetPosition), [
    { numerator: 0, denominator: 1 },
    { numerator: 1, denominator: 4 },
  ]);
  assert.deepEqual(validateScore(parsed.document), []);
  const exported = exportMusicXml(parsed.document);
  assert.match(exported.source, /steal-time-following="5"/);
  assert.match(exported.source, /steal-time-previous="10"/);
  assert.match(exported.source, /make-time="4"/);
  const roundTrip = parseMusicXml(exported.source);
  assert.deepEqual(roundTrip.document.parts[0].staves[0].measures[0].voices[0].events.map(({ graceNotes }) => graceNotes), events.map(({ graceNotes }) => graceNotes));
  const geometry = engraveScore(parsed.document);
  assert.equal(geometry.diagnostics.some(({ code }) => code === "GEOMETRY_GRACE_NOTES_NOT_ENGRAVED"), false);
  const voice = geometry.geometry.staves[0].measures[0].voices[0];
  const graceHeads = voice.noteheads.filter(({ grace }) => grace === true);
  const principal = voice.noteheads.find(({ eventId, grace }) => eventId === events[0].id && grace !== true);
  assert.deepEqual(graceHeads.map(({ pitch, graceSlash }) => ({ pitch, graceSlash })), [
    { pitch: { step: "A", alter: 0, octave: 4 }, graceSlash: true },
    { pitch: { step: "B", alter: 0, octave: 4 }, graceSlash: false },
  ]);
  assert.ok(principal);
  assert.ok(graceHeads.every(({ center, bounds }) => center.x < principal.center.x && bounds.width < principal.bounds.width));
  assert.ok(graceHeads[0].bounds.x + graceHeads[0].bounds.width <= graceHeads[1].bounds.x);
  assert.equal(voice.stems.filter(({ sourceId }) => sourceId.includes("-grace-")).length, 2);
  assert.equal(voice.flags.filter(({ sourceId }) => sourceId.includes("-grace-")).length, 2);
  assert.deepEqual(events.map(({ onsetPosition }) => onsetPosition), [{ numerator: 0, denominator: 1 }, { numerator: 1, denominator: 4 }]);
  const svg = renderScoreSvg(geometry.geometry, { document: parsed.document }).svg;
  assert.match(svg, /data-kind="grace note A4"/);
  assert.match(svg, /data-glyph-id="graceNoteSlashStemUp"/);
});

test("moves grace-note groups clear of direction marks and their principal note", async () => {
  const parsed = parseMusicXml(await readFile(graceFixturePath, "utf8"));
  assert.ok(parsed.document);
  const document = structuredClone(parsed.document);
  const measure = document.parts[0].staves[0].measures[0];
  measure.directions = [{ id: "grace-spacing-mark", kind: "text", value: "rit.", placement: "above" }];
  const first = engraveScore(document);
  const second = engraveScore(document);
  assert.deepEqual(first.geometry, second.geometry);
  assert.deepEqual(first.diagnostics, second.diagnostics);

  const geometry = first.geometry.staves[0].measures[0];
  const voice = geometry.voices[0];
  const graceHeads = voice.noteheads.filter(({ grace }) => grace === true);
  const principal = voice.noteheads.find(({ eventId, grace }) => eventId === measure.voices[0].events[0].id && grace !== true);
  const mark = geometry.marks.find(({ sourceId }) => sourceId === "grace-spacing-mark");
  assert.ok(principal);
  assert.ok(mark);
  const overlaps = (left, right) => left.x < right.x + right.width && left.x + left.width > right.x &&
    left.y < right.y + right.height && left.y + left.height > right.y;
  assert.ok(graceHeads.every((head) => !overlaps(head.bounds, principal.bounds)));
  assert.ok(graceHeads.every((head) => !overlaps(head.bounds, mark.bounds)));
  assert.equal(first.diagnostics.some(({ code }) => code === "GEOMETRY_GRACE_PLACEMENT_UNRESOLVED"), false);
});

test("retains complete geometry bounds and deterministic warning for bounded leading grace overflow", async () => {
  const parsed = parseMusicXml(await readFile(graceFixturePath, "utf8"));
  assert.ok(parsed.document);
  const first = engraveScore(parsed.document);
  const second = engraveScore(parsed.document);
  const firstMeasure = first.geometry.staves[0].measures[0];
  const secondMeasure = second.geometry.staves[0].measures[0];
  const graceHeads = firstMeasure.voices.flatMap((voice) => voice.noteheads.filter(({ grace }) => grace === true));
  assert.ok(graceHeads.length > 0);
  assert.ok(Math.min(...graceHeads.map(({ bounds }) => bounds.x)) < firstMeasure.staff.bounds.x);
  assert.ok(firstMeasure.bounds.x <= Math.min(...graceHeads.map(({ bounds }) => bounds.x)));
  assert.ok(firstMeasure.bounds.x + firstMeasure.bounds.width >= Math.max(...graceHeads.map(({ bounds }) => bounds.x + bounds.width)));
  const warnings = first.diagnostics.filter(({ code }) => code === "GEOMETRY_GRACE_BOUNDARY_OVERFLOW");
  assert.ok(warnings.length > 0);
  assert.ok(warnings.every(({ severity, message }) => severity === "warning" && message.includes("complete group")));
  assert.deepEqual(warnings, second.diagnostics.filter(({ code }) => code === "GEOMETRY_GRACE_BOUNDARY_OVERFLOW"));
  assert.deepEqual(firstMeasure, secondMeasure);
});

test("shifts grace-note groups clear of preceding same-voice geometry", async () => {
  const parsed = parseMusicXml(await readFile(graceFixturePath, "utf8"));
  assert.ok(parsed.document);
  const document = structuredClone(parsed.document);
  const measure = document.parts[0].staves[0].measures[0];
  const voice = measure.voices[0];
  const [principalWithGrace, following] = voice.events;
  assert.ok(principalWithGrace && following);
  const preceding = { ...following, id: "preceding-event", onsetPosition: { numerator: 1, denominator: 8 }, pitch: { step: "B", alter: 0, octave: 4 } };
  const principal = { ...principalWithGrace, onsetPosition: { numerator: 1, denominator: 4 } };
  const testMeasure = { ...measure, voices: [{ ...voice, events: [preceding, principal] }] };
  const testDocument = { ...document, parts: [{ ...document.parts[0], staves: [{ ...document.parts[0].staves[0], measures: [testMeasure] }] }] };
  const geometry = engraveScore(testDocument, { measureWidth: 120 });
  const voiceGeometry = geometry.geometry.staves[0].measures[0].voices[0];
  const grace = voiceGeometry.noteheads.filter(({ grace: isGrace }) => isGrace);
  const baselineMeasure = { ...testMeasure, voices: [{ ...voice, events: [principal] }] };
  const baselineDocument = { ...document, parts: [{ ...document.parts[0], staves: [{ ...document.parts[0].staves[0], measures: [baselineMeasure] }] }] };
  const baselineGrace = engraveScore(baselineDocument, { measureWidth: 120 }).geometry.staves[0].measures[0].voices[0].noteheads.filter(({ grace: isGrace }) => isGrace);
  const previousHead = voiceGeometry.noteheads.find(({ eventId }) => eventId === "preceding-event");
  assert.ok(previousHead);
  assert.ok(grace.every((head, index) => head.center.x < baselineGrace[index].center.x));
  assert.ok(grace.every((head) => !((head.bounds.x < previousHead.bounds.x + previousHead.bounds.width && head.bounds.x + head.bounds.width > previousHead.bounds.x) && (head.bounds.y < previousHead.bounds.y + previousHead.bounds.height && head.bounds.y + head.bounds.height > previousHead.bounds.y))));
  assert.equal(geometry.diagnostics.some(({ code }) => code === "GEOMETRY_GRACE_SPACING_UNRESOLVED"), false);
});

test("separates simultaneous grace-note groups across voices deterministically", async () => {
  const parsed = parseMusicXml(await readFile(graceCrossVoiceFixturePath, "utf8"));
  assert.ok(parsed.document);
  assert.deepEqual(parsed.diagnostics, []);
  assert.deepEqual(validateScore(parsed.document), []);
  const result = engraveScore(parsed.document);
  assert.deepEqual(result.geometry, engraveScore(parsed.document).geometry);
  const voices = result.geometry.staves[0].measures[0].voices;
  assert.equal(voices.length, 2);
  const groups = voices.map((voice) => voice.noteheads.filter(({ grace }) => grace === true));
  assert.deepEqual(groups.map((group) => group.length), [2, 2]);
  const overlaps = (left, right) => left.bounds.x < right.bounds.x + right.bounds.width &&
    left.bounds.x + left.bounds.width > right.bounds.x &&
    left.bounds.y < right.bounds.y + right.bounds.height &&
    left.bounds.y + left.bounds.height > right.bounds.y;
  for (const left of groups[0]) for (const right of groups[1]) assert.equal(overlaps(left, right), false);
  assert.equal(result.diagnostics.some(({ code }) => code === "GEOMETRY_GRACE_CROSS_VOICE_UNRESOLVED"), false);
  assert.equal(result.diagnostics.some(({ code }) => code === "GEOMETRY_GRACE_COLLISION"), false);
  const svg = renderScoreSvg(result.geometry, { document: parsed.document }).svg;
  assert.equal((svg.match(/grace note A4/g) ?? []).length, 4);
});

test("reports deterministic unresolved diagnostics when cross-voice grace spacing cannot fit", async () => {
  const parsed = parseMusicXml(await readFile(graceCrossVoiceFixturePath, "utf8"));
  assert.ok(parsed.document);
  const first = engraveScore(parsed.document, { measureWidth: 30 });
  const second = engraveScore(parsed.document, { measureWidth: 30 });
  const unresolved = first.diagnostics.filter(({ code }) => code === "GEOMETRY_GRACE_CROSS_VOICE_UNRESOLVED");
  assert.ok(unresolved.length > 0);
  assert.ok(unresolved.every(({ severity, message }) => severity === "warning" && message.includes("Grace-note group on event") && message.includes("bounded spacing adjustment")));
  assert.deepEqual(unresolved, second.diagnostics.filter(({ code }) => code === "GEOMETRY_GRACE_CROSS_VOICE_UNRESOLVED"));
  assert.deepEqual(first.geometry, second.geometry);
});

test("validates grace timing percentages while keeping them outside principal score timing", async () => {
  const parsed = parseMusicXml(await readFile(graceFixturePath, "utf8"));
  assert.ok(parsed.document);
  const invalid = structuredClone(parsed.document);
  invalid.parts[0].staves[0].measures[0].voices[0].events[0].graceNotes[0].stealTimeFollowing = 101;
  assert.ok(validateScore(invalid).some(({ code }) => code === "INVALID_GRACE_STEAL_PERCENTAGE"));
  assert.deepEqual(parsed.document.parts[0].staves[0].measures[0].voices[0].events.map(({ onsetPosition }) => onsetPosition), [
    { numerator: 0, denominator: 1 },
    { numerator: 1, denominator: 4 },
  ]);
});

test("parses the owned MusicXML subset deterministically", async () => {
  const source = await readFile(fixturePath, "utf8");
  const first = parseMusicXml(source);
  const second = parseMusicXml(source);
  assert.deepEqual(first, second);
  assert.equal(first.document?.title, "Subset Fixture");
  assert.equal(first.document?.parts[0]?.name, "Demo Part");
  assert.equal(first.document?.parts[0]?.staves[0]?.measures[0]?.tempo?.beatsPerMinute, 96);
  assert.deepEqual(first.document?.parts[0]?.staves[0]?.measures[0]?.directions?.map(({ kind, value }) => ({ kind, value })), [
    { kind: "tempo", value: "96" },
    { kind: "dynamic", value: "mf" },
    { kind: "text", value: "dolce" },
  ]);
  const events = first.document?.parts[0]?.staves[0]?.measures[0]?.voices[0]?.events ?? [];
  assert.equal(events.length, 3);
  assert.equal(events[0]?.kind, "chord");
  assert.equal(events[0]?.pitches.length, 2);
  assert.equal(events[0]?.duration.numerator, 1);
  assert.equal(events[0]?.duration.denominator, 4);
  assert.equal(events[0]?.onset, 0);
  assert.equal(events[1]?.kind, "rest");
  assert.equal(events[1]?.onset, 0.25);
  assert.deepEqual(events[1]?.onsetPosition, { numerator: 1, denominator: 4 });
  assert.equal(events[2]?.kind, "note");
  assert.equal(events[2]?.onset, 0.5);
  assert.deepEqual(events[2]?.onsetPosition, { numerator: 1, denominator: 2 });
  assert.equal(events[2]?.pitch.alter, -1);
  assert.equal(events[2]?.tieStop, true);
  assert.deepEqual(events[0]?.articulations, ["staccato"]);
  assert.deepEqual(events[0]?.lyrics, ["Do"]);
  assert.deepEqual(codes(first), []);
  assert.equal(serializeScore(first.document), serializeScore(second.document));
});

test("uses deterministic defaults when optional attributes are absent", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><note><rest/><duration>1</duration></note></measure></part></score-partwise>`);
  assert.equal(result.document?.parts[0]?.staves[0]?.measures[0]?.meter.beats, 4);
  assert.equal(result.document?.parts[0]?.staves[0]?.measures[0]?.clef.sign, "G");
  assert.deepEqual(codes(result), []);
});

test("preserves exact rational positions for non-binary MusicXML divisions", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><attributes><divisions>3</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration></note><note><rest/><duration>2</duration></note></measure></part></score-partwise>`);
  assert.deepEqual(result.diagnostics, []);
  const events = result.document?.parts[0]?.staves[0]?.measures[0]?.voices[0]?.events ?? [];
  assert.deepEqual(events.map((event) => event.onsetPosition), [
    { numerator: 0, denominator: 1 },
    { numerator: 1, denominator: 12 },
  ]);
  assert.deepEqual(events.map((event) => event.onset), [0, 1 / 12]);
});

test("applies a tuplet ratio to effective cursor timing", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><notations><tuplet type="start"><tuplet-actual><tuplet-number>3</tuplet-number></tuplet-actual><tuplet-normal><tuplet-number>2</tuplet-number></tuplet-normal></tuplet></notations></note><note><rest/><duration>1</duration></note></measure></part></score-partwise>`);
  assert.deepEqual(result.diagnostics, []);
  const events = result.document?.parts[0]?.staves[0]?.measures[0]?.voices[0]?.events ?? [];
  assert.deepEqual(events[0]?.tuplet, { actual: 3, normal: 2 });
  assert.deepEqual(events.map((event) => event.onsetPosition), [
    { numerator: 0, denominator: 1 },
    { numerator: 1, denominator: 24 },
  ]);
});

test("recovers from malformed tuplet metadata with a stable diagnostic", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><notations><tuplet type="start"><tuplet-actual><tuplet-number>0</tuplet-number></tuplet-actual></tuplet></notations></note></measure></part></score-partwise>`);
  assert.ok(result.document);
  assert.ok(codes(result).includes("INVALID_TUPLET_RATIO"));
  assert.equal(result.document.parts[0].staves[0].measures[0].voices[0].events[0]?.tuplet, undefined);
});

test("bounds malformed backup and forward cursor shifts without dropping notes", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><attributes><divisions>4</divisions></attributes><backup><duration>1</duration></backup><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration></note><forward><duration>20</duration></forward><note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration></note></measure></part></score-partwise>`);
  assert.ok(result.document);
  assert.ok(codes(result).includes("NEGATIVE_TIME_CURSOR"));
  assert.ok(codes(result).includes("TIME_CURSOR_EXCEEDS_MEASURE"));
  const events = result.document.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events.length, 2);
  assert.deepEqual(events.map((event) => event.onsetPosition), [
    { numerator: 0, denominator: 1 },
    { numerator: 1, denominator: 1 },
  ]);
});

test("reports invalid time-shift duration without throwing", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><forward><duration>0</duration></forward><note><rest/><duration>1</duration></note></measure></part></score-partwise>`);
  assert.ok(result.document);
  assert.ok(codes(result).includes("INVALID_TIME_SHIFT"));
  assert.equal(result.document.parts[0].staves[0].measures[0].voices[0].events.length, 1);
});

test("constructs multiple staves and recovers backup/forward timing", async () => {
  const source = await readFile(multistaffFixturePath, "utf8");
  const result = parseMusicXml(source);
  assert.deepEqual(codes(result), ["TIME_CURSOR_EXCEEDS_MEASURE"]);
  assert.equal(result.document?.parts[0]?.staves.length, 2);
  assert.equal(result.document?.parts[0]?.staves[0]?.measures[0]?.voices.length, 2);
  assert.equal(result.document?.parts[0]?.staves[0]?.measures[0]?.voices[0]?.events.length, 1);
  assert.equal(result.document?.parts[0]?.staves[0]?.measures[0]?.voices[1]?.events.length, 2);
  assert.equal(result.document?.parts[0]?.staves[1]?.measures[0]?.voices[0]?.events.length, 1);
});

test("reports invalid roots and malformed XML with stable source locations", () => {
  const unsupported = parseMusicXml("\n<score-timewise></score-timewise>");
  assert.equal(unsupported.document, null);
  assert.equal(unsupported.diagnostics[0]?.code, "UNSUPPORTED_MUSICXML_ROOT");
  assert.deepEqual(unsupported.diagnostics[0] && { line: unsupported.diagnostics[0].line, column: unsupported.diagnostics[0].column }, { line: 2, column: 1 });

  const malformed = parseMusicXml("<score-partwise>\n  <part>\n</score-partwise>");
  assert.equal(malformed.document, null);
  assert.equal(malformed.diagnostics[0]?.code, "MALFORMED_XML");
  assert.equal(malformed.diagnostics[0]?.line, 3);
});

test("rejects MusicXML beyond the configured UTF-8 input-byte limit", () => {
  const result = parseMusicXml("<a>é</a>", { maxInputBytes: 8 });
  assert.equal(result.document, null);
  assert.equal(result.diagnostics[0]?.code, "MUSICXML_INPUT_LIMIT_EXCEEDED");
});

test("bounds XML nesting depth and element count before building an oversized tree", () => {
  const deep = parseMusicXml("<a><b><c><d/></c></b></a>", { maxXmlDepth: 3 });
  assert.equal(deep.document, null);
  assert.equal(deep.diagnostics[0]?.code, "MUSICXML_DEPTH_LIMIT_EXCEEDED");

  const many = parseMusicXml("<a/><b/><c/>", { maxXmlNodes: 2 });
  assert.equal(many.document, null);
  assert.equal(many.diagnostics[0]?.code, "MUSICXML_NODE_LIMIT_EXCEEDED");
});

test("caps diagnostics deterministically when parsing noisy input", () => {
  const source = "<score-partwise><junk/><junk/><junk/><part id=\"P1\"><measure/></part></score-partwise>";
  const first = parseMusicXml(source, { maxDiagnostics: 3 });
  const second = parseMusicXml(source, { maxDiagnostics: 3 });
  assert.equal(first.diagnostics.length, 3);
  assert.equal(first.diagnostics.at(-1)?.code, "MUSICXML_DIAGNOSTICS_TRUNCATED");
  assert.deepEqual(first.diagnostics, second.diagnostics);
});

test("rejects invalid or excessive caller-supplied parser limits", () => {
  const invalid = parseMusicXml("<score-partwise/>", { maxXmlDepth: 0 });
  assert.equal(invalid.document, null);
  assert.equal(invalid.diagnostics[0]?.code, "INVALID_MUSICXML_PARSE_LIMIT");

  const excessive = parseMusicXml("<score-partwise/>", { maxXmlNodes: 100_001 });
  assert.equal(excessive.document, null);
  assert.equal(excessive.diagnostics[0]?.code, "INVALID_MUSICXML_PARSE_LIMIT");
});

test("recovers with diagnostics for invalid values and unsupported constructs", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure number="x"><attributes><divisions>0</divisions></attributes><note><pitch><step>H</step><octave>x</octave></pitch><duration>0</duration></note><note><grace/><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration></note><barline><foobar/></barline></measure></part></score-partwise>`);
  assert.ok(result.document);
  assert.ok(codes(result).includes("INVALID_DIVISIONS"));
  assert.ok(codes(result).includes("INVALID_NOTE_DURATION"));
  assert.ok(codes(result).includes("UNSUPPORTED_GRACE_NOTE_ELEMENT"));
  assert.ok(codes(result).includes("GRACE_NOTE_WITHOUT_PRINCIPAL"));
  assert.ok(codes(result).includes("UNSUPPORTED_BARLINE_ELEMENT"));
  assert.ok(codes(result).includes("INVALID_MEASURE_NUMBER"));
  const events = result.document.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events.length, 0);
});

test("does not require DOM globals", () => {
  assert.equal(typeof globalThis.DOMParser, "undefined");
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><note><rest/><duration>1</duration></note></measure></part></score-partwise>`);
  assert.ok(result.document);
});


test("exports the supported semantic subset deterministically and round-trips it", async () => {
  const source = await readFile(fixturePath, "utf8");
  const original = parseMusicXml(source);
  const exported = exportMusicXml(original.document);
  const repeated = exportMusicXml(original.document);
  assert.deepEqual(exported, repeated);
  assert.deepEqual(exported.diagnostics, []);
  assert.match(exported.source, /<score-partwise version="4.0">/);
  const parsed = parseMusicXml(exported.source);
  assert.deepEqual(parsed.diagnostics, []);
  const measure = parsed.document?.parts[0]?.staves[0]?.measures[0];
  assert.equal(measure?.meter.beats, 4);
  assert.equal(measure?.keySignature.fifths, 1);
  assert.equal(measure?.tempo?.beatsPerMinute, 96);
  assert.deepEqual(measure?.directions?.map(({ kind, value }) => ({ kind, value })), [
    { kind: "tempo", value: "96" }, { kind: "dynamic", value: "mf" }, { kind: "text", value: "dolce" },
  ]);
  const events = measure?.voices[0]?.events ?? [];
  assert.deepEqual(events.map((event) => event.kind), ["chord", "rest", "note"]);
  assert.equal(events[0]?.kind === "chord" ? events[0].pitches.length : 0, 2);
  assert.equal(events[2]?.kind === "note" ? events[2].tieStop : false, true);
});

test("round-trips arbitrary dynamic values through other-dynamics", () => {
  const document = parseMusicXml(`<score-partwise><part id="P1"><measure><direction><direction-type><dynamics><mf/></dynamics></direction-type></direction><note><rest/><duration>1</duration></note></measure></part></score-partwise>`).document;
  assert.ok(document);
  const direction = document.parts[0].staves[0].measures[0].directions[0];
  const changed = { ...document, parts: [{ ...document.parts[0], staves: [{ ...document.parts[0].staves[0], measures: [{ ...document.parts[0].staves[0].measures[0], directions: [{ ...direction, value: "custom-forte" }] }] }] }] };
  const result = exportMusicXml(changed);
  assert.deepEqual(result.diagnostics, []);
  assert.match(result.source, /<other-dynamics>custom-forte<\/other-dynamics>/);
  const reparsed = parseMusicXml(result.source);
  assert.deepEqual(reparsed.diagnostics, []);
  assert.deepEqual(reparsed.document?.parts[0]?.staves[0]?.measures[0]?.directions?.map(({ kind, value }) => ({ kind, value })), [{ kind: "dynamic", value: "custom-forte" }]);
});

test("reports staff names and voice labels that MusicXML export cannot preserve", () => {
  const parsed = parseMusicXml(`<score-partwise><part id="P1"><measure><note><rest/><duration>1</duration></note></measure></part></score-partwise>`).document;
  assert.ok(parsed);
  const part = parsed.parts[0];
  const staff = part.staves[0];
  const measure = staff.measures[0];
  const voice = measure.voices[0];
  const changed = {
    ...parsed,
    parts: [{
      ...part,
      staves: [{
        ...staff,
        name: "Lower piano staff",
        measures: [{ ...measure, voices: [{ ...voice, label: "Left hand" }] }],
      }],
    }],
  };
  const result = exportMusicXml(changed);
  assert.ok(codes(result).includes("EXPORT_STAFF_NAME_NOT_PRESERVED"));
  assert.ok(codes(result).includes("EXPORT_VOICE_LABEL_NOT_PRESERVED"));
});

test("reports rounded numeric event onsets during MusicXML export", () => {
  const parsed = parseMusicXml(`<score-partwise><part id="P1"><measure><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration></note></measure></part></score-partwise>`).document;
  assert.ok(parsed);
  const part = parsed.parts[0];
  const staff = part.staves[0];
  const measure = staff.measures[0];
  const voice = measure.voices[0];
  const event = voice.events[0];
  const changed = {
    ...parsed,
    parts: [{
      ...part,
      staves: [{
        ...staff,
        measures: [{
          ...measure,
          voices: [{ ...voice, events: [{ ...event, onset: 1 / 3, onsetPosition: undefined }] }],
        }],
      }],
    }],
  };
  const result = exportMusicXml(changed);
  assert.ok(codes(result).includes("EXPORT_ONSET_ROUNDED"));
  assert.match(result.source, /<forward><duration>5<\/duration>/);
  const reparsed = parseMusicXml(result.source).document;
  assert.deepEqual(reparsed?.parts[0]?.staves[0]?.measures[0]?.voices[0]?.events[0]?.onsetPosition, { numerator: 5, denominator: 16 });
});

test("reports invalid tempo directions and unsupported tempo units during export", () => {
  const parsed = parseMusicXml(`<score-partwise><part id="P1"><measure><direction><direction-type><words>tempo</words></direction-type></direction><note><rest/><duration>1</duration></note></measure></part></score-partwise>`).document;
  assert.ok(parsed);
  const measure = parsed.parts[0].staves[0].measures[0];
  const direction = measure.directions?.[0];
  assert.ok(direction);
  const invalidTempo = { ...parsed, parts: [{ ...parsed.parts[0], staves: [{ ...parsed.parts[0].staves[0], measures: [{ ...measure, tempo: { beatsPerMinute: 96, beatUnit: 3 }, directions: [{ ...direction, kind: "tempo", value: "fast" }] }] }] }] };
  const result = exportMusicXml(invalidTempo);
  assert.ok(codes(result).includes("EXPORT_INVALID_TEMPO_DIRECTION"));
  assert.ok(codes(result).includes("EXPORT_UNSUPPORTED_TEMPO_UNIT"));
  assert.match(result.source, /<words>fast<\/words>/);
});

test("reports export timing limits for rounded and unrepresentable durations", () => {
  const parsed = parseMusicXml(`<score-partwise><part id="P1"><measure><note><rest/><duration>1</duration></note></measure></part></score-partwise>`).document;
  assert.ok(parsed);
  const measure = parsed.parts[0].staves[0].measures[0];
  const voice = measure.voices[0];
  const event = voice.events[0];
  const changed = { ...parsed, parts: [{ ...parsed.parts[0], staves: [{ ...parsed.parts[0].staves[0], measures: [{ ...measure, voices: [{ ...voice, events: [{ ...event, duration: { numerator: 1, denominator: 10000000 } }] }] }] }] }] };
  const result = exportMusicXml(changed);
  assert.ok(codes(result).includes("EXPORT_DIVISIONS_LIMITED"));
  assert.ok(codes(result).includes("EXPORT_DURATION_ROUNDED"));
  assert.ok(codes(result).includes("EXPORT_UNREPRESENTABLE_DURATION"));
});

test("reports mismatched staff measure counts during export", async () => {
  const original = parseMusicXml(await readFile(multistaffFixturePath, "utf8")).document;
  assert.ok(original);
  const part = original.parts[0];
  const changed = { ...original, parts: [{ ...part, staves: [part.staves[0], { ...part.staves[1], measures: [] }] }] };
  assert.ok(codes(exportMusicXml(changed)).includes("EXPORT_STAFF_MEASURE_MISMATCH"));
});


test("exports and reimports multiple staves and voices without cursor underflow", async () => {
  const source = await readFile(multistaffFixturePath, "utf8");
  const original = parseMusicXml(source);
  const exported = exportMusicXml(original.document);
  const result = parseMusicXml(exported.source);
  assert.equal(result.document?.parts[0]?.staves.length, 2);
  assert.equal(result.document?.parts[0]?.staves[0]?.measures[0]?.voices.length, 2);
  assert.equal(result.document?.parts[0]?.staves[1]?.measures[0]?.voices.length, 1);
  assert.equal(result.diagnostics.some(({ code }) => code === "NEGATIVE_TIME_CURSOR"), false);
  assert.deepEqual(result.document?.parts[0]?.staves.map((staff) => staff.measures[0]?.voices.map(({ id }) => id)), original.document?.parts[0]?.staves.map((staff) => staff.measures[0]?.voices.map(({ id }) => id)));
});

test("round-trips an owned multi-part semantic fixture deterministically", async () => {
  const source = await readFile(multipartFixturePath, "utf8");
  const original = parseMusicXml(source);
  assert.deepEqual(original.diagnostics, []);
  assert.ok(original.document);
  assert.equal(original.document.parts.length, 2);
  assert.equal(original.document.parts[0].staves.length, 2);
  assert.equal(original.document.parts[1].staves.length, 1);
  const exported = exportMusicXml(original.document);
  assert.deepEqual(exported.diagnostics, []);
  const reparsed = parseMusicXml(exported.source);
  assert.deepEqual(reparsed.diagnostics, []);
  assert.deepEqual(withoutIds(JSON.parse(serializeScore(reparsed.document))), withoutIds(JSON.parse(serializeScore(original.document))));
  assert.deepEqual(reparsed.document.parts.map((part) => part.name), ["Keyboard", "Solo"]);
  assert.deepEqual(reparsed.document.parts[0].staves[0].measures[0].directions?.map(({ kind, value }) => ({ kind, value })), [
    { kind: "dynamic", value: "mf" },
    { kind: "text", value: "dolce" },
  ]);
});

test("round-trips clef octave change and measure-level tempo", () => {
  const document = parseMusicXml(`<score-partwise><part id="P1"><measure><attributes><clef><sign>G</sign><line>2</line><clef-octave-change>1</clef-octave-change></clef></attributes><note><rest/><duration>1</duration></note></measure></part></score-partwise>`).document;
  assert.ok(document);
  const changed = { ...document, parts: [{ ...document.parts[0], staves: [{ ...document.parts[0].staves[0], measures: [{ ...document.parts[0].staves[0].measures[0], tempo: { beatsPerMinute: 112, beatUnit: 8 } }] }] }] };
  const exported = exportMusicXml(changed);
  const reparsed = parseMusicXml(exported.source).document;
  assert.equal(reparsed?.parts[0]?.staves[0]?.measures[0]?.tempo?.beatsPerMinute, 112);
  assert.equal(reparsed?.parts[0]?.staves[0]?.measures[0]?.tempo?.beatUnit, 8);
  assert.equal(reparsed?.parts[0]?.staves[0]?.measures[0]?.clef.octaveChange, 1);
});

test("round-trips arbitrary articulation values through other-articulation", () => {
  const source = `<score-partwise><part id="P1"><measure><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><notations><articulations><other-articulation>breath like</other-articulation></articulations></notations></note></measure></part></score-partwise>`;
  const original = parseMusicXml(source);
  assert.deepEqual(original.diagnostics, []);
  const event = original.document?.parts[0]?.staves[0]?.measures[0]?.voices[0]?.events[0];
  assert.deepEqual(event?.articulations, ["breath like"]);
  const exported = exportMusicXml(original.document);
  assert.deepEqual(exported.diagnostics, []);
  assert.match(exported.source, /<other-articulation>breath like<\/other-articulation>/);
  const reparsed = parseMusicXml(exported.source);
  assert.deepEqual(reparsed.diagnostics, []);
  assert.deepEqual(reparsed.document?.parts[0]?.staves[0]?.measures[0]?.voices[0]?.events[0]?.articulations, ["breath like"]);
});


test("emits stable warnings for unsupported MusicXML constructs instead of dropping them", () => {
  const source = `<score-partwise>
  <identification><creator>Composer</creator></identification>
  <part id="P1"><measure>
    <attributes><transpose><chromatic>2</chromatic></transpose></attributes>
    <direction><direction-type><other-direction>custom indication</other-direction></direction-type></direction>
    <note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><accidental>natural</accidental><notations><ornaments><trill-mark/></ornaments><slur type="start"/></notations></note>
  </measure></part>
</score-partwise>`;
  const first = parseMusicXml(source);
  const second = parseMusicXml(source);
  assert.deepEqual(first, second);
  assert.ok(first.document);
  for (const code of ["UNSUPPORTED_SCORE_ELEMENT", "UNSUPPORTED_DIRECTION_TYPE", "UNSUPPORTED_NOTE_ELEMENT", "UNSUPPORTED_NOTATION"]) assert.ok(codes(first).includes(code), code);
  assert.ok(first.diagnostics.every(({ severity, line, column }) => severity === "warning" && Number.isInteger(line) && Number.isInteger(column)));
});


test("honors explicit staff count and staff-scoped direction placement", () => {
  const source = `<score-partwise><part id="P1"><measure><attributes><divisions>1</divisions><staves>2</staves></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><staff>1</staff></note><backup><duration>4</duration></backup><direction><direction-type><words>lower staff</words></direction-type><staff>2</staff></direction><note><pitch><step>E</step><octave>3</octave></pitch><duration>4</duration><staff>2</staff></note></measure></part></score-partwise>`;
  const result = parseMusicXml(source);
  assert.ok(result.document);
  assert.deepEqual(result.diagnostics, []);
  assert.equal(result.document.parts[0].staves.length, 2);
  assert.deepEqual(result.document.parts[0].staves[1].measures[0].directions?.map(({ value }) => value), ["lower staff"]);
  assert.deepEqual(result.document.parts[0].staves[1].measures[0].voices[0].events[0].onsetPosition, { numerator: 0, denominator: 1 });
});

test("warns when an unsupported tempo beat unit is approximated", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><direction><direction-type><metronome><beat-unit>breve</beat-unit><per-minute>80</per-minute></metronome></direction-type></direction><note><rest/><duration>1</duration></note></measure></part></score-partwise>`);
  assert.ok(codes(result).includes("UNSUPPORTED_TEMPO_BEAT_UNIT"));
});

test("round-trips multi-measure staff-specific clef, key, and meter attributes", () => {
  const source = `<score-partwise><part id="P1"><measure number="1"><attributes><divisions>1</divisions><staves>2</staves><key number="1"><fifths>1</fifths><mode>major</mode></key><key number="2"><fifths>-2</fifths><mode>minor</mode></key><time number="1"><beats>3</beats><beat-type>4</beat-type></time><time number="2"><beats>6</beats><beat-type>8</beat-type></time><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><staff>1</staff></note><backup><duration>1</duration></backup><note><rest/><duration>1</duration><staff>2</staff></note></measure><measure number="2"><attributes><clef number="2"><sign>C</sign><line>3</line></clef></attributes><note><rest/><duration>1</duration><staff>2</staff></note></measure></part></score-partwise>`;
  const parsed = parseMusicXml(source);
  assert.deepEqual(parsed.diagnostics, []);
  assert.ok(parsed.document);
  const exported = exportMusicXml(parsed.document);
  assert.deepEqual(exported.diagnostics, []);
  const result = parseMusicXml(exported.source);
  assert.deepEqual(result.diagnostics, []);
  const staves = result.document?.parts[0]?.staves ?? [];
  assert.equal(staves.length, 2);
  assert.equal(staves[0]?.measures[0]?.meter.beats, 3);
  assert.equal(staves[0]?.measures[0]?.keySignature.fifths, 1);
  assert.deepEqual(staves[0]?.measures[1]?.clef, { sign: "G", line: 2 });
  assert.equal(staves[1]?.measures[0]?.meter.beatUnit, 8);
  assert.equal(staves[1]?.measures[0]?.keySignature.fifths, -2);
  assert.deepEqual(staves[1]?.measures[1]?.clef, { sign: "C", line: 3 });
  assert.equal(staves[1]?.measures[1]?.keySignature.mode, "minor");
});


test("preserves shared tie state on chord events and warns on per-tone tie differences", () => {
  const tiedChord = parseMusicXml(`<score-partwise><part id="P1"><measure><attributes><divisions>1</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><tie type="start"/></note><note><chord/><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration><tie type="start"/></note></measure></part></score-partwise>`);
  assert.deepEqual(tiedChord.diagnostics, []);
  const chord = tiedChord.document?.parts[0]?.staves[0]?.measures[0]?.voices[0]?.events[0];
  assert.equal(chord?.kind, "chord");
  assert.deepEqual(chord?.pitchTies, [{ tieStart: true }, { tieStart: true }]);
  const roundTrip = parseMusicXml(exportMusicXml(tiedChord.document).source);
  const roundTripChord = roundTrip.document?.parts[0]?.staves[0]?.measures[0]?.voices[0]?.events[0];
  assert.equal(roundTripChord?.kind, "chord");
  assert.deepEqual(roundTripChord?.pitchTies, [{ tieStart: true }, { tieStart: true }]);
  const mismatched = parseMusicXml(`<score-partwise><part id="P1"><measure><attributes><divisions>1</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><tie type="start"/></note><note><chord/><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration></note></measure></part></score-partwise>`);
  assert.deepEqual(mismatched.diagnostics, []);
  assert.deepEqual(mismatched.document?.parts[0]?.staves[0]?.measures[0]?.voices[0]?.events[0]?.pitchTies, [{ tieStart: true }, {}]);
  const mismatchedRoundTrip = parseMusicXml(exportMusicXml(mismatched.document).source);
  assert.deepEqual(mismatchedRoundTrip.document?.parts[0]?.staves[0]?.measures[0]?.voices[0]?.events[0]?.pitchTies, [{ tieStart: true }, {}]);
});

test("reports rest ties and one-tone chord export downgrades", () => {
  const restTie = parseMusicXml(`<score-partwise><part id="P1"><measure><note><rest/><duration>1</duration><tie type="start"/></note></measure></part></score-partwise>`);
  assert.ok(codes(restTie).includes("UNSUPPORTED_REST_TIE"));
  const parsed = parseMusicXml(`<score-partwise><part id="P1"><measure><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration></note></measure></part></score-partwise>`).document;
  assert.ok(parsed);
  const event = parsed.parts[0].staves[0].measures[0].voices[0].events[0];
  const { pitch, ...noteFields } = event;
  const oneToneChord = { ...parsed, parts: [{ ...parsed.parts[0], staves: [{ ...parsed.parts[0].staves[0], measures: [{ ...parsed.parts[0].staves[0].measures[0], voices: [{ ...parsed.parts[0].staves[0].measures[0].voices[0], events: [{ ...noteFields, kind: "chord", pitches: [pitch] }] }] }] }] }] };
  assert.ok(codes(exportMusicXml(oneToneChord)).includes("EXPORT_SINGLE_TONE_CHORD_DOWNGRADED"));
});


test("retains mismatched chord notes and warns about tone-specific metadata", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><attributes><divisions>1</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration></note><note><chord/><pitch><step>E</step><octave>4</octave></pitch><duration>2</duration><lyric><text>separate</text></lyric></note></measure></part></score-partwise>`);
  assert.ok(codes(result).includes("CHORD_DURATION_MISMATCH"));
  assert.ok(codes(result).includes("UNSUPPORTED_CHORD_TONE_METADATA"));
  assert.equal(result.document?.parts[0]?.staves[0]?.measures[0]?.voices[0]?.events.length, 2);
});


test("collects articulations across notation containers and warns on nested tuplets", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><attributes><divisions>3</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><notations><articulations><staccato/></articulations><tuplet type="start"><tuplet-actual><tuplet-number>3</tuplet-number></tuplet-actual><tuplet-normal><tuplet-number>2</tuplet-number></tuplet-normal></tuplet></notations><notations><articulations><accent/></articulations><tuplet type="start"><tuplet-actual><tuplet-number>5</tuplet-number></tuplet-actual><tuplet-normal><tuplet-number>4</tuplet-number></tuplet-normal></tuplet></notations></note></measure></part></score-partwise>`);
  assert.ok(codes(result).includes("UNSUPPORTED_NESTED_TUPLETS"));
  assert.deepEqual(result.document?.parts[0]?.staves[0]?.measures[0]?.voices[0]?.events[0]?.articulations, ["staccato", "accent"]);
});

test("warns when MusicXML changes attributes partway through a measure", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><attributes><divisions>1</divisions></attributes><note><rest/><duration>1</duration></note><attributes><time><beats>3</beats><beat-type>4</beat-type></time></attributes><note><rest/><duration>1</duration></note></measure></part></score-partwise>`);
  assert.ok(codes(result).includes("UNSUPPORTED_MID_MEASURE_ATTRIBUTES"));
});

test("emits mid-measure attribute warnings once for a multi-staff part", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><attributes><divisions>1</divisions><staves>2</staves></attributes><note><rest/><duration>1</duration><staff>1</staff></note><attributes><time><beats>3</beats><beat-type>4</beat-type></time></attributes><note><rest/><duration>1</duration><staff>2</staff></note></measure></part></score-partwise>`);
  assert.equal(codes(result).filter((code) => code === "UNSUPPORTED_MID_MEASURE_ATTRIBUTES").length, 1);
});

test("warns on lyric attributes while retaining supported lyric text", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><lyric number="2" placement="below"><text>la</text></lyric></note></measure></part></score-partwise>`);
  assert.ok(result.document);
  assert.ok(codes(result).includes("UNSUPPORTED_LYRIC_ATTRIBUTE"));
  assert.deepEqual(result.document.parts[0].staves[0].measures[0].voices[0].events[0].lyrics, ["la"]);
  const diagnostic = result.diagnostics.find(({ code }) => code === "UNSUPPORTED_LYRIC_ATTRIBUTE");
  assert.equal(Number.isInteger(diagnostic?.line), true);
  assert.equal(Number.isInteger(diagnostic?.column), true);
});

test("warns when direction placement, attributes, or metronome details are unsupported", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><direction placement="left" directive="yes"><direction-type><dynamics enclosure="circle"><mf/></dynamics><words font-weight="bold">rit.</words><metronome parentheses="yes"><beat-unit>quarter</beat-unit><metronome-relation>equals</metronome-relation><per-minute>100</per-minute></metronome></direction-type><sound tempo="100"/><voice>2</voice></direction><note><rest/><duration>1</duration></note></measure></part></score-partwise>`);
  assert.ok(result.document);
  for (const code of ["UNSUPPORTED_DIRECTION_ATTRIBUTE", "UNSUPPORTED_DIRECTION_PLACEMENT", "UNSUPPORTED_DIRECTION_VOICE", "UNSUPPORTED_DYNAMICS_ATTRIBUTE", "UNSUPPORTED_WORDS_ATTRIBUTE", "UNSUPPORTED_METRONOME_ATTRIBUTE", "UNSUPPORTED_METRONOME_ELEMENT"]) assert.ok(codes(result).includes(code), code);
  assert.equal(result.document.parts[0].staves[0].measures[0].tempo?.beatsPerMinute, 100);
  assert.deepEqual(result.document.parts[0].staves[0].measures[0].directions?.map(({ kind, value }) => ({ kind, value })), [{ kind: "tempo", value: "100" }, { kind: "dynamic", value: "mf" }, { kind: "text", value: "rit." }]);
  assert.ok(result.diagnostics.filter(({ code }) => code.startsWith("UNSUPPORTED_")).every(({ line, column }) => Number.isInteger(line) && Number.isInteger(column)));
});

test("warns on unsupported note attributes without dropping the event", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><note print-object="no" dynamics="72"><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration></note></measure></part></score-partwise>`);
  assert.ok(result.document);
  assert.ok(codes(result).includes("UNSUPPORTED_NOTE_ATTRIBUTE"));
  assert.equal(result.document.parts[0].staves[0].measures[0].voices[0].events.length, 1);
  const diagnostic = result.diagnostics.find(({ code }) => code === "UNSUPPORTED_NOTE_ATTRIBUTE");
  assert.equal(Number.isInteger(diagnostic?.line), true);
  assert.equal(Number.isInteger(diagnostic?.column), true);
});

test("warns on unsupported pitch child elements while retaining the note", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><note><pitch><step>C</step><octave>4</octave><display-step>D</display-step></pitch><duration>1</duration></note></measure></part></score-partwise>`);
  assert.ok(result.document);
  assert.ok(codes(result).includes("UNSUPPORTED_PITCH_ELEMENT"));
  assert.equal(result.document.parts[0].staves[0].measures[0].voices[0].events.length, 1);
  const diagnostic = result.diagnostics.find(({ code }) => code === "UNSUPPORTED_PITCH_ELEMENT");
  assert.equal(Number.isInteger(diagnostic?.line), true);
  assert.equal(Number.isInteger(diagnostic?.column), true);
});

test("warns when note dots cannot round-trip while retaining duration", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><note><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type><dot/></note></measure></part></score-partwise>`);
  assert.ok(result.document);
  assert.ok(codes(result).includes("UNSUPPORTED_NOTE_DISPLAY"));
  assert.equal(result.document.parts[0].staves[0].measures[0].voices[0].events.length, 1);
  assert.deepEqual(result.document.parts[0].staves[0].measures[0].voices[0].events[0].duration, { numerator: 1, denominator: 4 });
  const diagnostic = result.diagnostics.find(({ code }) => code === "UNSUPPORTED_NOTE_DISPLAY");
  assert.equal(Number.isInteger(diagnostic?.line), true);
  assert.equal(Number.isInteger(diagnostic?.column), true);
});

test("diagnoses conflicting note type metadata while retaining numeric duration", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><note><pitch><step>A</step><octave>4</octave></pitch><duration>2</duration><type>quarter</type></note></measure></part></score-partwise>`);
  assert.ok(result.document);
  const diagnostic = result.diagnostics.find(({ code }) => code === "UNSUPPORTED_NOTE_DISPLAY");
  assert.ok(diagnostic);
  assert.match(diagnostic.message, /type/);
  assert.deepEqual(result.document.parts[0].staves[0].measures[0].voices[0].events[0].duration, { numerator: 1, denominator: 2 });
  assert.equal(Number.isInteger(diagnostic.line), true);
  assert.equal(Number.isInteger(diagnostic.column), true);
});

test("retains a supported notehead while reporting accidental display loss", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><note><pitch><step>F</step><alter>1</alter><octave>4</octave></pitch><duration>1</duration><accidental>sharp</accidental><notehead>diamond</notehead></note></measure></part></score-partwise>`);
  assert.ok(result.document);
  const diagnostic = result.diagnostics.find(({ code }) => code === "UNSUPPORTED_NOTE_DISPLAY");
  assert.ok(diagnostic);
  assert.match(diagnostic.message, /accidental/);
  assert.doesNotMatch(diagnostic.message, /notehead/);
  assert.equal(result.document.parts[0].staves[0].measures[0].voices[0].events.length, 1);
  assert.equal(result.document.parts[0].staves[0].measures[0].voices[0].events[0].kind, "note");
  assert.equal(result.document.parts[0].staves[0].measures[0].voices[0].events[0].notehead, "diamond");
  assert.equal(Number.isInteger(diagnostic.line), true);
  assert.equal(Number.isInteger(diagnostic.column), true);
});

test("warns on an unsupported MusicXML notehead while retaining the note", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><notehead>other</notehead></note></measure></part></score-partwise>`);
  assert.ok(result.document);
  assert.ok(codes(result).includes("UNSUPPORTED_NOTEHEAD"));
  assert.equal(result.document.parts[0].staves[0].measures[0].voices[0].events[0].notehead, undefined);
});

test("warns when a rest has articulation, lyric, or text metadata that cannot be retained", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><note><rest measure="yes"/><duration>1</duration><notations><articulations><staccato/></articulations></notations><lyric><text>uh</text></lyric><text>cue</text></note></measure></part></score-partwise>`);
  assert.ok(result.document);
  for (const code of ["UNSUPPORTED_REST_ATTRIBUTE", "UNSUPPORTED_REST_METADATA"]) assert.ok(codes(result).includes(code), code);
  const events = result.document.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events.length, 1);
  assert.equal(events[0].kind, "rest");
  const diagnostic = result.diagnostics.find(({ code }) => code === "UNSUPPORTED_REST_ATTRIBUTE");
  assert.equal(Number.isInteger(diagnostic?.line), true);
  assert.equal(Number.isInteger(diagnostic?.column), true);
});

test("warns on unsupported rest child elements while retaining the rest", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><note><rest><display-step>C</display-step><display-octave>4</display-octave></rest><duration>1</duration></note></measure></part></score-partwise>`);
  assert.ok(result.document);
  assert.ok(codes(result).includes("UNSUPPORTED_REST_ELEMENT"));
  const events = result.document.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events.length, 1);
  assert.equal(events[0].kind, "rest");
  const diagnostic = result.diagnostics.find(({ code }) => code === "UNSUPPORTED_REST_ELEMENT");
  assert.equal(Number.isInteger(diagnostic?.line), true);
  assert.equal(Number.isInteger(diagnostic?.column), true);
});

test("warns on unsupported tie types and attributes while retaining the note", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><note><pitch><step>A</step><octave>4</octave></pitch><duration>1</duration><tie type="continue" number="2"/><notations><tied type="start" placement="above"/></notations></note></measure></part></score-partwise>`);
  assert.ok(result.document);
  for (const code of ["UNSUPPORTED_TIE_TYPE", "UNSUPPORTED_TIE_ATTRIBUTE", "UNMATCHED_VISUAL_TIE"]) assert.ok(codes(result).includes(code), code);
  assert.equal(result.document.parts[0].staves[0].measures[0].voices[0].events.length, 1);
  assert.ok(result.diagnostics.filter(({ code }) => code.startsWith("UNSUPPORTED_") || code === "UNMATCHED_VISUAL_TIE").every(({ line, column }) => Number.isInteger(line) && Number.isInteger(column)));
});

test("accepts MusicXML mode none only with a percussion clef", () => {
  const percussion = parseMusicXml("<score-partwise><part id=\"P1\"><measure number=\"1\"><attributes><key><fifths>0</fifths><mode>none</mode></key><clef><sign>percussion</sign><line>2</line></clef></attributes><note><unpitched><display-step>C</display-step><display-octave>5</display-octave></unpitched><duration>1</duration></note></measure></part></score-partwise>");
  assert.equal(percussion.diagnostics.some(({ code }) => code === "INVALID_KEY_SIGNATURE"), false);
  assert.equal(percussion.document?.parts[0]?.staves[0]?.measures[0]?.keySignature.mode, "none");
  const pitched = parseMusicXml("<score-partwise><part id=\"P1\"><measure number=\"1\"><attributes><key><fifths>0</fifths><mode>none</mode></key><clef><sign>G</sign><line>2</line></clef></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration></note></measure></part></score-partwise>");
  assert.ok(pitched.diagnostics.some(({ code }) => code === "INVALID_KEY_SIGNATURE"));
  assert.equal(pitched.document?.parts[0]?.staves[0]?.measures[0]?.keySignature.mode, "major");
});

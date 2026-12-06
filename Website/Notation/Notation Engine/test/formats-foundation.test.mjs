import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import test from "node:test";
import {
  detectMusicFormat,
  exportMusic,
  importMusic,
  inspectZipContainer,
  listFormatCapabilities,
  listSupportedFormats,
} from "../dist/index.js";

const musicXml = '<?xml version="1.0"?><score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Test</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice></note></measure></part></score-partwise>';

function zip(entries) {
  const localRecords = [];
  const centralRecords = [];
  let localOffset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name, "utf8");
    const plain = Buffer.from(entry.data ?? "", "utf8");
    const method = entry.method ?? 0;
    const compressed = method === 8 ? deflateRawSync(plain) : plain;
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(entry.flags ?? 0, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt32LE(0, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(plain.length, 22);
    local.writeUInt16LE(name.length, 26);
    const localRecord = Buffer.concat([local, name, compressed]);
    localRecords.push(localRecord);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(entry.unix ? 0x0314 : 20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(entry.flags ?? 0, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt32LE(0, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(plain.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(entry.externalAttributes ?? 0, 38);
    central.writeUInt32LE(localOffset, 42);
    centralRecords.push(Buffer.concat([central, name]));
    localOffset += localRecord.length;
  }
  const localBytes = Buffer.concat(localRecords);
  const centralBytes = Buffer.concat(centralRecords);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBytes.length, 12);
  end.writeUInt32LE(localBytes.length, 16);
  return new Uint8Array(Buffer.concat([localBytes, centralBytes, end]));
}

const codes = (result) => result.diagnostics.map(({ code }) => code);

test("the supported list contains only adapters with an implemented direction", () => {
  const supported = listSupportedFormats();
  assert.ok(supported.length > 0);
  assert.ok(supported.every((entry) => entry.status === "supported-subset" && (entry.import || entry.export)));
  assert.deepEqual(supported.map(({ formatId }) => formatId), ["musicxml", "musicxml-container", "musescore-xml", "musescore-package", "midi"]);
  assert.ok(listFormatCapabilities().some(({ formatId, status, import: canImport }) => formatId === "guitar-pro" && status === "deferred" && !canImport));
});

test("content signatures identify MusicXML, MuseScore XML, MEI, ABC, LilyPond, MIDI and ZIP independently of misleading suffixes", () => {
  assert.equal(detectMusicFormat(musicXml, { fileName: "score.abc" }).formatId, "musicxml");
  assert.ok(codes(detectMusicFormat(musicXml, { fileName: "score.abc" })).includes("FORMAT_HINT_MISMATCH"));
  assert.equal(detectMusicFormat('<museScore version="4.00"><Score/></museScore>').formatId, "musescore-xml");
  assert.equal(detectMusicFormat('<mei xmlns="http://www.music-encoding.org/ns/mei"><music/></mei>').formatId, "mei");
  assert.equal(detectMusicFormat("X:1\nT:Example\nM:4/4\nL:1/4\nK:C\nC D E F|").formatId, "abc");
  assert.equal(detectMusicFormat('\\version "2.24.0"\n\\score { c4 }').formatId, "lilypond");
  assert.equal(detectMusicFormat(new Uint8Array([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6])).formatId, "midi");
  assert.equal(detectMusicFormat(zip([{ name: "main.mscx", data: '<museScore version="4.00"/>' }])).formatId, "musescore-package");
  assert.equal(detectMusicFormat(zip([{ name: "META-INF/container.xml", data: "not decompressed during Phase A" }])).formatId, "musicxml-container");
});

test("generic ZIP containers remain ambiguous and safe inspection rejects traversal and duplicate paths", () => {
  const generic = detectMusicFormat(zip([{ name: "readme.txt", data: "x" }]), { fileName: "file.mxl" });
  assert.equal(generic.formatId, null);
  assert.equal(generic.containerId, "zip");
  assert.ok(codes(generic).includes("FORMAT_DETECTION_AMBIGUOUS"));

  assert.equal(inspectZipContainer(zip([{ name: "../outside.mscx", data: "x" }])).diagnostics[0]?.code, "ZIP_UNSAFE_ENTRY_PATH");
  assert.equal(inspectZipContainer(zip([{ name: "Score.mscx", data: "x" }, { name: "score.MSCX", data: "y" }])).diagnostics[0]?.code, "ZIP_DUPLICATE_ENTRY_PATH");
  assert.equal(inspectZipContainer(zip([{ name: "a/b.mscx", data: "x" }, { name: "a//b.mscx", data: "y" }])).diagnostics[0]?.code, "ZIP_UNSAFE_ENTRY_PATH");
  assert.equal(inspectZipContainer(zip([{ name: "link.mscx", data: "x", unix: true, externalAttributes: (0xa1ff << 16) >>> 0 }])).diagnostics[0]?.code, "ZIP_SYMLINK_ENTRY_UNSUPPORTED");
});

test("ZIP preflight enforces entry, expanded-byte, ratio, method, encryption, and input limits", () => {
  const two = zip([{ name: "a", data: "1" }, { name: "b", data: "2" }]);
  assert.equal(inspectZipContainer(two, { maxEntries: 1 }).diagnostics[0]?.code, "ZIP_ENTRY_COUNT_LIMIT_EXCEEDED");
  assert.equal(inspectZipContainer(zip([{ name: "a", data: "12345" }]), { maxExpandedBytes: 4 }).diagnostics[0]?.code, "ZIP_EXPANDED_SIZE_LIMIT_EXCEEDED");
  assert.equal(inspectZipContainer(zip([{ name: "a", data: "x".repeat(4096), method: 8 }])).diagnostics[0]?.code, "ZIP_COMPRESSION_RATIO_LIMIT_EXCEEDED");
  assert.equal(inspectZipContainer(zip([{ name: "a", data: "x", method: 12 }])).diagnostics[0]?.code, "ZIP_COMPRESSION_UNSUPPORTED");
  assert.equal(inspectZipContainer(zip([{ name: "a", data: "x", flags: 1 }])).diagnostics[0]?.code, "ZIP_ENCRYPTED_ENTRY_UNSUPPORTED");
  assert.equal(inspectZipContainer(two, { maxInputBytes: 8 }).diagnostics[0]?.code, "ZIP_INPUT_LIMIT_EXCEEDED");
  assert.equal(inspectZipContainer(two, { maxExpandedBytes: Number.MAX_SAFE_INTEGER }).diagnostics[0]?.code, "INVALID_FORMAT_LIMIT");
  assert.equal(inspectZipContainer(zip([{ name: "large", data: "123" }]), { maxEntryBytes: 1 }).diagnostics[0]?.code, "ZIP_ENTRY_SIZE_LIMIT_EXCEEDED");
  assert.equal(inspectZipContainer(two, { maxContainerDepth: 2 }).diagnostics[0]?.code, "INVALID_FORMAT_LIMIT");
});

test("format sniffing and ZIP inspection do not mutate caller-owned bytes", () => {
  const bytes = zip([{ name: "song.mscx", data: "safe" }]);
  const before = bytes.slice();
  detectMusicFormat(bytes);
  inspectZipContainer(bytes);
  assert.deepEqual(bytes, before);
});

test("public import/export routes the declared MusicXML subset and reports unsupported formats explicitly", () => {
  const imported = importMusic(musicXml);
  assert.ok(imported.document);
  assert.equal(imported.formatId, "musicxml");
  assert.equal(imported.adapterVersion, "1");
  assert.deepEqual(imported.diagnosticSummary, { total: imported.diagnostics.length, errors: 0, warnings: 0, sourceLocated: 0, truncated: false, byCode: {}, byCategory: { unsupported: 0, invalid: 0, limit: 0, geometry: 0, other: 0 } });
  assert.equal(imported.lossReport.lossy, false);
  const exported = exportMusic(imported.document, "musicxml");
  assert.equal(typeof exported.data, "string");
  assert.deepEqual(exported.diagnosticSummary, { total: exported.diagnostics.length, errors: 0, warnings: 0, sourceLocated: 0, truncated: false, byCode: {}, byCategory: { unsupported: 0, invalid: 0, limit: 0, geometry: 0, other: 0 } });
  assert.equal(exported.lossReport.lossy, false);
  const again = importMusic(exported.data);
  assert.deepEqual(again.document, imported.document);

  const unsupported = importMusic('<mei xmlns="http://www.music-encoding.org/ns/mei"><music/></mei>');
  assert.equal(unsupported.document, null);
  assert.ok(codes(unsupported).includes("FORMAT_ADAPTER_NOT_IMPLEMENTED"));
  assert.equal(unsupported.diagnosticSummary.total, unsupported.diagnostics.length);
  assert.equal(unsupported.diagnosticSummary.errors, unsupported.diagnostics.filter(({ severity }) => severity === "error").length);
  const midiExport = exportMusic(imported.document, "midi");
  assert.ok(midiExport.data instanceof Uint8Array);
  assert.equal(midiExport.containerId, "midi-smf");
  assert.equal(midiExport.lossReport.lossy, false);
  assert.equal(importMusic(musicXml, { formatId: "abc" }).document, null);
  assert.ok(codes(importMusic(musicXml, { formatId: "abc" })).includes("FORMAT_SELECTION_MISMATCH"));
  assert.ok(codes(importMusic(musicXml, { limits: { maxTextBytes: 32 } })).includes("FORMAT_TEXT_LIMIT_EXCEEDED"));
  assert.ok(codes(importMusic(musicXml, { limits: { maxNestingDepth: 1 } })).includes("MUSICXML_DEPTH_LIMIT_EXCEEDED"));
  const withExternalEntity = '<!DOCTYPE score-partwise [<!ENTITY x SYSTEM "file:///etc/passwd">]><score-partwise>&x;</score-partwise>';
  assert.equal(detectMusicFormat(withExternalEntity).formatId, null);
  assert.ok(codes(detectMusicFormat(withExternalEntity)).includes("XML_DTD_FORBIDDEN"));
  assert.ok(codes(importMusic(withExternalEntity)).includes("XML_DTD_FORBIDDEN"));
});

test("MXL imports select one container rootfile and retain canonical MusicXML semantics", () => {
  const compressed = new Uint8Array(readFileSync(new URL("./fixtures/format-phase-d-mxl.mxl", import.meta.url)));
  const plain = importMusic(musicXml);
  const imported = importMusic(compressed, { fileName: "score.mxl" });
  assert.equal(imported.formatId, "musicxml-container");
  assert.equal(imported.containerId, "zip");
  assert.equal(imported.adapterVersion, "1");
  assert.deepEqual(imported.document, plain.document);
  assert.deepEqual(imported.lossReport, plain.lossReport);

  const missingRoot = importMusic(zip([{ name: "META-INF/container.xml", data: "<container><rootfiles/></container>" }]), { fileName: "score.mxl" });
  assert.equal(missingRoot.document, null);
  assert.ok(codes(missingRoot).includes("MXL_ROOTFILE_MISSING"));

  const ambiguous = importMusic(zip([
    { name: "META-INF/container.xml", data: '<container><rootfiles><rootfile full-path="a.xml"/><rootfile full-path="b.xml"/></rootfiles></container>' },
    { name: "a.xml", data: musicXml },
    { name: "b.xml", data: musicXml },
  ]), { fileName: "score.mxl" });
  assert.equal(ambiguous.document, null);
  assert.ok(codes(ambiguous).includes("MXL_ROOTFILE_AMBIGUOUS"));
});

test("bounded MSCX import maps title, measure state, voices, notes, chords, rests, and dotted duration", () => {
  const source = readFileSync(new URL("./fixtures/format-phase-b-mscx.mscx", import.meta.url), "utf8");
  const imported = importMusic(source, { fileName: "fixture.mscx" });
  assert.equal(imported.formatId, "musescore-xml");
  assert.equal(imported.adapterVersion, "1");
  assert.equal(imported.document?.title, "Bounded MSCX Fixture");
  const measure = imported.document?.parts[0]?.staves[0]?.measures[0];
  assert.deepEqual(measure?.meter, { beats: 4, beatUnit: 4 });
  assert.deepEqual(measure?.clef, { sign: "G", line: 2 });
  assert.deepEqual(measure?.keySignature, { fifths: 1, mode: "major" });
  const events = measure?.voices[0]?.events ?? [];
  assert.equal(events.length, 4);
  assert.equal(events[0]?.kind, "note");
  assert.equal(events[1]?.kind, "chord");
  assert.equal(events[2]?.kind, "rest");
  assert.deepEqual(events[3]?.duration, { numerator: 3, denominator: 8 });
  assert.equal(imported.diagnostics.filter(({ severity }) => severity === "error").length, 0);

  const unsupportedRoot = importMusic("<museScore version=\"4.00\"/>", { fileName: "empty.mscx" });
  assert.equal(unsupportedRoot.document, null);
  assert.ok(codes(unsupportedRoot).includes("MISSING_MSCX_SCORE"));
});

test("bounded MSCX import preserves tuplet ratios and exact effective onset positions", () => {
  const source = readFileSync(new URL("./fixtures/format-phase-e-mscx-tuplet.mscx", import.meta.url), "utf8");
  const imported = importMusic(source, { fileName: "tuplet.mscx" });
  assert.ok(imported.document);
  const events = imported.document.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events.slice(0, 3).map(({ tuplet, duration, onsetPosition }) => ({ tuplet, duration, onsetPosition })), [
    { tuplet: { actual: 3, normal: 2 }, duration: { numerator: 1, denominator: 8 }, onsetPosition: { numerator: 0, denominator: 1 } },
    { tuplet: { actual: 3, normal: 2 }, duration: { numerator: 1, denominator: 8 }, onsetPosition: { numerator: 1, denominator: 12 } },
    { tuplet: { actual: 3, normal: 2 }, duration: { numerator: 1, denominator: 8 }, onsetPosition: { numerator: 1, denominator: 6 } },
  ]);
  assert.deepEqual(events[3]?.onsetPosition, { numerator: 1, denominator: 4 });
  assert.equal(imported.diagnostics.filter(({ severity }) => severity === "error").length, 0);

  const invalid = importMusic('<museScore version="4.00"><Score><Part><Staff><Measure><voice><Tuplet><actualNotes>0</actualNotes><normalNotes>2</normalNotes><Chord><durationType>eighth</durationType><Note><pitch>60</pitch></Note></Chord></Tuplet></voice></Measure></Staff></Part></Score></museScore>', { fileName: "invalid-tuplet.mscx" });
  assert.equal(invalid.document, null);
  assert.ok(codes(invalid).includes("INVALID_MSCX_TUPLET"));

  const empty = importMusic('<museScore version="4.00"><Score><Part><Staff><Measure><voice><Tuplet><actualNotes>3</actualNotes><normalNotes>2</normalNotes></Tuplet></voice></Measure></Staff></Part></Score></museScore>', { fileName: "empty-tuplet.mscx" });
  assert.equal(empty.document, null);
  assert.ok(codes(empty).includes("EMPTY_MSCX_TUPLET"));
});

test("bounded MSCZ import extracts one MSCX score and rejects missing or ambiguous payloads", () => {
  const packaged = new Uint8Array(readFileSync(new URL("./fixtures/format-phase-c-mscz.mscz", import.meta.url)));
  const plain = importMusic(readFileSync(new URL("./fixtures/format-phase-b-mscx.mscx", import.meta.url), "utf8"));
  const imported = importMusic(packaged, { fileName: "fixture.mscz" });
  assert.equal(imported.formatId, "musescore-package");
  assert.equal(imported.containerId, "zip");
  assert.equal(imported.adapterVersion, "1");
  assert.deepEqual(imported.document, plain.document);
  assert.equal(imported.diagnostics.filter(({ severity }) => severity === "error").length, 0);

  const missing = importMusic(zip([{ name: "thumbnail.png", data: "not a score" }]), { fileName: "missing.mscz", formatId: "musescore-package" });
  assert.equal(missing.document, null);
  assert.ok(codes(missing).includes("MSCZ_SCORE_MISSING"));

  const score = readFileSync(new URL("./fixtures/format-phase-b-mscx.mscx", import.meta.url), "utf8");
  const ambiguous = importMusic(zip([{ name: "a.mscx", data: score }, { name: "b.mscx", data: score }]), { fileName: "ambiguous.mscz", formatId: "musescore-package" });
  assert.equal(ambiguous.document, null);
  assert.ok(codes(ambiguous).includes("MSCZ_SCORE_AMBIGUOUS"));
});

test("bounded MIDI import maps PPQ note timing and tempo into event-timing score semantics", () => {
  const source = new Uint8Array(readFileSync(new URL("./fixtures/format-phase-f-midi.mid", import.meta.url)));
  const imported = importMusic(source, { fileName: "fixture.mid" });
  assert.equal(imported.formatId, "midi");
  assert.equal(imported.containerId, "midi-smf");
  assert.equal(imported.adapterVersion, "1");
  assert.ok(imported.document);
  const measure = imported.document.parts[0].staves[0].measures[0];
  assert.deepEqual(measure.tempo, { beatsPerMinute: 120, beatUnit: 4 });
  assert.deepEqual(measure.voices[0].events.map(({ pitch, duration, onsetPosition }) => ({ pitch, duration, onsetPosition })), [
    { pitch: { step: "C", alter: 0, octave: 4 }, duration: { numerator: 1, denominator: 4 }, onsetPosition: { numerator: 0, denominator: 1 } },
    { pitch: { step: "E", alter: 0, octave: 4 }, duration: { numerator: 1, denominator: 4 }, onsetPosition: { numerator: 1, denominator: 4 } },
  ]);
  assert.deepEqual(imported.lossReport, { lossy: false, entries: [] });
  assert.equal(imported.diagnosticSummary.total, imported.diagnostics.length);
  assert.equal(imported.diagnosticSummary.errors, 0);

  const malformed = importMusic(new Uint8Array([0x4d, 0x54, 0x68, 0x64]), { fileName: "broken.mid" });
  assert.equal(malformed.document, null);
  assert.ok(codes(malformed).includes("MIDI_HEADER_INVALID"));
  assert.equal(malformed.diagnosticSummary.byCode.MIDI_HEADER_INVALID, 1);
  assert.equal(malformed.diagnosticSummary.byCategory.invalid, 1);
});

test("bounded MIDI import preserves track names as channel part and staff names", () => {
  const track = [
    0x00, 0xff, 0x03, 0x04, 0x4c, 0x65, 0x61, 0x64,
    0x00, 0x90, 0x3c, 0x64,
    0x83, 0x60, 0x80, 0x3c, 0x00,
    0x00, 0xff, 0x2f, 0x00,
  ];
  const bytes = new Uint8Array([
    0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00, 0x01, 0x01, 0xe0,
    0x4d, 0x54, 0x72, 0x6b, 0x00, 0x00, 0x00, track.length, ...track,
  ]);
  const imported = importMusic(bytes, { fileName: "named-track.mid" });
  assert.ok(imported.document);
  assert.deepEqual(imported.diagnostics, []);
  assert.equal(imported.document.parts[0].name, "Lead");
  assert.equal(imported.document.parts[0].staves[0].name, "Lead");
});

test("bounded MIDI import diagnoses overlapping same-pitch notes deterministically", () => {
  const track = [
    0x00, 0x90, 0x3c, 0x64,
    0x81, 0x70, 0x90, 0x3c, 0x64,
    0x81, 0x70, 0x80, 0x3c, 0x00,
    0x00, 0xff, 0x2f, 0x00,
  ];
  const bytes = new Uint8Array([
    0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00, 0x01, 0x01, 0xe0,
    0x4d, 0x54, 0x72, 0x6b, 0x00, 0x00, 0x00, track.length, ...track,
  ]);
  const imported = importMusic(bytes, { fileName: "overlap.mid" });
  assert.ok(imported.document);
  assert.equal(imported.diagnostics.filter(({ code }) => code === "MIDI_OVERLAPPING_NOTE").length, 1);
  assert.deepEqual(imported.document.parts[0].staves[0].measures[0].voices[0].events.map(({ duration, onsetPosition }) => ({ duration, onsetPosition })), [
    { duration: { numerator: 1, denominator: 8 }, onsetPosition: { numerator: 0, denominator: 1 } },
    { duration: { numerator: 1, denominator: 8 }, onsetPosition: { numerator: 1, denominator: 8 } },
  ]);
});

test("bounded MIDI import diagnoses unsupported meta events while retaining notes", () => {
  const track = [
    0x00, 0xff, 0x01, 0x03, 0x61, 0x62, 0x63,
    0x00, 0x90, 0x3c, 0x64,
    0x83, 0x60, 0x80, 0x3c, 0x00,
    0x00, 0xff, 0x2f, 0x00,
  ];
  const bytes = new Uint8Array([
    0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00, 0x01, 0x01, 0xe0,
    0x4d, 0x54, 0x72, 0x6b, 0x00, 0x00, 0x00, track.length, ...track,
  ]);
  const imported = importMusic(bytes, { fileName: "unsupported-meta.mid" });
  assert.ok(imported.document);
  assert.deepEqual(imported.diagnostics, [{ severity: "warning", code: "MIDI_META_UNSUPPORTED", message: "MIDI meta event 0x01 on track 1 was ignored" }]);
  assert.equal(imported.document.parts[0].staves[0].measures[0].voices[0].events.length, 1);
});

test("bounded MIDI import preserves tempo changes at measure boundaries", () => {
  const track = [
    0x00, 0xff, 0x51, 0x03, 0x07, 0xa1, 0x20,
    0x00, 0x90, 0x3c, 0x64,
    0x83, 0x60, 0x80, 0x3c, 0x00,
    0x8b, 0x20, 0xff, 0x51, 0x03, 0x03, 0xd0, 0x90,
    0x00, 0x90, 0x40, 0x64,
    0x83, 0x60, 0x80, 0x40, 0x00,
    0x00, 0xff, 0x2f, 0x00,
  ];
  const bytes = new Uint8Array([
    0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00, 0x01, 0x01, 0xe0,
    0x4d, 0x54, 0x72, 0x6b, 0x00, 0x00, 0x00, track.length, ...track,
  ]);
  const imported = importMusic(bytes, { fileName: "tempo-boundary.mid" });
  assert.ok(imported.document);
  assert.deepEqual(imported.diagnostics, []);
  const measures = imported.document.parts[0].staves[0].measures;
  assert.deepEqual(measures.map(({ tempo }) => tempo), [
    { beatsPerMinute: 120, beatUnit: 4 },
    { beatsPerMinute: 240, beatUnit: 4 },
  ]);
  assert.deepEqual(measures[1].voices[0].events[0].onsetPosition, { numerator: 0, denominator: 1 });

  const midMeasureTrack = [
    0x00, 0xff, 0x51, 0x03, 0x07, 0xa1, 0x20,
    0x00, 0x90, 0x3c, 0x64,
    0x81, 0x70, 0xff, 0x51, 0x03, 0x03, 0xd0, 0x90,
    0x81, 0x70, 0x80, 0x3c, 0x00,
    0x00, 0xff, 0x2f, 0x00,
  ];
  const midMeasure = new Uint8Array([
    0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00, 0x01, 0x01, 0xe0,
    0x4d, 0x54, 0x72, 0x6b, 0x00, 0x00, 0x00, midMeasureTrack.length, ...midMeasureTrack,
  ]);
  const midMeasureImport = importMusic(midMeasure, { fileName: "tempo-mid-measure.mid" });
  assert.ok(midMeasureImport.diagnostics.some(({ code }) => code === "MIDI_TEMPO_CHANGE_MID_MEASURE"));
});

test("bounded MIDI channel 10 import maps owned drum notes to unpitched events", () => {
  const track = [
    0x00, 0xff, 0x51, 0x03, 0x07, 0xa1, 0x20,
    0x00, 0x99, 0x24, 0x64,
    0x00, 0x99, 0x26, 0x64,
    0x83, 0x60, 0x89, 0x24, 0x00,
    0x00, 0x89, 0x26, 0x00,
    0x00, 0x99, 0x2e, 0x64,
    0x81, 0x70, 0x89, 0x2e, 0x00,
    0x00, 0x99, 0x3e, 0x64,
    0x81, 0x70, 0x89, 0x3e, 0x00,
    0x00, 0xff, 0x2f, 0x00,
  ];
  const bytes = new Uint8Array([
    0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00, 0x01, 0x01, 0xe0,
    0x4d, 0x54, 0x72, 0x6b, 0x00, 0x00, 0x00, track.length, ...track,
  ]);
  const imported = importMusic(bytes, { fileName: "percussion.mid" });
  assert.ok(imported.document);
  assert.ok(imported.diagnostics.some(({ code }) => code === "UNSUPPORTED_MIDI_PERCUSSION_NOTE"));
  const part = imported.document.parts[0];
  assert.equal(part.name, "MIDI Percussion");
  assert.deepEqual(part.instrumentDeclarations?.slice(0, 3), [
    { id: "midi-kick", name: "Bass Drum 1" },
    { id: "midi-snare", name: "Snare" },
    { id: "midi-closed-hi-hat", name: "Closed Hi-Hat" },
  ]);
  const measure = part.staves[0].measures[0];
  assert.deepEqual(measure.clef, { sign: "percussion", line: 2 });
  assert.deepEqual(measure.keySignature, { fifths: 0, mode: "none" });
  assert.deepEqual(measure.voices[0].events.map(({ kind, instrumentId, displayStep, displayOctave }) => ({ kind, instrumentId, displayStep, displayOctave })), [
    { kind: "unpitched", instrumentId: "midi-kick", displayStep: "C", displayOctave: 4 },
    { kind: "unpitched", instrumentId: "midi-snare", displayStep: "E", displayOctave: 5 },
    { kind: "unpitched", instrumentId: "midi-open-hi-hat", displayStep: "A", displayOctave: 5 },
  ]);
});

test("unknown, empty, oversized and malformed text inputs produce stable diagnostics", () => {
  assert.ok(codes(detectMusicFormat(new Uint8Array())).includes("EMPTY_FORMAT_INPUT"));
  assert.ok(codes(detectMusicFormat("x".repeat(100), { maxInputBytes: 10 })).includes("FORMAT_INPUT_LIMIT_EXCEEDED"));
  assert.ok(codes(detectMusicFormat(new Uint8Array([0xff, 0xfe, 0x00, 0x00]))).includes("UNSUPPORTED_TEXT_ENCODING"));
  assert.ok(codes(detectMusicFormat("ordinary text")).includes("UNSUPPORTED_FILE_FORMAT"));
});


test("bounded MIDI export is deterministic, structurally valid, and timing-round-trips", () => {
  const source = new Uint8Array(readFileSync(new URL("./fixtures/format-phase-f-midi.mid", import.meta.url)));
  const imported = importMusic(source, { fileName: "fixture.mid" });
  assert.ok(imported.document);
  const first = exportMusic(imported.document, "midi");
  const second = exportMusic(imported.document, "midi");
  assert.deepEqual(first.data, second.data);
  assert.deepEqual(Array.from(first.data?.slice(0, 4) ?? []), [0x4d, 0x54, 0x68, 0x64]);
  assert.deepEqual(Array.from(first.data?.slice(14, 18) ?? []), [0x4d, 0x54, 0x72, 0x6b]);
  assert.ok(first.data?.includes(0xff));
  assert.ok(first.data?.includes(new TextEncoder().encode("MIDI channel 1")[0]));
  const roundTrip = importMusic(first.data, { fileName: "round-trip.mid" });
  assert.ok(roundTrip.document);
  assert.equal(roundTrip.document.parts[0].name, "MIDI channel 1");
  assert.deepEqual(roundTrip.document.parts[0].staves[0].measures[0].tempo, { beatsPerMinute: 120, beatUnit: 4 });
  assert.deepEqual(roundTrip.document.parts[0].staves[0].measures[0].voices[0].events.map(({ pitch, onsetPosition, duration }) => ({ pitch, onsetPosition, duration })), imported.document.parts[0].staves[0].measures[0].voices[0].events.map(({ pitch, onsetPosition, duration }) => ({ pitch, onsetPosition, duration })));
});

test("bounded MIDI export routes supported percussion to channel 10 and reports explicit losses", () => {
  const source = new Uint8Array(readFileSync(new URL("./fixtures/format-phase-f-midi.mid", import.meta.url)));
  const imported = importMusic(source, { fileName: "fixture.mid" });
  assert.ok(imported.document);
  const basePart = imported.document.parts[0];
  const baseMeasure = basePart.staves[0].measures[0];
  const pitched = baseMeasure.voices[0].events[0];
  assert.ok(pitched?.kind === "note");
  const percussionDocument = {
    ...imported.document,
    parts: [{
      ...basePart,
      name: "Drums",
      instrument: { name: "Drums", family: "percussion" },
      staves: [{
        ...basePart.staves[0],
        measures: [{
          ...baseMeasure,
          clef: { sign: "percussion", line: 2 },
          voices: [{
            ...baseMeasure.voices[0],
            events: [{ kind: "unpitched", id: "kick-1", duration: pitched.duration, onsetPosition: pitched.onsetPosition, displayStep: "C", displayOctave: 4, instrumentId: "midi-kick" }],
          }],
        }],
      }],
    }],
  };
  const exported = exportMusic(percussionDocument, "midi");
  assert.ok(exported.data instanceof Uint8Array);
  assert.ok(exported.data.includes(0x99));
  assert.equal(exported.lossReport.lossy, false);
  const lossy = exportMusic({ ...percussionDocument, parts: [{ ...percussionDocument.parts[0], staves: [...percussionDocument.parts[0].staves, percussionDocument.parts[0].staves[0]] }] }, "midi");
  assert.ok(codes(lossy).includes("MIDI_EXPORT_STAFF_OMITTED"));
  assert.ok(lossy.lossReport.lossy);
});

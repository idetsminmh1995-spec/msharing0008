import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  detectMusicFormat,
  readMusicFile,
  readMusicXml,
  validateScore,
} from "../dist/index.js";
import { makeZip, musicXmlMxl } from "./helpers/zip.mjs";

const xml = readFileSync(new URL("./fixtures/phase2.musicxml", import.meta.url), "utf8");
const codes = (result) => result.diagnostics.map((diagnostic) => diagnostic.code);

test("plain MusicXML reads into the canonical score", () => {
  const result = readMusicFile(xml);
  assert.equal(result.format, "musicxml");
  assert.equal(result.container, "xml");
  assert.equal(result.fidelity, "semantic");
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(result.losses, []);
  assert.ok(result.score);
  assert.equal(result.score.title, "Phase 2 fixture");
  assert.equal(result.score.composer, "M Sharing");
  assert.deepEqual(validateScore(result.score), []);

  const piano = result.score.parts[0];
  assert.equal(piano.name, "Piano");
  assert.equal(piano.staves.length, 1);
  assert.equal(piano.staves[0].measures[0].voices[0].events[0].kind, "note");
  assert.equal(piano.staves[0].measures[0].voices[0].events[0].pitch.step, "C");
  assert.equal(piano.staves[0].measures[0].voices[0].events[1].tie.stop, true);
  assert.equal(piano.staves[0].measures[0].voices[0].events[2].grace !== undefined, true);
  assert.equal(piano.staves[0].measures[0].voices[0].events[2].pitch.step, "D");
  assert.equal(piano.staves[0].measures[0].voices[0].events[3].kind, "note");
  assert.deepEqual(piano.staves[0].measures[0].voices[0].events[3].articulations, ["staccato"]);
  assert.deepEqual(piano.staves[0].measures[0].voices[0].events[3].ornaments, ["trill-mark"]);
  assert.equal(piano.staves[0].measures[0].voices[0].events[3].lyrics[0].text, "Hel");
  assert.equal(piano.staves[0].measures[0].voices[0].events[3].stem, "up");
  assert.equal(piano.staves[0].measures[0].voices[0].events[3].notehead, "normal");
  assert.equal(piano.staves[0].measures[0].voices[0].events[3].beam, "1:begin");
  assert.equal(piano.staves[0].measures[0].voices[0].events[4].kind, "chord");
  assert.equal(piano.staves[0].measures[0].voices[0].events[4].tones.length, 2);
  assert.equal(piano.staves[0].measures[0].chordSymbols[0].value, "Cmajor-seventh");
  assert.ok(piano.staves[0].measures[0].barlines.some((barline) => barline.ending?.type === "start"));
  assert.ok(piano.staves[0].measures[0].barlines.some((barline) => barline.ending?.type === "stop"));
  assert.deepEqual(piano.staves[0].measures[1].voices[0].events.slice(0, 3).map((event) => event.duration), [
    { numerator: 1, denominator: 6 },
    { numerator: 1, denominator: 6 },
    { numerator: 1, denominator: 6 },
  ]);
  assert.deepEqual(piano.staves[0].measures[1].voices[0].events.slice(0, 3).map((event) => event.position), [
    { numerator: 0, denominator: 1 },
    { numerator: 1, denominator: 6 },
    { numerator: 1, denominator: 3 },
  ]);
  const directions = piano.staves[0].measures[0].directions;
  assert.equal(directions.find((direction) => direction.kind === "tempo").value, "120");
  assert.equal(directions.find((direction) => direction.kind === "tempo").beatUnit, 4);
  assert.ok(directions.some((direction) => direction.kind === "dynamic" && direction.value === "mf"));
  assert.ok(directions.some((direction) => direction.kind === "text" && direction.value === "dolce"));
  assert.ok(directions.some((direction) => direction.kind === "navigation" && direction.value === "segno" && direction.targetId === "S"));
  assert.ok(directions.some((direction) => direction.kind === "pedal" && direction.pedalType === "start"));
  assert.ok(directions.some((direction) => direction.kind === "pedal" && direction.pedalType === "stop"));
  assert.ok(directions.some((direction) => direction.kind === "ottava" && direction.octaveShift.size === 8));
  assert.ok(directions.some((direction) => direction.kind === "wedge" && direction.wedge.type === "crescendo"));
  assert.ok(directions.some((direction) => direction.kind === "rehearsal" && direction.value === "A"));
  assert.ok(piano.staves[0].measures[1].navigation.some((control) => control.kind === "dal-segno"));
  assert.ok(piano.staves[0].measures[1].navigation.some((control) => control.kind === "da-capo"));
  assert.ok(piano.staves[0].measures[1].navigation.some((control) => control.kind === "fine"));

  const clarinet = result.score.parts[1];
  assert.equal(clarinet.staves[0].measures[0].voices[0].events[0].pitch.step, "C");
  assert.equal(clarinet.staves[0].measures[0].voices[0].events[0].soundingPitch.step, "B");
  assert.equal(clarinet.staves[0].measures[0].voices[0].events[0].soundingPitch.alter, -1);
  assert.equal(clarinet.staves[0].measures[0].voices[0].events[0].soundingPitch.octave, 3);

  const drums = result.score.parts[2];
  assert.equal(drums.staves[0].measures[0].voices[0].events[0].kind, "unpitched");
  assert.equal(drums.staves[0].measures[0].voices[0].events[0].instrumentId, "P3-I1");
  assert.equal(result.score.instruments.find((instrument) => instrument.id === "P3-I1").percussion, true);
});

test("a .mxl archive reads to the same score and diagnostics", () => {
  const plain = readMusicFile(xml);
  const mxl = readMusicFile(musicXmlMxl(xml));
  assert.equal(mxl.format, "musicxml");
  assert.equal(mxl.container, "zip");
  assert.deepEqual(mxl.diagnostics, plain.diagnostics);
  assert.deepEqual(mxl.losses, plain.losses);
  assert.deepEqual(mxl.score, plain.score);
});

test("detection ignores a wrong filename extension", () => {
  const plain = readMusicFile(xml, { filename: "song.mid" });
  assert.equal(plain.format, "musicxml");
  assert.equal(plain.container, "xml");
  const zipped = readMusicFile(musicXmlMxl(xml), { filename: "song.xml" });
  assert.equal(zipped.format, "musicxml");
  assert.equal(zipped.container, "zip");
});

test("malformed XML is bounded and reported", () => {
  const result = readMusicFile("<score-partwise><part></score-partwise>");
  assert.equal(result.format, "unknown");
  assert.ok(codes(result).includes("MALFORMED_XML"));
  assert.equal(result.score, undefined);
});

test("over-nested XML is rejected", () => {
  const result = readMusicFile(xml, { maxXmlDepth: 2 });
  assert.equal(result.format, "unknown");
  assert.ok(codes(result).includes("XML_TOO_DEEP"));
});

test("oversized input is rejected before parsing", () => {
  const result = readMusicFile(xml, { maxInputBytes: 10 });
  assert.equal(result.format, "unknown");
  assert.ok(codes(result).includes("INPUT_TOO_LARGE"));
});

test("unsafe archive paths are reported", () => {
  const archive = makeZip([
    { name: "META-INF/container.xml", data: '<?xml version="1.0"?><container><rootfiles><rootfile full-path="score.xml"/></rootfiles></container>' },
    { name: "score.xml", data: xml },
    { name: "../evil.xml", data: "<score-partwise/>" },
  ]);
  const result = readMusicFile(archive);
  assert.equal(result.format, "unknown");
  assert.ok(codes(result).includes("UNSAFE_ARCHIVE_PATH"));
});

test("missing and ambiguous MusicXML roots are reported", () => {
  const missingContainer = makeZip([{ name: "score.xml", data: xml }]);
  const fallback = readMusicFile(missingContainer);
  assert.equal(fallback.format, "musicxml");
  assert.ok(codes(fallback).includes("MISSING_CONTAINER"));
  assert.ok(fallback.score);

  const ambiguous = makeZip([{ name: "a.xml", data: xml }, { name: "b.xml", data: xml }]);
  const ambiguousResult = readMusicFile(ambiguous);
  assert.equal(ambiguousResult.format, "unknown");
  assert.ok(codes(ambiguousResult).includes("FORMAT_DETECTION_AMBIGUOUS"));
  assert.equal(detectMusicFormat(ambiguous).format, "unknown");

  const missingRoot = makeZip([
    { name: "META-INF/container.xml", data: '<?xml version="1.0"?><container><rootfiles><rootfile full-path="missing.xml"/></rootfiles></container>' },
    { name: "score.xml", data: xml },
  ]);
  assert.ok(codes(readMusicFile(missingRoot)).includes("MISSING_ROOTFILE"));

  const multipleRoots = makeZip([
    { name: "META-INF/container.xml", data: '<?xml version="1.0"?><container><rootfiles><rootfile full-path="a.xml"/><rootfile full-path="b.xml"/></rootfiles></container>' },
    { name: "a.xml", data: xml },
    { name: "b.xml", data: xml },
  ]);
  assert.ok(codes(readMusicFile(multipleRoots)).includes("FORMAT_DETECTION_AMBIGUOUS"));
});

test("unsupported content is reported and valid notes are kept", () => {
  const withPrint = xml.replace("<barline location=\"left\">", '<print new-system="yes"/><barline location="left">');
  const result = readMusicFile(withPrint);
  assert.equal(result.format, "musicxml");
  assert.ok(result.score);
  assert.ok(result.losses.some((entry) => entry.code === "UNSUPPORTED_ELEMENT"));
  assert.equal(result.score.parts[0].staves[0].measures[0].voices[0].events.length, 5);
});

test("reading is deterministic and does not modify the input", () => {
  const bytes = new TextEncoder().encode(xml);
  const before = bytes.slice();
  const first = readMusicFile(bytes);
  const second = readMusicFile(bytes);
  assert.deepEqual(bytes, before);
  assert.deepEqual(first.score, second.score);
  assert.deepEqual(first.diagnostics, second.diagnostics);
  assert.deepEqual(first.losses, second.losses);
});

test("readMusicXml accepts text directly", () => {
  const result = readMusicXml(xml);
  assert.equal(result.format, "musicxml");
  assert.ok(result.score);
});

test("grand staff and multiple voices are separated", () => {
  const multi = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><staves>2</staves><time><beats>4</beats><beat-type>4</beat-type></time><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>whole</type><voice>1</voice><staff>1</staff></note><backup><duration>4</duration></backup><note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><type>whole</type><voice>2</voice><staff>1</staff></note><backup><duration>4</duration></backup><note><pitch><step>C</step><octave>3</octave></pitch><duration>4</duration><type>whole</type><voice>1</voice><staff>2</staff></note></measure></part></score-partwise>`;
  const result = readMusicFile(multi);
  assert.equal(result.format, "musicxml");
  assert.deepEqual(result.diagnostics, []);
  assert.equal(result.score.parts[0].staves.length, 2);
  assert.equal(result.score.parts[0].staves[0].measures[0].voices.length, 2);
  assert.equal(result.score.parts[0].staves[0].measures[0].voices[0].number, 1);
  assert.equal(result.score.parts[0].staves[0].measures[0].voices[1].number, 2);
  assert.equal(result.score.parts[0].staves[1].measures[0].attributes.clef.sign, "F");
  assert.equal(result.score.parts[0].staves[1].measures[0].voices[0].events[0].pitch.octave, 3);
  assert.deepEqual(validateScore(result.score), []);
});

test("unsupported roots, encodings, empty input and DOCTYPE are reported", () => {
  assert.ok(codes(readMusicFile("<score-timewise/>")).includes("UNSUPPORTED_MUSICXML_ROOT"));
  assert.ok(codes(readMusicFile(new Uint8Array([0xff, 0xfe, 0xfd]))).includes("INVALID_ENCODING"));
  assert.ok(codes(readMusicFile("")).includes("EMPTY_INPUT"));
  assert.ok(codes(readMusicXml('<!DOCTYPE score-partwise><score-partwise/>')).includes("UNSAFE_XML_DOCTYPE"));
  assert.ok(codes(readMusicFile("<other/>")).includes("UNSUPPORTED_FORMAT"));
});

test("reader and archive limits are enforced", () => {
  assert.ok(codes(readMusicFile(xml, { maxXmlNodes: 5 })).includes("XML_TOO_MANY_NODES"));
  assert.ok(codes(readMusicFile(musicXmlMxl(xml), { maxZipEntries: 1 })).includes("TOO_MANY_ENTRIES"));
  assert.ok(codes(readMusicFile(musicXmlMxl(xml), { maxZipUncompressedBytes: 10 })).includes("ARCHIVE_TOO_LARGE"));
  assert.ok(codes(readMusicFile(xml, { maxMeasures: 1 })).includes("READER_LIMIT_EXCEEDED"));
  assert.ok(codes(readMusicFile(xml, { maxEvents: 1 })).includes("READER_LIMIT_EXCEEDED"));
  const unsupportedMethod = makeZip([
    { name: "META-INF/container.xml", data: '<?xml version="1.0"?><container><rootfiles><rootfile full-path="score.xml"/></rootfiles></container>' },
    { name: "score.xml", data: xml, method: 99 },
  ]);
  assert.ok(codes(readMusicFile(unsupportedMethod)).includes("UNSUPPORTED_ZIP_METHOD"));
});

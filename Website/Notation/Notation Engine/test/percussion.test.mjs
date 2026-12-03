import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { engraveScore, exportMusicXml, layoutScore, parseMusicXml, renderScoreSvg, validateScore } from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-7-percussion.musicxml", import.meta.url);
const stableCodes = (result) => result.diagnostics.map(({ code }) => code);

test("round-trips mapped unpitched drum identities, percussion clef, notehead, and staccato", async () => {
  const source = await readFile(fixturePath, "utf8");
  const parsed = parseMusicXml(source);
  assert.deepEqual(parsed.diagnostics, []);
  assert.ok(parsed.document);
  const part = parsed.document.parts[0];
  assert.deepEqual(part.instrument, { name: "Drum Kit", family: "percussion" });
  assert.deepEqual(part.percussionInstruments, [
    { id: "P1-kick", name: "Bass Drum", midiUnpitched: 36 },
    { id: "P1-snare", name: "Acoustic Snare", midiUnpitched: 38 },
    { id: "P1-hat", name: "Closed Hi-Hat", midiUnpitched: 42 },
  ]);
  const measure = part.staves[0].measures[0];
  assert.deepEqual(measure.clef, { sign: "percussion", line: 2 });
  const events = measure.voices[0].events;
  assert.deepEqual(events.map(({ pitch, unpitched, articulations }) => ({ pitch, unpitched, articulations })), [
    { pitch: { step: "F", alter: 0, octave: 4 }, unpitched: { instrumentId: "P1-kick" }, articulations: ["staccato"] },
    { pitch: { step: "C", alter: 0, octave: 5 }, unpitched: { instrumentId: "P1-snare" }, articulations: undefined },
    { pitch: { step: "G", alter: 0, octave: 5 }, unpitched: { instrumentId: "P1-hat", notehead: "x" }, articulations: undefined },
  ]);
  assert.deepEqual(validateScore(parsed.document), []);

  const exported = exportMusicXml(parsed.document);
  assert.deepEqual(exported.diagnostics, []);
  assert.match(exported.source, /<midi-unpitched>36<\/midi-unpitched>/);
  assert.match(exported.source, /<unpitched><display-step>G<\/display-step><display-octave>5<\/display-octave><\/unpitched><duration>4<\/duration><instrument id="P1-hat"\/>/);
  assert.match(exported.source, /<instrument id="P1-hat"\/>/);
  assert.match(exported.source, /<notehead>x<\/notehead>/);
  const reparsed = parseMusicXml(exported.source);
  assert.deepEqual(reparsed.diagnostics, []);
  assert.deepEqual(reparsed.document.parts[0].percussionInstruments, part.percussionInstruments);
  assert.deepEqual(reparsed.document.parts[0].instrument, part.instrument);
  assert.deepEqual(reparsed.document.parts[0].staves[0].measures[0].voices[0].events.map(({ pitch, unpitched, articulations }) => ({ pitch, unpitched, articulations })), events.map(({ pitch, unpitched, articulations }) => ({ pitch, unpitched, articulations })));
});

test("checks deterministic percussion note geometry, layout bounds, and semantic SVG output", async () => {
  const source = await readFile(fixturePath, "utf8");
  const document = parseMusicXml(source).document;
  assert.ok(document);
  const first = engraveScore(document, { measureWidth: 220, staffSpace: 12 });
  const second = engraveScore(document, { measureWidth: 220, staffSpace: 12 });
  assert.deepEqual(first, second);
  assert.deepEqual(first.diagnostics, []);
  const measure = first.geometry.staves[0].measures[0];
  const heads = measure.voices[0].noteheads;
  assert.deepEqual(heads.map(({ percussionInstrumentId, percussionNotehead, staffPosition }) => ({ percussionInstrumentId, percussionNotehead, staffPosition })), [
    { percussionInstrumentId: "P1-kick", percussionNotehead: "normal", staffPosition: 1 },
    { percussionInstrumentId: "P1-snare", percussionNotehead: "normal", staffPosition: 5 },
    { percussionInstrumentId: "P1-hat", percussionNotehead: "x", staffPosition: 9 },
  ]);
  const articulation = measure.marks.find(({ kind, value }) => kind === "articulation" && value === "staccato");
  assert.equal(articulation.eventId, eventsOf(document)[0].id);
  assert.equal(articulation.anchor.x, heads[0].center.x);
  for (const child of [...heads, ...measure.voices[0].stems, ...measure.marks]) assertRectContains(measure.bounds, child.bounds);

  const layout = layoutScore(first.geometry, { mode: "continuous", systemWidth: 300 });
  assert.deepEqual(layout.diagnostics, []);
  assert.equal(layout.layout.systems.length, 1);
  assert.equal(layout.layout.systems[0].staves[0].measures[0].sourceId, measure.sourceId);
  assert.deepEqual(layout, layoutScore(second.geometry, { mode: "continuous", systemWidth: 300 }));

  const rendered = renderScoreSvg(first.geometry, { document, title: "Drum kit", description: "Supported mapped percussion subset" });
  assert.deepEqual(rendered.diagnostics, []);
  assert.match(rendered.svg, /data-glyph-id="clef-percussion"/);
  assert.match(rendered.svg, /data-glyph-id="notehead-x"[^>]+data-percussion-instrument-id="P1-hat"/);
  assert.match(rendered.svg, /aria-label="percussion x note G5 instrument P1-hat"/);
  assert.match(rendered.svg, /data-kind="articulation"[^>]+aria-label="staccato"/);
  assertSvgBoundsEncloseAllMetadata(rendered.svg);
});

test("reports unsupported percussion maps/references and noteheads with stable diagnostics", () => {
  const unsupported = `<score-partwise><part-list><score-part id="P1"><part-name>Drums</part-name><score-instrument id="P1-tom"><instrument-name>Tom</instrument-name></score-instrument><midi-instrument id="P1-tom"><midi-unpitched>50</midi-unpitched></midi-instrument></score-part></part-list><part id="P1"><measure><attributes><clef><sign>percussion</sign><line>2</line></clef></attributes><note><unpitched><display-step>C</display-step><display-octave>5</display-octave></unpitched><duration>1</duration><instrument id="P1-tom"/><notehead>diamond</notehead></note></measure></part></score-partwise>`;
  const first = parseMusicXml(unsupported);
  const second = parseMusicXml(unsupported);
  assert.deepEqual(first, second);
  assert.ok(first.document);
  assert.ok(stableCodes(first).includes("UNSUPPORTED_PERCUSSION_INSTRUMENT_MAPPING"));
  assert.ok(stableCodes(first).includes("UNSUPPORTED_PERCUSSION_INSTRUMENT_REFERENCE"));
  assert.equal(first.document.parts[0].percussionInstruments, undefined);
  assert.equal(first.document.parts[0].staves[0].measures[0].voices[0].events.length, 1);
  assert.deepEqual(validateScore(first.document), []);

  const validBase = parseMusicXml(`<score-partwise><part-list><score-part id="P1"><part-name>Drums</part-name><score-instrument id="P1-kick"><instrument-name>Bass Drum</instrument-name></score-instrument><midi-instrument id="P1-kick"><midi-unpitched>36</midi-unpitched></midi-instrument></score-part></part-list><part id="P1"><measure><attributes><clef><sign>percussion</sign></clef></attributes><note><unpitched><display-step>F</display-step><display-octave>4</display-octave></unpitched><duration>1</duration><instrument id="P1-kick"/><notehead>diamond</notehead></note></measure></part></score-partwise>`);
  assert.ok(stableCodes(validBase).includes("UNSUPPORTED_PERCUSSION_NOTEHEAD"));
  assert.equal(validBase.document.parts[0].staves[0].measures[0].voices[0].events[0].unpitched.notehead, undefined);
  const invalidMapping = structuredClone(validBase.document);
  invalidMapping.parts[0].percussionInstruments[0].midiUnpitched = 50;
  assert.ok(validateScore(invalidMapping).some(({ code }) => code === "UNSUPPORTED_PERCUSSION_INSTRUMENT_MAPPING"));
  assert.ok(stableCodes(exportMusicXml(invalidMapping)).includes("EXPORT_UNSUPPORTED_PERCUSSION_INSTRUMENT_MAPPING"));
});

function eventsOf(document) {
  return document.parts[0].staves[0].measures[0].voices[0].events;
}

function assertSvgBoundsEncloseAllMetadata(svg) {
  const viewBoxMatch = svg.match(/viewBox="([^\"]+)"/);
  assert.ok(viewBoxMatch);
  const [viewX, viewY, viewWidth, viewHeight] = viewBoxMatch[1].split(" ").map(Number);
  for (const match of svg.matchAll(/data-bounds="([^\"]+)"/g)) {
    const [x, y, width, height] = match[1].split(",").map(Number);
    assert.ok(x >= viewX - 1e-9, `${match[1]} starts left of SVG viewBox`);
    assert.ok(y >= viewY - 1e-9, `${match[1]} starts above SVG viewBox`);
    assert.ok(x + width <= viewX + viewWidth + 1e-9, `${match[1]} ends right of SVG viewBox`);
    assert.ok(y + height <= viewY + viewHeight + 1e-9, `${match[1]} ends below SVG viewBox`);
  }
}

function assertRectContains(parent, child) {
  assert.ok(child.x >= parent.x - 1e-9);
  assert.ok(child.y >= parent.y - 1e-9);
  assert.ok(child.x + child.width <= parent.x + parent.width + 1e-9);
  assert.ok(child.y + child.height <= parent.y + parent.height + 1e-9);
}

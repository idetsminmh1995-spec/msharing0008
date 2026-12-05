import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { exportMusicXml, layoutTablature, linkTablature, parseMusicXml, renderTablatureSvg, validateScore } from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-7-linked-tablature.musicxml", import.meta.url);

test("links owned standard and tablature notes with tuning and string/fret semantics", async () => {
  const parsed = parseMusicXml(await readFile(fixturePath, "utf8"));
  assert.deepEqual(parsed.diagnostics, []);
  assert.ok(parsed.document);
  const [standard, tab] = parsed.document.parts[0].staves;
  assert.equal(standard.notationKind, undefined);
  assert.equal(tab.notationKind, "tablature");
  assert.deepEqual(tab.tuning, [
    { step: "E", alter: 0, octave: 4 }, { step: "B", alter: 0, octave: 3 }, { step: "G", alter: 0, octave: 3 },
    { step: "D", alter: 0, octave: 3 }, { step: "A", alter: 0, octave: 2 }, { step: "E", alter: 0, octave: 2 },
  ]);
  const tabEvent = tab.measures[0].voices[0].events[0];
  assert.deepEqual(tabEvent.tablature, { string: 1, fret: 0, techniques: ["slide"], linkedEventId: standard.measures[0].voices[0].events[0].id });
  assert.deepEqual(validateScore(parsed.document), []);

  const unlinked = structuredClone(parsed.document);
  delete unlinked.parts[0].staves[1].measures[0].voices[0].events[0].tablature.linkedEventId;
  const relinked = linkTablature(unlinked);
  assert.deepEqual(relinked.diagnostics, []);
  assert.equal(relinked.document.parts[0].staves[1].measures[0].voices[0].events[0].tablature.linkedEventId, standard.measures[0].voices[0].events[0].id);
});

test("renders deterministic tablature geometry and preserves supported interchange fields", async () => {
  const parsed = parseMusicXml(await readFile(fixturePath, "utf8"));
  assert.ok(parsed.document);
  const first = layoutTablature(parsed.document);
  const second = layoutTablature(parsed.document);
  assert.deepEqual(first.diagnostics, []);
  assert.deepEqual(first, second);
  assert.equal(first.geometry[0].lineY.length, 6);
  assert.deepEqual(first.geometry[0].measures[0].notes[0].fret, 0);
  const rendered = renderTablatureSvg(first.geometry);
  assert.deepEqual(rendered.diagnostics, []);
  assert.match(rendered.svg, /data-kind="tablature-string"/);
  assert.match(rendered.svg, /data-kind="tablature-fret"/);
  assert.match(rendered.svg, /data-techniques="slide"/);
  assert.match(rendered.svg, /data-linked-event-id=/);
  assert.equal(rendered.svg, renderTablatureSvg(second.geometry).svg);

  const exported = exportMusicXml(parsed.document);
  assert.deepEqual(exported.diagnostics.map(({ code }) => code), ["EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED"]);
  assert.match(exported.source, /<staff-details number="2"><staff-lines>6<\/staff-lines>/);
  assert.match(exported.source, /<technical><string>1<\/string><fret>0<\/fret><slide type="start"\/><\/technical>/);
  const roundTrip = parseMusicXml(exported.source);
  assert.deepEqual(roundTrip.diagnostics, []);
  const roundTripTab = roundTrip.document.parts[0].staves[1];
  assert.equal(roundTripTab.notationKind, "tablature");
  assert.deepEqual(roundTripTab.tuning, parsed.document.parts[0].staves[1].tuning);
  assert.deepEqual(roundTripTab.measures[0].voices[0].events[0].tablature, parsed.document.parts[0].staves[1].measures[0].voices[0].events[0].tablature);
});

test("diagnoses invalid string and fret positions without throwing", async () => {
  const parsed = parseMusicXml(await readFile(fixturePath, "utf8"));
  assert.ok(parsed.document);
  const invalid = structuredClone(parsed.document);
  invalid.parts[0].staves[1].measures[0].voices[0].events[0].tablature.string = 7;
  invalid.parts[0].staves[1].measures[0].voices[0].events[0].tablature.fret = -1;
  assert.deepEqual(validateScore(invalid).map(({ code }) => code), ["INVALID_TAB_STRING", "INVALID_TAB_FRET"]);
});

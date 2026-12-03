import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { exportMusicXml, layoutScore, parseMusicXml, engraveScore, renderScoreSvg } from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-7-piano-crossstaff.musicxml", import.meta.url);
const codes = (result) => result.diagnostics.map(({ code }) => code);

async function pianoFixture() {
  return readFile(fixturePath, "utf8");
}

test("preserves piano cross-staff beam relationships and aligned treble/bass measures through MusicXML", async () => {
  const source = await pianoFixture();
  const parsed = parseMusicXml(source);
  assert.ok(parsed.document);
  assert.deepEqual(codes(parsed), []);
  const [part] = parsed.document.parts;
  assert.equal(part.staves.length, 2);
  assert.deepEqual(part.staves.map(({ measures }) => measures.map(({ number }) => number)), [[1, 2], [1, 2]]);
  assert.deepEqual(part.staves.map(({ measures }) => measures.map(({ clef }) => clef.sign)), [["G", "G"], ["F", "F"]]);

  const trebleBeam = part.staves[0].measures[0].voices[0].events[0];
  const bassBeam = part.staves[1].measures[0].voices[0].events[0];
  assert.deepEqual(trebleBeam.beams, [{ number: 1, value: "begin" }]);
  assert.deepEqual(bassBeam.beams, [{ number: 1, value: "end" }]);
  assert.deepEqual(trebleBeam.onsetPosition, { numerator: 0, denominator: 1 });
  assert.deepEqual(bassBeam.onsetPosition, { numerator: 1, denominator: 8 });

  const exported = exportMusicXml(parsed.document);
  assert.deepEqual(codes(exported), []);
  const reparsed = parseMusicXml(exported.source);
  assert.deepEqual(codes(reparsed), []);
  assert.deepEqual(reparsed.document.parts[0].staves.map(({ measures }) => measures[0].voices.flatMap(({ events }) => events.map(({ beams }) => beams ?? []))), [
    [[{ number: 1, value: "begin" }], []],
    [[{ number: 1, value: "end" }]],
  ]);
});

test("engraves deterministic cross-staff beams with bounded geometry and no fixture collisions or layout clipping", async () => {
  const parsed = parseMusicXml(await pianoFixture());
  assert.ok(parsed.document);
  const first = engraveScore(parsed.document);
  const second = engraveScore(parsed.document);
  assert.deepEqual(first, second);
  assert.deepEqual(codes(first), []);
  assert.equal(first.geometry.crossStaffBeams.length, 1);
  const beam = first.geometry.crossStaffBeams[0];
  assert.deepEqual(beam.eventIds, [
    parsed.document.parts[0].staves[0].measures[0].voices[0].events[0].id,
    parsed.document.parts[0].staves[1].measures[0].voices[0].events[0].id,
  ]);
  assert.ok(beam.bounds.width > 0);
  const topStem = first.geometry.staves[0].measures[0].voices.flatMap(({ stems }) => stems).find(({ eventId }) => eventId === beam.eventIds[0]);
  const bottomStem = first.geometry.staves[1].measures[0].voices.flatMap(({ stems }) => stems).find(({ eventId }) => eventId === beam.eventIds[1]);
  assert.equal(topStem.direction, "down");
  assert.equal(bottomStem.direction, "up");
  assert.equal(topStem.end.y, bottomStem.end.y);

  const bounds = first.geometry.bounds;
  assert.ok(beam.bounds.x >= bounds.x && beam.bounds.y >= bounds.y);
  assert.ok(beam.bounds.x + beam.bounds.width <= bounds.x + bounds.width);
  assert.ok(beam.bounds.y + beam.bounds.height <= bounds.y + bounds.height);
  const svg = renderScoreSvg(first.geometry, { document: parsed.document });
  assert.deepEqual(codes(svg), []);
  assert.match(svg.svg, /data-source-id="[^"]+-cross-staff-beam-1"/);
  assert.match(svg.svg, /<svg[^>]*viewBox=/);

  const layout = layoutScore(first.geometry, { mode: "page", systemWidth: 500, pageWidth: 600, pageHeight: 500, marginX: 20, marginY: 20 });
  assert.deepEqual(codes(layout), []);
  assert.deepEqual(layout.layout.systems.map(({ measureStart, measureEnd }) => [measureStart, measureEnd]), [[0, 2]]);
  const [upper, lower] = layout.layout.systems[0].staves;
  assert.deepEqual(upper.measures.map(({ measureIndex, bounds }) => [measureIndex, bounds.x, bounds.width]), lower.measures.map(({ measureIndex, bounds }) => [measureIndex, bounds.x, bounds.width]));
});

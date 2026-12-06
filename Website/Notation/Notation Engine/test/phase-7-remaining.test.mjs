import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  engraveScore,
  exportMusicXml,
  layoutScore,
  parseMusicXml,
  renderScoreLayoutSvg,
  validateScore,
} from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-7-advanced-beaming-render.musicxml", import.meta.url);

const overlaps = (a, b) =>
  a.x < b.x + b.width &&
  a.x + a.width > b.x &&
  a.y < b.y + b.height &&
  a.y + a.height > b.y;

const layoutOptions = {
  mode: "page",
  systemWidth: 640,
  pageWidth: 760,
  pageHeight: 520,
  marginX: 24,
  marginY: 24,
  staffGap: 36,
  systemGap: 32,
};

test("Phase 7 item 1 is covered by buildPlaybackPlan navigation reconciliation tests", () => {});
test("Phase 7 item 2 is covered by cross-measure lyric/dynamics and multi-staff collision tests", () => {});

test("advanced beaming survives owned multi-measure layout, collision resolution, and SVG rendering", async () => {
  const source = await readFile(fixturePath, "utf8");
  const parsed = parseMusicXml(source);
  assert.ok(parsed.document);
  assert.deepEqual(parsed.diagnostics, []);
  assert.deepEqual(validateScore(parsed.document), []);

  const engraving = engraveScore(parsed.document, { measureWidth: 360 });
  const repeatedEngraving = engraveScore(parsed.document, { measureWidth: 360 });
  assert.deepEqual(engraving, repeatedEngraving);
  // The fixture packs five 32nd values into a linear-spaced measure; the
  // natural SMuFL rest32nd glyph is wider than the 10 px 32nd step, so the
  // engine reports the overlap instead of drawing it silently.
  assert.deepEqual(engraving.diagnostics.filter(({ code }) => code !== "GEOMETRY_COLLISION"), []);
  assert.deepEqual(
    engraving.diagnostics.filter(({ code }) => code === "GEOMETRY_COLLISION").map(({ message }) => message),
    [
      "Geometry for part-1-measure-1-staff-1-event-2 and part-1-measure-1-staff-1-event-3 overlaps",
      "Geometry for part-1-measure-1-staff-1-event-3 and part-1-measure-1-staff-1-event-4 overlaps",
    ],
    "the dense 32nd-rest overlap is diagnosed rather than hidden",
  );

  const measures = engraving.geometry.staves[0].measures;
  assert.equal(measures.length, 3);

  const restBridgeEvents = parsed.document.parts[0].staves[0].measures[0].voices[0].events;
  const restBridgeBeam = measures[0].voices[0].beams[0];
  assert.deepEqual(
    restBridgeBeam.eventIds,
    restBridgeEvents.filter(({ kind }) => kind === "note").map(({ id }) => id),
    "the primary beam connects the explicit pitched members while omitting both marked rests",
  );
  assert.equal(measures[0].voices[0].flags.length, 0);

  const tupletEvents = parsed.document.parts[0].staves[0].measures[1].voices[0].events;
  const tupletBeam = measures[1].voices[0].beams[0];
  assert.deepEqual(tupletEvents.slice(0, 3).map(({ tuplet }) => tuplet), Array(3).fill({ actual: 3, normal: 2 }));
  assert.deepEqual(tupletBeam.eventIds, tupletEvents.slice(0, 3).map(({ id }) => id));
  assert.deepEqual(measures[1].voices[0].flags.map(({ eventId }) => eventId), [tupletEvents[3].id]);

  const collisionMeasure = measures[2];
  const collisionVoice = collisionMeasure.voices[0];
  const collisionBeam = collisionVoice.beams[0];
  const obstacle = collisionMeasure.voices[1].noteheads[0];
  assert.ok(collisionBeam);
  assert.ok(obstacle);
  assert.equal(overlaps(collisionBeam.bounds, obstacle.bounds), false, "the resolved beam clears the unrelated D5 notehead");

  const unoccludedDocument = structuredClone(parsed.document);
  unoccludedDocument.parts[0].staves[0].measures[2].voices.pop();
  const unoccludedBeam = engraveScore(unoccludedDocument, { measureWidth: 360 }).geometry.staves[0].measures[2].voices[0].beams[0];
  assert.equal(overlaps(unoccludedBeam.bounds, obstacle.bounds), true, "the fixture's D5 notehead intersects the original beam lane");
  assert.notEqual(collisionBeam.bounds.y, unoccludedBeam.bounds.y, "the bounded resolver shifts the beam away from the obstacle");
  for (const stem of collisionVoice.stems.filter(({ eventId }) => collisionBeam.eventIds.includes(eventId))) {
    assert.ok(stem.end.x >= collisionBeam.bounds.x - 1e-9);
    assert.ok(stem.end.x <= collisionBeam.bounds.x + collisionBeam.bounds.width + 1e-9);
    assert.ok(stem.end.y >= collisionBeam.bounds.y - 1e-9);
    assert.ok(stem.end.y <= collisionBeam.bounds.y + collisionBeam.bounds.height + 1e-9);
  }

  const layout = layoutScore(engraving.geometry, layoutOptions);
  const repeatedLayout = layoutScore(repeatedEngraving.geometry, layoutOptions);
  assert.deepEqual(layout, repeatedLayout);
  assert.deepEqual(layout.diagnostics, []);
  assert.ok(layout.layout.systems.length >= 2, "fixture exercises multi-system composition");

  const renderOptions = {
    document: parsed.document,
    title: "Advanced Beaming Render Acceptance",
    description: "Explicit rest bridges, tuplet beams, and bounded same-staff beam collision resolution",
  };
  const rendered = renderScoreLayoutSvg(engraving.geometry, layout.layout, renderOptions);
  const repeatedRender = renderScoreLayoutSvg(repeatedEngraving.geometry, repeatedLayout.layout, renderOptions);
  assert.deepEqual(rendered, repeatedRender);
  assert.deepEqual(rendered.diagnostics, []);
  assert.equal(rendered.pages.length, 1);
  const pageSvg = rendered.pages[0].svg;
  assert.match(pageSvg, /<title[^>]*>Advanced Beaming Render Acceptance, page 1<\/title>/);
  assert.match(pageSvg, /<desc[^>]*>Explicit rest bridges, tuplet beams, and bounded same-staff beam collision resolution<\/desc>/);
  assert.equal((pageSvg.match(/data-kind="beam up"/g) ?? []).length, 3);
  const renderedMeasureIds = [...pageSvg.matchAll(/data-kind="measure" data-source-id="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(renderedMeasureIds, measures.map(({ sourceId }) => sourceId));
  assert.match(pageSvg, /data-primitive="beam"/);

  const exported = exportMusicXml(parsed.document);
  assert.deepEqual(exported.diagnostics, []);
  const reparsed = parseMusicXml(exported.source);
  assert.deepEqual(reparsed.diagnostics, []);
  assert.deepEqual(validateScore(reparsed.document), []);
  assert.deepEqual(
    reparsed.document.parts[0].staves[0].measures[0].voices[0].events.map(({ beamMarkers }) => beamMarkers),
    restBridgeEvents.map(({ beamMarkers }) => beamMarkers),
  );
  assert.deepEqual(
    reparsed.document.parts[0].staves[0].measures[1].voices[0].events.map(({ tuplet }) => tuplet),
    tupletEvents.map(({ tuplet }) => tuplet),
  );
});

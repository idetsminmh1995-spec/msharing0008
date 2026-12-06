import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { engraveScore, layoutScore, parseMusicXml, renderScoreLayoutSvg, validateScore } from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-4-geometry.json", import.meta.url);
const pianoFixturePath = new URL("./fixtures/phase-7-piano-cross-staff.musicxml", import.meta.url);
const overlaps = (left, right) => left.x < right.x + right.width && left.x + left.width > right.x &&
  left.y < right.y + right.height && left.y + left.height > right.y;

async function expandedDocument() {
  const base = JSON.parse(await readFile(fixturePath, "utf8"));
  const sourcePart = base.parts[0];
  const sourceStaff = sourcePart.staves[0];
  const sourceMeasure = sourceStaff.measures[0];
  const makeStaff = (staffIndex) => ({
    ...sourceStaff,
    id: `render-staff-${staffIndex}`,
    name: `Render Staff ${staffIndex}`,
    measures: Array.from({ length: 6 }, (_, measureIndex) => ({
      ...sourceMeasure,
      id: `render-staff-${staffIndex}-measure-${measureIndex + 1}`,
      number: measureIndex + 1,
      directions: sourceMeasure.directions.map((direction) => ({
        ...direction,
        id: `render-staff-${staffIndex}-direction-${measureIndex + 1}`,
      })),
      voices: sourceMeasure.voices.map((voice, voiceIndex) => ({
        ...voice,
        id: `render-staff-${staffIndex}-measure-${measureIndex + 1}-voice-${voiceIndex + 1}`,
        events: voice.events.map((event) => ({
          ...event,
          id: `render-staff-${staffIndex}-measure-${measureIndex + 1}-${event.id}`,
        })),
      })),
    })),
  });
  return {
    ...base,
    id: "phase-6-layout-render",
    title: "Phase 6 Layout Render Fixture",
    parts: [
      { ...sourcePart, id: "render-part-1", name: "Piano Grand Staff", staves: [makeStaff(1), makeStaff(2)] },
      { ...sourcePart, id: "render-part-2", name: "Render Part 2", staves: [makeStaff(3)] },
    ],
  };
}

const measureIdsByPage = (page) => page.systems.flatMap((system) => system.staves.flatMap((staff) => staff.measures.map((measure) => measure.sourceId)));
const renderedMeasureIds = (svg) => Array.from(svg.matchAll(/data-kind="measure" data-source-id="([^"]+)"/g), (match) => match[1]);

test("renders page layout into page-sized SVGs with only their assigned measures and correct measure headers", async () => {
  const document = await expandedDocument();
  assert.deepEqual(validateScore(document), []);
  const geometry = engraveScore(document).geometry;
  const layoutResult = layoutScore(geometry, {
    mode: "page",
    systemWidth: 210,
    pageWidth: 260,
    pageHeight: 440,
    marginX: 20,
    marginY: 20,
    staffGap: 18,
    systemGap: 24,
  });
  const rendered = renderScoreLayoutSvg(geometry, layoutResult.layout, { document, title: "Layout Render" });

  assert.equal(rendered.mode, "page");
  assert.equal(rendered.pages.length, layoutResult.layout.pages.length);
  const allRenderedIds = [];
  for (const page of layoutResult.layout.pages) {
    const svg = rendered.pages[page.pageIndex].svg;
    const expectedIds = measureIdsByPage(page).sort();
    const actualIds = renderedMeasureIds(svg).sort();
    assert.deepEqual(actualIds, expectedIds, `page ${page.pageIndex + 1} renders exactly its laid-out measures`);
    assert.match(svg, /viewBox="0 0 260 440"/);
    for (const id of expectedIds) {
      assert.ok(svg.includes(`data-kind="measure-header" data-source-id="${id}"`), `page retains semantic header for ${id}`);
    }
    allRenderedIds.push(...actualIds);
  }
  assert.deepEqual(allRenderedIds.sort(), document.parts.flatMap((part) => part.staves.flatMap((staff) => staff.measures.map((measure) => measure.id))).sort());
});

test("keeps Horizontal layout in one continuous wide system and renders every measure", async () => {
  const document = await expandedDocument();
  const geometry = engraveScore(document).geometry;
  const measureCount = Math.max(...geometry.staves.map((staff) => staff.measures.length));
  const systemWidth = geometry.bounds.width + 100 + measureCount * 8;
  const layoutResult = layoutScore(geometry, {
    mode: "continuous",
    systemWidth,
    pageWidth: systemWidth + 80,
    pageHeight: 1000,
    marginX: 40,
    marginY: 40,
    systemGap: 0,
  });
  const rendered = renderScoreLayoutSvg(geometry, layoutResult.layout, { document });

  assert.equal(layoutResult.layout.systems.length, 1);
  assert.equal(rendered.mode, "continuous");
  assert.equal(rendered.pages.length, 1);
  assert.equal(renderedMeasureIds(rendered.pages[0].svg).length, geometry.staves.reduce((sum, staff) => sum + staff.measures.length, 0));
  assert.ok(rendered.pages[0].width > 720, "wide score remains wider than the default page system");
});

test("lays out and renders the piano cross-staff fixture with aligned treble/bass measures", async () => {
  const source = await readFile(pianoFixturePath, "utf8");
  const parsed = parseMusicXml(source);
  assert.ok(parsed.document);
  const geometryResult = engraveScore(parsed.document, { measureWidth: 180 });
  assert.equal(geometryResult.diagnostics.some(({ code }) => ["GEOMETRY_MEASURE_OVERFLOW", "GEOMETRY_COLLISION", "GEOMETRY_GRACE_COLLISION", "GEOMETRY_CROSS_STAFF_BEAM_COLLISION", "GEOMETRY_CROSS_STAFF_BEAM_UNRESOLVED", "GEOMETRY_CROSS_STAFF_BEAM_INCOMPLETE"].includes(code)), false);
  const upperVoice = geometryResult.geometry.staves[0].measures[0].voices[0];
  const lowerVoice = geometryResult.geometry.staves[1].measures[0].voices[0];
  const crossStaffBeam = upperVoice.beams.find(({ sourceId }) => sourceId.startsWith("cross-staff-beam-"));
  assert.ok(crossStaffBeam, "the marked voice is rendered as one shared cross-staff beam");
  assert.equal(crossStaffBeam.eventIds.length, 3);
  const memberStems = [...upperVoice.stems, ...lowerVoice.stems].filter(({ eventId }) => crossStaffBeam.eventIds.includes(eventId));
  assert.equal(memberStems.length, 3);
  assert.equal(new Set(memberStems.map(({ end }) => end.y)).size, 1, "all cross-staff stems meet one beam line");
  assert.ok(Math.max(...memberStems.map(({ start, end }) => Math.abs(end.y - start.y))) > 6 * 10, "the routed bass-staff stem spans the grand-staff gap");
  const layoutResult = layoutScore(geometryResult.geometry, {
    mode: "page",
    systemWidth: 430,
    pageWidth: 490,
    pageHeight: 500,
    marginX: 30,
    marginY: 30,
    staffGap: 24,
    systemGap: 32,
  });
  assert.deepEqual(layoutResult.diagnostics, []);
  assert.equal(layoutResult.layout.systems.length, 1);
  const system = layoutResult.layout.systems[0];
  assert.equal(system.staves.length, 2);
  assert.deepEqual(system.staves[0].measures.map(({ measureIndex }) => measureIndex), system.staves[1].measures.map(({ measureIndex }) => measureIndex));
  assert.deepEqual(system.staves[0].measures.map(({ bounds }) => bounds.x), system.staves[1].measures.map(({ bounds }) => bounds.x));
  const rendered = renderScoreLayoutSvg(geometryResult.geometry, layoutResult.layout, { document: parsed.document, title: "Piano cross-staff render" });
  assert.deepEqual(rendered.diagnostics, []);
  assert.equal(rendered.pages.length, 1);
  assert.match(rendered.pages[0].svg, /data-kind="staff"/);
  assert.match(rendered.pages[0].svg, /data-kind="note C4"/);
  assert.match(rendered.pages[0].svg, /data-kind="beam up"/);
  const beamElements = [...rendered.pages[0].svg.matchAll(/<g[^>]*data-kind="beam up"[^>]*data-bounds="([^"]+)"/g)];
  assert.equal(beamElements.length, 2, "primary and secondary cross-staff beams both render");
  const beamBounds = beamElements.map((match) => match[1].split(",").map(Number));
  for (const [beamX, beamY, beamWidth, beamHeight] of beamBounds) assert.ok(beamX >= 0 && beamY >= 0 && beamX + beamWidth <= rendered.pages[0].width && beamY + beamHeight <= rendered.pages[0].height, "cross-staff beam is not clipped by the page viewport");
  assert.notEqual(beamBounds[0][1], beamBounds[1][1], "secondary beam is visibly offset from the primary beam");
  assert.match(rendered.pages[0].svg, /Piano cross-staff render, page 1/);

  const collisionDocument = structuredClone(parsed.document);
  const collisionEvent = structuredClone(collisionDocument.parts[0].staves[0].measures[0].voices[0].events[0]);
  collisionEvent.id = "piano-cross-staff-collision-note";
  collisionEvent.pitch = { step: "E", alter: 0, octave: 5 };
  collisionEvent.onset = 1 / 16;
  collisionEvent.onsetPosition = { numerator: 1, denominator: 16 };
  delete collisionEvent.beamMarkers;
  delete collisionEvent.crossStaffFrom;
  collisionDocument.parts[0].staves[0].measures[0].voices.push({ id: "piano-staff-1-voice-2", events: [collisionEvent] });
  const resolvedCollision = engraveScore(collisionDocument, { measureWidth: 180 });
  const collisionMeasure = resolvedCollision.geometry.staves[0].measures[0];
  const collisionBeam = collisionMeasure.voices[0].beams.find(({ sourceId }) => sourceId.startsWith("cross-staff-beam-"));
  const collisionObstacle = collisionMeasure.voices[1].noteheads.find(({ eventId }) => eventId === collisionEvent.id);
  const baselineBeam = geometryResult.geometry.staves[0].measures[0].voices[0].beams.find(({ sourceId }) => sourceId === collisionBeam.sourceId);
  assert.ok(collisionBeam && collisionObstacle && baselineBeam);
  assert.equal(overlaps(baselineBeam.bounds, collisionObstacle.bounds), true, "the fixture obstacle intersects the original shared beam lane");
  assert.equal(overlaps(collisionBeam.bounds, collisionObstacle.bounds), false, "the bounded resolver shifts the shared beam clear of the unrelated notehead");
  assert.notEqual(collisionBeam.bounds.y, baselineBeam.bounds.y);
  const beamShift = collisionBeam.bounds.y - baselineBeam.bounds.y;
  for (const eventId of collisionBeam.eventIds) {
    const oldStem = geometryResult.geometry.staves.flatMap(({ measures }) => measures[0].voices.flatMap(({ stems }) => stems)).find(({ eventId: id }) => id === eventId);
    const newStaff = resolvedCollision.geometry.staves.find(({ measures }) => measures[0]?.voices.some(({ stems }) => stems.some(({ eventId: id }) => id === eventId)));
    const newMeasure = newStaff?.measures[0];
    const newStem = newMeasure?.voices.flatMap(({ stems }) => stems).find(({ eventId: id }) => id === eventId);
    assert.ok(oldStem && newStem, `cross-staff member ${eventId} retains its stem`);
    assert.equal(newStem.end.x, oldStem.end.x);
    assert.equal(newStem.end.y, oldStem.end.y + beamShift, `stem ${eventId} follows the shifted shared beam lane`);
    assert.equal(newMeasure.bounds.x <= newStem.bounds.x && newMeasure.bounds.x + newMeasure.bounds.width >= newStem.bounds.x + newStem.bounds.width, true);
    assert.equal(newMeasure.bounds.y <= newStem.bounds.y && newMeasure.bounds.y + newMeasure.bounds.height >= newStem.bounds.y + newStem.bounds.height, true);
  }
  assert.equal(collisionMeasure.bounds.x <= collisionBeam.bounds.x && collisionMeasure.bounds.x + collisionMeasure.bounds.width >= collisionBeam.bounds.x + collisionBeam.bounds.width, true);
  assert.equal(collisionMeasure.bounds.y <= collisionBeam.bounds.y && collisionMeasure.bounds.y + collisionMeasure.bounds.height >= collisionBeam.bounds.y + collisionBeam.bounds.height, true);
  assert.equal(resolvedCollision.diagnostics.some(({ code }) => code === "GEOMETRY_CROSS_STAFF_BEAM_COLLISION"), false);
  const repeatedCollision = engraveScore(collisionDocument, { measureWidth: 180 });
  assert.deepEqual(resolvedCollision, repeatedCollision);

  const stemCollisionDocument = structuredClone(parsed.document);
  const stemCollisionEvent = structuredClone(stemCollisionDocument.parts[0].staves[0].measures[0].voices[0].events[0]);
  stemCollisionEvent.id = "piano-cross-staff-stem-collision-note";
  stemCollisionEvent.pitch = { step: "F", alter: 0, octave: 4 };
  stemCollisionEvent.onset = 1 / 10;
  stemCollisionEvent.onsetPosition = { numerator: 1, denominator: 10 };
  delete stemCollisionEvent.beamMarkers;
  delete stemCollisionEvent.crossStaffFrom;
  stemCollisionDocument.parts[0].staves[0].measures[0].voices.push({ id: "piano-staff-1-voice-2", events: [stemCollisionEvent] });
  const unresolvedCollision = engraveScore(stemCollisionDocument, { measureWidth: 180 });
  assert.ok(unresolvedCollision.diagnostics.some(({ code, message }) => code === "GEOMETRY_CROSS_STAFF_BEAM_COLLISION" && message.includes("bounded vertical separation was unsuccessful")), "an obstacle that blocks a routed stem through the staff gap remains explicitly diagnosed");
  assert.ok(unresolvedCollision.geometry.staves[0].measures[0].voices[0].beams.some(({ sourceId }) => sourceId.startsWith("cross-staff-beam-")), "unresolved collisions retain the original beam geometry");
  assert.ok(unresolvedCollision.geometry.staves.some(({ measures }) => measures[0]?.voices.some(({ stems }) => stems.some(({ eventId }) => eventId === stemCollisionDocument.parts[0].staves[1].measures[0].voices[0].events[0].id))), "unresolved collisions retain the routed member stems");
});

test("enforces the bounded piano policy across independent voices and staff references", async () => {
  const source = await readFile(pianoFixturePath, "utf8");
  const parsed = parseMusicXml(source);
  assert.ok(parsed.document);
  const piano = structuredClone(parsed.document);
  piano.parts[0].instrument = { name: "Piano", family: "keyboard" };
  assert.deepEqual(validateScore(piano), []);

  const independentVoice = structuredClone(piano);
  const lowerMeasure = independentVoice.parts[0].staves[1].measures[0];
  lowerMeasure.voices = [...lowerMeasure.voices, {
    id: "part-1-measure-1-staff-2-voice-2",
    events: [
      { kind: "note", id: "piano-independent-voice-2-a", duration: { numerator: 1, denominator: 16 }, onsetPosition: { numerator: 0, denominator: 1 }, pitch: { step: "G", alter: 0, octave: 2 } },
      { kind: "note", id: "piano-independent-voice-2-b", duration: { numerator: 1, denominator: 16 }, onsetPosition: { numerator: 1, denominator: 16 }, pitch: { step: "A", alter: 0, octave: 2 } },
    ],
  }];
  assert.deepEqual(validateScore(independentVoice), []);
  const independentGeometry = engraveScore(independentVoice, { measureWidth: 180 });
  assert.equal(independentGeometry.diagnostics.some(({ code }) => code === "GEOMETRY_CROSS_STAFF_BEAM_UNRESOLVED"), false);
  assert.ok(independentGeometry.geometry.staves[1].measures[0].voices.length >= 2);

  const invalidSource = structuredClone(piano);
  invalidSource.parts[0].staves[0].measures[0].voices[0].events[0].crossStaffFrom = 3;
  assert.ok(validateScore(invalidSource).some(({ code }) => code === "CROSS_STAFF_SOURCE_OUT_OF_RANGE"));

  const misaligned = structuredClone(piano);
  misaligned.parts[0].staves[1].measures = misaligned.parts[0].staves[1].measures.slice(0, 1);
  assert.ok(validateScore(misaligned).some(({ code }) => code === "KEYBOARD_STAFF_MEASURE_MISMATCH"));

  const tooManyStaves = structuredClone(piano);
  tooManyStaves.parts[0].staves = [...tooManyStaves.parts[0].staves, structuredClone(tooManyStaves.parts[0].staves[1])];
  assert.ok(validateScore(tooManyStaves).some(({ code }) => code === "UNSUPPORTED_KEYBOARD_STAFF_LAYOUT"));
});

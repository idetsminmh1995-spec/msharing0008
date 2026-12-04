import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { engraveScore, layoutScore, parseMusicXml, renderScoreLayoutSvg, validateScore } from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-4-geometry.json", import.meta.url);
const pianoFixturePath = new URL("./fixtures/phase-7-piano-cross-staff.musicxml", import.meta.url);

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
  assert.equal(geometryResult.diagnostics.some(({ code }) => ["GEOMETRY_MEASURE_OVERFLOW", "GEOMETRY_COLLISION", "GEOMETRY_GRACE_COLLISION"].includes(code)), false);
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
  assert.match(rendered.pages[0].svg, /data-kind="note C5"/);
  assert.match(rendered.pages[0].svg, /Piano cross-staff render, page 1/);
});

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { engraveScore, layoutScore, validateScore } from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-4-geometry.json", import.meta.url);

async function expandedDocument() {
  const base = JSON.parse(await readFile(fixturePath, "utf8"));
  const sourcePart = base.parts[0];
  const sourceStaff = sourcePart.staves[0];
  const sourceMeasure = sourceStaff.measures[0];
  const makeStaff = (staffIndex) => ({
    ...sourceStaff,
    id: `layout-staff-${staffIndex}`,
    name: `Layout Staff ${staffIndex}`,
    measures: Array.from({ length: 6 }, (_, measureIndex) => ({
      ...sourceMeasure,
      id: `layout-staff-${staffIndex}-measure-${measureIndex + 1}`,
      number: measureIndex + 1,
      directions: sourceMeasure.directions.map((direction) => ({
        ...direction,
        id: `layout-staff-${staffIndex}-direction-${measureIndex + 1}`,
      })),
      voices: sourceMeasure.voices.map((voice, voiceIndex) => ({
        ...voice,
        id: `layout-staff-${staffIndex}-measure-${measureIndex + 1}-voice-${voiceIndex + 1}`,
        events: voice.events.map((event) => ({
          ...event,
          id: `layout-staff-${staffIndex}-measure-${measureIndex + 1}-${event.id}`,
        })),
      })),
    })),
  });
  return {
    ...base,
    id: "phase-6-layout",
    title: "Phase 6 Layout Fixture",
    parts: [
      { ...sourcePart, id: "layout-part-1", name: "Layout Part 1", staves: [makeStaff(1)] },
      { ...sourcePart, id: "layout-part-2", name: "Layout Part 2", staves: [makeStaff(2)] },
    ],
  };
}

test("packs an owned multi-staff score into deterministic systems and continuous bounds", async () => {
  const document = await expandedDocument();
  assert.deepEqual(validateScore(document), []);
  const geometry = engraveScore(document).geometry;
  const options = { mode: "continuous", systemWidth: 210, pageWidth: 260, marginX: 20, marginY: 20, staffGap: 18, systemGap: 24 };
  const first = layoutScore(geometry, options);
  const second = layoutScore(geometry, options);
  assert.deepEqual(first, second);
  assert.deepEqual(first.diagnostics, []);
  assert.equal(first.layout.mode, "continuous");
  assert.equal(first.layout.systems.length, 6);
  assert.equal(first.layout.pages.length, 1);
  assert.deepEqual(first.layout.systems.map(({ measureStart, measureEnd }) => [measureStart, measureEnd]), [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]]);
  assert.equal(first.layout.systems[0].staves.length, 2);
  assert.ok(first.layout.bounds.width > 0);
  assert.ok(first.layout.bounds.height > first.layout.systems[0].bounds.height);
});

test("packs systems into pages without reordering measures and reports page bounds", async () => {
  const document = await expandedDocument();
  const geometry = engraveScore(document).geometry;
  const result = layoutScore(geometry, {
    mode: "page",
    systemWidth: 210,
    pageWidth: 260,
    pageHeight: 280,
    marginX: 20,
    marginY: 20,
    staffGap: 18,
    systemGap: 24,
  });
  assert.deepEqual(result.diagnostics, []);
  assert.equal(result.layout.pages.length, 6);
  assert.deepEqual(result.layout.pages.map((page) => page.systems[0]?.measureStart), [0, 1, 2, 3, 4, 5]);
  assert.ok(result.layout.pages.every((page) => page.width === 260 && page.height === 280));
  assert.ok(result.layout.systems.every((system) => system.pageIndex >= 0 && system.pageIndex < 6));
});

test("reports a stable measure-count mismatch without dropping available geometry", async () => {
  const document = await expandedDocument();
  const geometry = engraveScore(document).geometry;
  const shortened = {
    ...geometry,
    staves: geometry.staves.map((staff, index) => index === 1 ? { ...staff, measures: staff.measures.slice(0, 5) } : staff),
  };
  const result = layoutScore(shortened, { systemWidth: 210 });
  assert.deepEqual(result.diagnostics.map(({ code }) => code), ["LAYOUT_MEASURE_COUNT_MISMATCH"]);
  assert.equal(result.layout.systems.at(-1)?.measureStart, 5);
  assert.equal(result.layout.systems.at(-1)?.staves[1]?.measures.length, 0);
});

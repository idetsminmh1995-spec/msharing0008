import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { clefGlyph, layoutScore, readMusicFile } from "../dist/index.js";
import { corpusFiles } from "./corpus-metrics.mjs";

const corpusRoot = fileURLToPath(new URL("./corpus", import.meta.url));
const entries = corpusFiles(corpusRoot);

function effectiveClefs(staff) {
  let current = staff.measures[0]?.attributes?.clef;
  return staff.measures.map((measure) => {
    if (measure.attributes?.clef !== undefined) current = measure.attributes.clef;
    return { start: current, changes: measure.attributes?.clefChanges ?? [] };
  });
}

function clefLine(clef) {
  return clef?.line !== undefined && clef.line > 0 ? clef.line : clef?.sign === "F" ? 4 : clef?.sign === "C" ? 3 : 2;
}

function clefY(staffLayout, clef) {
  return clef?.sign === "G" || clef?.sign === "F" || clef?.sign === "C"
    ? staffLayout.y + (staffLayout.lines - clefLine(clef)) * staffLayout.lineSpacing
    : staffLayout.y + ((staffLayout.lines - 1) / 2) * staffLayout.lineSpacing;
}

test("corpus clefs match each staff's effective clef and line", () => {
  for (const entry of entries) {
    const read = readMusicFile(new Uint8Array(readFileSync(entry.path)), { filename: entry.name });
    const layout = layoutScore(read.score);
    const staffRecords = new Map();
    for (const part of read.score.parts) {
      for (const staff of part.staves) staffRecords.set(`${part.id}:${staff.number}`, { staff, clefs: effectiveClefs(staff) });
    }
    for (const symbol of layout.symbols.filter((candidate) => candidate.kind === "clef")) {
      const record = staffRecords.get(`${symbol.partId}:${symbol.staffNumber}`);
      assert.ok(record !== undefined, `${entry.key} clef has no staff ${symbol.partId}:${symbol.staffNumber}`);
      const clefs = record.clefs[symbol.measureIndex];
      assert.ok(clefs !== undefined, `${entry.key} clef has no measure ${symbol.measureIndex}`);
      const expected = [clefs.start, ...clefs.changes.map((change) => change.clef)];
      const expectedGlyphs = expected.map((clef) => clefGlyph(clef, record.staff.lines)).filter((glyph) => glyph !== undefined);
      assert.ok(expectedGlyphs.includes(symbol.glyphName), `${entry.key} measure ${symbol.measureIndex} staff ${symbol.staffNumber} drew ${symbol.glyphName}, expected ${expectedGlyphs.join(" or ")}`);
      const staffLayout = layout.staves.find((candidate) => candidate.partId === symbol.partId && candidate.staffNumber === symbol.staffNumber && candidate.systemIndex === symbol.systemIndex);
      assert.ok(staffLayout !== undefined, `${entry.key} clef has no staff layout`);
      const staffCenter = staffLayout.y + ((staffLayout.lines ?? 5) - 1) * staffLayout.lineSpacing / 2;
      const scaledTablatureClef = symbol.scale !== undefined && Math.abs(symbol.y - staffCenter) <= 0.1;
      assert.ok(expected.some((clef) => clefGlyph(clef, record.staff.lines) === symbol.glyphName && (Math.abs(clefY(staffLayout, clef) - symbol.y) < 0.01 || scaledTablatureClef)), `${entry.key} measure ${symbol.measureIndex} staff ${symbol.staffNumber} clef is off its declared line`);
    }
    for (const staffLayout of layout.staves) {
      const record = staffRecords.get(`${staffLayout.partId}:${staffLayout.staffNumber}`);
      assert.ok(record !== undefined);
      const system = layout.systems.find((candidate) => candidate.index === staffLayout.systemIndex);
      assert.ok(system !== undefined);
      for (const [position, measureIndex] of system.measureIndexes.entries()) {
        const clefs = record.clefs[measureIndex];
        assert.ok(clefs !== undefined);
        if (position === 0) {
          const glyph = clefGlyph(clefs.start, record.staff.lines);
          assert.ok(layout.symbols.some((symbol) => symbol.kind === "clef" && symbol.partId === staffLayout.partId && symbol.staffNumber === staffLayout.staffNumber && symbol.systemIndex === staffLayout.systemIndex && symbol.measureIndex === measureIndex && symbol.glyphName === glyph), `${entry.key} system ${staffLayout.systemIndex} staff ${staffLayout.staffNumber} has no opening clef`);
        }
        for (const change of clefs.changes) {
          const glyph = clefGlyph(change.clef, record.staff.lines);
          assert.ok(layout.symbols.some((symbol) => symbol.kind === "clef" && symbol.partId === staffLayout.partId && symbol.staffNumber === staffLayout.staffNumber && symbol.measureIndex === measureIndex && symbol.glyphName === glyph), `${entry.key} measure ${measureIndex} staff ${staffLayout.staffNumber} has no clef change ${glyph}`);
        }
      }
    }
  }
});

test("corpus tie spans start and end on the tied noteheads", () => {
  for (const entry of entries) {
    const read = readMusicFile(new Uint8Array(readFileSync(entry.path)), { filename: entry.name });
    const layout = layoutScore(read.score);
    const headById = new Map(layout.events.flatMap((event) => event.noteheads).map((head) => [head.sourceId, head]));
    const eventByHead = new Map();
    for (const event of layout.events) for (const head of event.noteheads) eventByHead.set(head.sourceId, event);
    const tieStarts = new Set();
    for (const part of read.score.parts) {
      for (const staff of part.staves) {
        for (const measure of staff.measures) {
          for (const voice of measure.voices) {
            for (const event of voice.events) {
              if (event.kind === "note" && event.tie?.start === true) tieStarts.add(event.id);
              if (event.kind === "chord") for (const tone of event.tones) if (tone.tie?.start === true) tieStarts.add(tone.id);
            }
          }
        }
      }
    }
    const ties = layout.spans.filter((span) => span.kind === "tie");
    for (const tie of ties) {
      const from = headById.get(tie.fromSourceId);
      const to = headById.get(tie.toSourceId);
      assert.ok(from !== undefined && to !== undefined, `${entry.key} tie ${tie.fromSourceId} -> ${tie.toSourceId} has no notehead`);
      assert.equal(from.pitch, to.pitch, `${entry.key} tie ${tie.fromSourceId} -> ${tie.toSourceId} joins different pitches`);
      const sourceEvent = eventByHead.get(tie.fromSourceId);
      const targetEvent = eventByHead.get(tie.toSourceId);
      assert.ok(sourceEvent !== undefined && targetEvent !== undefined);
      const expectedY1 = tie.fromSystemIndex === sourceEvent.systemIndex ? from.y : to.y;
      const expectedY2 = tie.toSystemIndex === targetEvent.systemIndex ? to.y : from.y;
      assert.ok(Math.abs(tie.y1 - expectedY1) < 1e-9, `${entry.key} tie starts at the wrong height`);
      assert.ok(Math.abs(tie.y2 - expectedY2) < 1e-9, `${entry.key} tie ends at the wrong height`);
      assert.ok(tie.x1 <= tie.x2, `${entry.key} tie runs backwards`);
      if (tie.fromSystemIndex === sourceEvent.systemIndex) {
        const expectedX1 = from.x + from.bBox.bBoxNE[0] + 0.12;
        assert.ok(Math.abs(tie.x1 - expectedX1) < 0.01, `${entry.key} tie does not start at the source notehead`);
      }
      if (tie.toSystemIndex === targetEvent.systemIndex) {
        const expectedX2 = to.x + to.bBox.bBoxSW[0] - 0.12;
        assert.ok(Math.abs(tie.x2 - expectedX2) < 0.01, `${entry.key} tie does not end at the target notehead`);
      }
      if (sourceEvent.stem?.direction === "up") assert.equal(tie.placement, "below", `${entry.key} stem-up tie must be below`);
      else assert.equal(tie.placement, undefined, `${entry.key} stem-down or stemless tie must be above`);
    }
    for (const start of tieStarts) {
      if (eventByHead.get(start)?.tablature === true) continue;
      assert.ok(ties.some((tie) => tie.fromSourceId === start), `${entry.key} tie start ${start} has no span`);
    }
  }
});

test("corpus bend marks keep the parsed semitone value", () => {
  const entry = entries.find((candidate) => candidate.key === "guitarpro/bends.gp4");
  assert.ok(entry !== undefined);
  const read = readMusicFile(new Uint8Array(readFileSync(entry.path)), { filename: entry.name });
  const bends = read.score.parts[0].staves[0].measures.flatMap((measure) => measure.voices.flatMap((voice) => voice.events))
    .flatMap((event) => (event.guitarTechniques ?? []).filter((technique) => technique.kind === "bend").map((technique) => ({ sourceId: event.id, alter: technique.alter })));
  assert.deepEqual(bends.map((bend) => bend.alter), [2, 2, 6]);
  const layout = layoutScore(read.score);
  const marks = layout.marks.filter((mark) => mark.shape === "bend");
  assert.deepEqual(marks.map((mark) => mark.sourceId), bends.map((bend) => bend.sourceId));
  assert.deepEqual(marks.map((mark) => mark.value), bends.map((bend) => bend.alter === 6 ? "2" : "full"));
  for (const mark of marks) {
    const event = layout.events.find((candidate) => candidate.sourceId === mark.sourceId);
    assert.ok(event !== undefined);
    assert.ok(Math.abs(mark.x - event.x) <= 0.1 && mark.x2 > mark.x && mark.y2 < mark.y, "a bend arrow must rise from its note");
  }
});

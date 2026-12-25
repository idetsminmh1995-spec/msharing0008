import assert from "node:assert/strict";
import test from "node:test";
import {
  BRAVURA_METADATA,
  fraction, layoutScore, makeAttributes, makeClef, makeInstrument, makeKey, makeMeasure,
  makeNote, makePart, makePitch, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration,
  noteheadGlyphFor,
} from "../dist/index.js";
import { STEM_THICKNESS, flagAttachmentFor, stemAttachmentFor, stemHeadFor } from "../dist/layout/stem-anchor.js";
import { percussionFixtureScore } from "./percussion-fixture.mjs";

const LABELS = ["normal", "x", "cross", "diamond", "arrow down", "arrow up", "circled", "circled large", "triangle", "inverted triangle", "slash", "square", "none", "circle-x"];
const BASES = [1, 2, 4];
const GLYPHS = [...new Set(BASES.flatMap((base) => LABELS.map((label) => noteheadGlyphFor(base, label))))];

function scoreFor(notehead, stem, base, cue = false, pitch = makePitch("C", 0, 5)) {
  const note = makeNote({
    id: "n1", position: fraction(0, 4), writtenDuration: makeWrittenDuration(base),
    pitch, notehead, stem, ...(cue ? { cue: true } : {}),
  });
  return makeScore({
    id: "stem-anchor", title: "Stem anchor",
    instruments: [makeInstrument({ id: "i1", name: "Piano" })],
    parts: [makePart({
      id: "p1", name: "Piano",
      staves: [makeStaff({
        id: "s1", number: 1,
        measures: [makeMeasure({
          id: "m1", number: "1",
          attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) }),
          voices: [makeVoice({ id: "v1", number: 1, events: [note] })],
        })],
      })],
    })],
  });
}

test("A4: every notehead glyph attaches at its Bravura stem anchor", () => {
  for (const glyphName of GLYPHS) {
    const bBox = BRAVURA_METADATA.glyphBBoxes[glyphName] ?? { bBoxNE: [1, 1], bBoxSW: [0, -1] };
    const anchors = BRAVURA_METADATA.glyphsWithAnchors[glyphName] ?? {};
    for (const direction of ["up", "down"]) {
      for (const scale of [1, 0.7]) {
        const head = { x: 9.7446, y: 17.5, bBox, scale };
        const thickness = STEM_THICKNESS * scale;
        const attachment = stemAttachmentFor(head, anchors, direction, thickness, 1);
        const anchor = anchors[direction === "up" ? "stemUpSE" : "stemDownNW"];
        if (anchor === undefined) {
          assert.equal(attachment.anchored, false, `${glyphName} ${direction} must report its fallback`);
          assert.equal(attachment.x, head.x + (direction === "up" ? bBox.bBoxNE[0] : bBox.bBoxSW[0]) * scale);
          assert.equal(attachment.y, head.y);
          continue;
        }
        assert.equal(attachment.anchored, true);
        assert.ok(Math.abs(attachment.x - (head.x + anchor[0] * scale + (direction === "up" ? -thickness / 2 : thickness / 2))) <= 0.01, `${glyphName} ${direction} scale ${scale} x`);
        assert.ok(Math.abs(attachment.y - (head.y - anchor[1] * scale)) <= 0.01, `${glyphName} ${direction} scale ${scale} y`);
      }
    }
  }
  const xBlack = stemAttachmentFor({ x: 9.7446, y: 17.5, bBox: BRAVURA_METADATA.glyphBBoxes.noteheadXBlack }, BRAVURA_METADATA.glyphsWithAnchors.noteheadXBlack, "up", STEM_THICKNESS, 1);
  assert.equal(xBlack.y, 17.5 - 0.444, "noteheadXBlack stem up must end exactly 0.444 above its centre");
  assert.equal(xBlack.x, 9.7446 + 1.16 - STEM_THICKNESS / 2, "noteheadXBlack stem centre must sit half a stroke inside the anchor");
});

test("A4: laid-out black heads use the anchor for every direction, duration and scale", () => {
  for (const label of LABELS) {
    for (const stem of ["up", "down"]) {
      for (const base of [4, 8, 16]) {
        for (const cue of [false, true]) {
          const layout = layoutScore(scoreFor(label, stem, base, cue));
          const event = layout.events.find((candidate) => candidate.eventId === "n1");
          assert.ok(event?.stem !== undefined, `${label} ${stem} ${base} ${cue ? "cue" : "normal"} has no stem`);
          const head = stemHeadFor(event.noteheads, stem);
          assert.ok(head !== undefined);
          const staff = layout.staves.find((candidate) => candidate.partId === event.partId && candidate.staffNumber === event.staffNumber);
          const lineSpacing = staff?.lineSpacing ?? 1;
          const thickness = STEM_THICKNESS * lineSpacing * (cue ? 0.7 : 1);
          const expected = stemAttachmentFor(head, BRAVURA_METADATA.glyphsWithAnchors[head.glyphName] ?? {}, stem, thickness, lineSpacing);
          const actualY = stem === "up" ? event.stem.y2 : event.stem.y1;
          assert.ok(Math.abs(event.stem.x - expected.x) <= 0.01, `${label} ${stem} ${base} ${cue ? "cue" : "normal"} stem x ${event.stem.x} != ${expected.x}`);
          assert.ok(Math.abs(actualY - expected.y) <= 0.01, `${label} ${stem} ${base} ${cue ? "cue" : "normal"} stem y ${actualY} != ${expected.y}`);
          if (head.glyphName === "noteheadXBlack" && stem === "up" && !cue) {
            assert.equal(actualY, head.y - 0.444, "x head stem up ends at its Bravura anchor");
          }
          if (expected.anchored === false) {
            assert.ok(layout.diagnostics.some((diagnostic) => diagnostic.code === "STEM_ANCHOR_FALLBACK"), `${head.glyphName} must report the fallback`);
          }
        }
      }
    }
  }
});

test("A5: the drawn stem rectangle never enters the head below its anchor", () => {
  for (const label of ["x", "diamond", "triangle", "circle-x", "cross", "slash"]) {
    for (const stem of ["up", "down"]) {
      const layout = layoutScore(scoreFor(label, stem, 4));
      const event = layout.events.find((candidate) => candidate.eventId === "n1");
      assert.ok(event?.stem !== undefined);
      const head = stemHeadFor(event.noteheads, stem);
      assert.ok(head !== undefined);
      const anchor = BRAVURA_METADATA.glyphsWithAnchors[head.glyphName]?.[stem === "up" ? "stemUpSE" : "stemDownNW"];
      assert.ok(anchor !== undefined, `${head.glyphName} has no ${stem} anchor`);
      const stemLeft = event.stem.x - event.stem.thickness / 2;
      const stemRight = event.stem.x + event.stem.thickness / 2;
      const stemTop = Math.min(event.stem.y1, event.stem.y2);
      const stemBottom = Math.max(event.stem.y1, event.stem.y2);
      const anchorY = head.y - anchor[1];
      if (stem === "up") {
        assert.ok(stemBottom <= anchorY + 1e-9, `${label} up stem bottom ${stemBottom} enters the head below ${anchorY}`);
        assert.ok(stemRight <= head.x + anchor[0] + 1e-9, `${label} up stem right edge ${stemRight} enters the head`);
      } else {
        assert.ok(stemTop >= anchorY - 1e-9, `${label} down stem top ${stemTop} enters the head above ${anchorY}`);
        assert.ok(stemLeft >= head.x + anchor[0] - 1e-9, `${label} down stem left edge ${stemLeft} enters the head`);
      }
    }
  }
});

test("B2: ledger lines extend from the head's own bbox by Bravura's legerLineExtension", () => {
  const extension = Number(BRAVURA_METADATA.engravingDefaults.legerLineExtension);
  for (const label of ["x", "diamond", "triangle", "circle-x", "cross", "slash", "square", "arrow up"]) {
    for (const pitch of [makePitch("C", 0, 6), makePitch("C", 0, 3)]) {
      const layout = layoutScore(scoreFor(label, "up", 4, false, pitch));
      const event = layout.events.find((candidate) => candidate.eventId === "n1");
      assert.ok(event?.ledgerLines.length !== 0, `${label} ${pitch.octave} has no ledger line`);
      const head = event.noteheads[0];
      const expectedLeft = head.x + head.bBox.bBoxSW[0] * (head.scale ?? 1) - extension;
      const expectedRight = head.x + head.bBox.bBoxNE[0] * (head.scale ?? 1) + extension;
      for (const line of event.ledgerLines) {
        assert.ok(Math.abs(line.x1 - expectedLeft) <= 1e-9, `${label} ledger left ${line.x1} != ${expectedLeft}`);
        assert.ok(Math.abs(line.x2 - expectedRight) <= 1e-9, `${label} ledger right ${line.x2} != ${expectedRight}`);
      }
    }
  }
});

test("B1: the percussion table and 16th groove use the same stem, beam and flag junctions", () => {
  const layout = layoutScore(percussionFixtureScore());
  const groups = new Map();
  for (const event of layout.events) {
    if (event.stem === undefined) continue;
    const key = `${event.stem.direction}:${event.stem.x}:${event.stem.y1}:${event.stem.y2}:${event.stem.thickness}`;
    const group = groups.get(key) ?? [];
    group.push(event);
    groups.set(key, group);
  }
  for (const events of groups.values()) {
    const stem = events[0].stem;
    const direction = stem.direction;
    const heads = events.flatMap((event) => event.noteheads);
    const head = stemHeadFor(heads, direction);
    assert.ok(head !== undefined);
    const expected = stemAttachmentFor(head, BRAVURA_METADATA.glyphsWithAnchors[head.glyphName] ?? {}, direction, stem.thickness, 1);
    assert.ok(Math.abs(stem.x - expected.x) <= 0.01, `stem x ${stem.x} != ${expected.x}`);
    const anchorY = direction === "up" ? stem.y2 : stem.y1;
    const beamed = events.some((event) => layout.beams.some((beam) => beam.eventIds.includes(event.eventId)));
    if (!beamed) assert.ok(Math.abs(anchorY - expected.y) <= 0.01, `stem ${events[0].sourceId} y ${anchorY} != ${expected.y}`);
    for (const event of events) {
      for (const flag of event.flags) {
        const tip = direction === "up" ? stem.y1 : stem.y2;
        const flagAnchor = flagAttachmentFor(BRAVURA_METADATA.glyphsWithAnchors[flag.glyphName] ?? {}, direction, stem.x + stem.thickness / 2, tip, flag.scale ?? 1, 1);
        assert.ok(Math.abs(flag.x - flagAnchor.x) <= 0.01, `${event.sourceId} flag x ${flag.x} != ${flagAnchor.x}`);
        assert.ok(Math.abs(flag.y - flagAnchor.y) <= 0.01, `${event.sourceId} flag y ${flag.y} != ${flagAnchor.y}`);
      }
    }
  }
});

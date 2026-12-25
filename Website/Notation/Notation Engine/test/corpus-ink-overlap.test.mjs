import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { layoutScore, readMusicFile } from "../dist/index.js";
import { corpusFiles } from "./corpus-metrics.mjs";

const bravura = JSON.parse(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.json", import.meta.url)), "utf8"));
const root = fileURLToPath(new URL("./corpus", import.meta.url));

// Each entry is an existing, reviewed overlap. A new pair kind fails with max 0;
// an existing kind that grows fails its recorded ceiling. The reason is what the
// allow-list is for: these are not silently accepted.
const ALLOWED = new Map([
  ["accidental|dot", { max: 14, reason: "simultaneous voices: the voice offset separates noteheads, not their augmentation dots" }],
  ["accidental|accidental", { max: 12, reason: "simultaneous voices at one onset share an accidental column; the noteheads are separated" }],
  ["tempo|text", { max: 7, reason: "a tempo glyph and the tempo-change text at the same position are one label, not two glyphs" }],
  ["accidental|flag", { max: 7, reason: "simultaneous voices: a flag from one voice can reach the other voice's accidental column; the stem now runs 3.5 spaces from the notehead anchor, so one cue-size flag tail reaches the next accidental column" }],
  ["accidental|rest", { max: 4, reason: "simultaneous voices: a rest and the other voice's accidental share the onset" }],
  ["dot|flag", { max: 5, reason: "simultaneous voices: an augmentation dot and the other voice's flag share the onset; the stem now runs 3.5 spaces from the notehead anchor, so one cue-size flag tail reaches the next dot" }],
  ["dot|rest", { max: 3, reason: "simultaneous voices: a dotted note and the other voice's rest share the onset" }],
  ["clef|rest", { max: 1, reason: "a mid-measure clef and a rest at the same position; the rest is shifted by its voice, not by the clef" }],
  ["flag|flag", { max: 1, reason: "two voices' flags at one onset; the stems are separated but the flags reach the same column" }],
  ["clef|flag", { max: 1, reason: "a clef change and the following voice's flag at the same position" }],
  ["flag|rest", { max: 1, reason: "a flag and the other voice's rest at one onset" }],
  ["text|text", { max: 1, reason: "two direction texts at one position; direction stacking is not applied to this pair" }],
  ["accidental|text", { max: 1, reason: "a crescendo text and the accidental of a simultaneous voice" }],
  ["clef|text", { max: 1, reason: "guitar setup text starts at the clef's x on the first system" }],
  ["accidental|notehead", { max: 41, reason: "simultaneous voices: one voice's accidental reaches the other voice's notehead" }],
  ["clef|notehead", { max: 6, reason: "a mid-measure clef change and a note at the same position" }],
  ["dot|notehead", { max: 251, reason: "simultaneous voices: an augmentation dot reaches the other voice's notehead" }],
  ["flag|notehead", { max: 396, reason: "a flag's Bravura bBox includes the stem-side hook; the glyph is anchored at the stem tip" }],
  ["notehead|notehead", { max: 171, reason: "chord tones a second apart share one x; notehead column shifting is still open work" }],
  ["notehead|rest", { max: 5, reason: "simultaneous voices: a rest reaches the other voice's notehead" }],
]);

function glyphBox(glyphName, x, y, scale = 1) {
  const bBox = bravura.glyphBBoxes[glyphName];
  if (bBox === undefined) return undefined;
  return {
    left: x + bBox.bBoxSW[0] * scale,
    right: x + bBox.bBoxNE[0] * scale,
    top: y - bBox.bBoxNE[1] * scale,
    bottom: y - bBox.bBoxSW[1] * scale,
  };
}

function textBox(x, y, text) {
  const width = Math.max(0.8, text.length * 1.1 * 0.62);
  return { left: x, right: x + width, top: y - 1.1, bottom: y + 1.1 * 0.25 };
}

function boxesFor(entry) {
  const read = readMusicFile(new Uint8Array(readFileSync(entry.path)), { filename: entry.name });
  assert.ok(read.score, `${entry.key} produced no score`);
  const layout = layoutScore(read.score);
  const boxes = [];
  const push = (box, kind, id, event) => {
    if (box === undefined) return;
    boxes.push({ ...box, kind, id, part: event.partId, staff: event.staffNumber, page: event.pageIndex, measure: event.measureIndex });
  };
  for (const event of layout.events) {
    for (const notehead of event.noteheads) push({ ...notehead.bBox, left: notehead.x + notehead.bBox.bBoxSW[0] * (notehead.scale ?? 1), right: notehead.x + notehead.bBox.bBoxNE[0] * (notehead.scale ?? 1), top: notehead.y - notehead.bBox.bBoxNE[1] * (notehead.scale ?? 1), bottom: notehead.y - notehead.bBox.bBoxSW[1] * (notehead.scale ?? 1) }, "notehead", event.eventId, event);
    for (const accidental of event.accidentals ?? []) push(glyphBox(accidental.glyphName, accidental.x, accidental.y), "accidental", event.eventId, event);
    for (const dot of event.dots ?? []) push(glyphBox(dot.glyphName, dot.x, dot.y, dot.scale ?? 1), "dot", event.eventId, event);
    for (const flag of event.flags ?? []) push(glyphBox(flag.glyphName, flag.x, flag.y, flag.scale ?? 1), "flag", event.eventId, event);
    if (event.restGlyph !== undefined) push(glyphBox(event.restGlyph, event.x, event.y), "rest", event.eventId, event);
  }
  for (const symbol of layout.symbols) {
    const event = { partId: symbol.partId, staffNumber: symbol.staffNumber, pageIndex: symbol.pageIndex, measureIndex: symbol.measureIndex };
    if (symbol.glyphName !== undefined) push(glyphBox(symbol.glyphName, symbol.x, symbol.y, symbol.scale ?? 1), symbol.kind, `symbol:${symbol.kind}`, event);
    else if (symbol.text !== undefined) push(textBox(symbol.x, symbol.y, symbol.text), "text", `text:${symbol.kind}`, event);
  }
  for (const mark of layout.marks) {
    const event = { partId: mark.partId, staffNumber: mark.staffNumber, pageIndex: mark.pageIndex, measureIndex: mark.measureIndex };
    if (mark.glyphName !== undefined) push(glyphBox(mark.glyphName, mark.x, mark.y, mark.glyphScale ?? 1), "mark", `mark:${mark.kind}`, event);
    else if (mark.value !== undefined) push(textBox(mark.x, mark.y, mark.value), "marktext", `mark:${mark.kind}`, event);
  }
  return { key: entry.key, boxes: boxes.filter((box) => Number.isFinite(box.left) && Number.isFinite(box.right) && Number.isFinite(box.top) && Number.isFinite(box.bottom)) };
}

function overlaps(left, right) {
  return left.left < right.right - 0.01 && right.left < left.right - 0.01 && left.top < right.bottom - 0.01 && right.top < left.bottom - 0.01;
}

test("corpus glyph and text ink has no unlisted overlap", () => {
  const counts = new Map();
  const unexpected = [];
  for (const entry of corpusFiles(root)) {
    const { key, boxes } = boxesFor(entry);
    for (let left = 0; left < boxes.length; left += 1) {
      for (let right = left + 1; right < boxes.length; right += 1) {
        const a = boxes[left];
        const b = boxes[right];
        if (a.page !== b.page || a.part !== b.part || a.staff !== b.staff) continue;
        if (!overlaps(a, b)) continue;
        const pair = [a.kind, b.kind].sort().join("|");
        counts.set(pair, (counts.get(pair) ?? 0) + 1);
        const allowed = ALLOWED.get(pair);
        if (allowed === undefined) unexpected.push(`${key} ${pair}: ${a.id} / ${b.id}`);
      }
    }
  }
  assert.deepEqual(unexpected, []);
  for (const [pair, count] of counts) {
    const allowed = ALLOWED.get(pair);
    assert.ok(allowed !== undefined, `unlisted overlap pair ${pair}`);
    assert.ok(count <= allowed.max, `${pair}: ${count} overlaps, allow-list ceiling ${allowed.max} (${allowed.reason})`);
  }
});

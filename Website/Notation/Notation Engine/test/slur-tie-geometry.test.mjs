import assert from "node:assert/strict";
import test from "node:test";
import {
  fraction,
  layoutScore,
  makeAttributes,
  makeClef,
  makeKey,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeScore,
  makeStaff,
  makeTime,
  makeVoice,
  makeWrittenDuration,
} from "../dist/index.js";

const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) });

function layoutFor(events) {
  const measure = makeMeasure({ id: "m1", number: "1", length: fraction(4, 4), attributes, voices: [makeVoice({ id: "v1", number: 1, events })] });
  return layoutScore(makeScore({ id: "span", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] }));
}

const note = (id, position, pitch, extra) => makeNote({ id, position: fraction(position, 4), writtenDuration: makeWrittenDuration(4), pitch, ...extra });

test("a tie runs between the facing edges of its two noteheads", () => {
  const layout = layoutFor([
    note("a", 0, makePitch("C", 0, 5), { tie: { start: true } }),
    note("b", 1, makePitch("C", 0, 5), { tie: { stop: true } }),
  ]);
  const tie = layout.spans.find((span) => span.kind === "tie");
  assert.ok(tie);
  const [first, second] = layout.events;
  const firstHead = first.noteheads[0];
  const secondHead = second.noteheads[0];
  assert.ok(tie.x1 > firstHead.x + firstHead.bBox.bBoxNE[0], "tie starts after the first notehead");
  assert.ok(tie.x2 < secondHead.x + secondHead.bBox.bBoxSW[0], "tie ends before the second notehead");
  assert.equal(tie.y1, firstHead.y);
  assert.equal(tie.y2, secondHead.y);
});

test("an above slur clears the stems at both ends", () => {
  const layout = layoutFor([
    note("a", 0, makePitch("C", 0, 5), { slur: { start: true } }),
    note("b", 1, makePitch("D", 0, 5), { slur: { stop: true } }),
  ]);
  const slur = layout.spans.find((span) => span.kind === "slur");
  assert.ok(slur);
  const [first, second] = layout.events;
  for (const event of [first, second]) {
    const top = Math.min(event.noteheads[0].y - event.noteheads[0].bBox.bBoxNE[1], event.stem.y1, event.stem.y2);
    const edge = event === first ? slur.y1 : slur.y2;
    assert.ok(edge < top, `slur end ${edge} does not clear the ink top ${top}`);
  }
});

test("a below slur clears the stems at both ends", () => {
  const layout = layoutFor([
    note("a", 0, makePitch("C", 0, 4), { slur: { start: true, placement: "below" } }),
    note("b", 1, makePitch("D", 0, 4), { slur: { stop: true, placement: "below" } }),
  ]);
  const slur = layout.spans.find((span) => span.kind === "slur");
  assert.ok(slur);
  const [first, second] = layout.events;
  for (const event of [first, second]) {
    const bottom = Math.max(event.noteheads[0].y - event.noteheads[0].bBox.bBoxSW[1], event.stem.y1, event.stem.y2);
    const edge = event === first ? slur.y1 : slur.y2;
    assert.ok(edge > bottom, `slur end ${edge} does not clear the ink bottom ${bottom}`);
  }
});

function curveY(span, x) {
  const mid = (span.x1 + span.x2) / 2;
  const below = span.placement === "below" || span.height < 0;
  const controlY = below ? Math.max(span.y1, span.y2) + Math.abs(span.height) : Math.min(span.y1, span.y2) - Math.abs(span.height);
  const t = (x - span.x1) / (span.x2 - span.x1);
  return (1 - t) ** 2 * span.y1 + 2 * (1 - t) * t * controlY + t ** 2 * span.y2;
}

test("an above slur rises over an intervening high note", () => {
  const layout = layoutFor([
    note("a", 0, makePitch("C", 0, 4), { slur: { start: true } }),
    note("b", 1, makePitch("C", 0, 6)),
    note("c", 2, makePitch("C", 0, 4), { slur: { stop: true } }),
  ]);
  const slur = layout.spans.find((span) => span.kind === "slur");
  const middle = layout.events[1];
  const head = middle.noteheads[0];
  const top = head.y - head.bBox.bBoxNE[1];
  const center = head.x + (head.bBox.bBoxNE[0] + head.bBox.bBoxSW[0]) / 2;
  assert.ok(curveY(slur, center) < top, "slur crosses the intervening notehead");
});

test("a below slur dips under an intervening low note", () => {
  const layout = layoutFor([
    note("a", 0, makePitch("C", 0, 5), { slur: { start: true, placement: "below" } }),
    note("b", 1, makePitch("C", 0, 3)),
    note("c", 2, makePitch("C", 0, 5), { slur: { stop: true, placement: "below" } }),
  ]);
  const slur = layout.spans.find((span) => span.kind === "slur");
  const middle = layout.events[1];
  const head = middle.noteheads[0];
  const bottom = head.y - head.bBox.bBoxSW[1];
  const center = head.x + (head.bBox.bBoxNE[0] + head.bBox.bBoxSW[0]) / 2;
  assert.ok(curveY(slur, center) > bottom, "slur crosses the intervening notehead");
});

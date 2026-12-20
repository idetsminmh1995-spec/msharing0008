import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { layoutScore, readMusicFile } from "../dist/index.js";
import { chordFrameHeight } from "../dist/chord-frame.js";
import { GUITAR_TEXT_SIZE } from "../dist/layout/guitar-marks.js";
import { corpusFiles } from "./corpus-metrics.mjs";
import { guitarTechniqueScore } from "./fixtures/guitar-technique-score.mjs";

const root = fileURLToPath(new URL("./corpus", import.meta.url));
const bravura = JSON.parse(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.json", import.meta.url)), "utf8"));
const ALLOWED = [
  { mark: "bend", obstacle: "anchor", reason: "B3 requires a bend to start on the note it belongs to" },
  { mark: "hammer-on", obstacle: "anchor", reason: "B4 requires a hammer-on arc to end on both note anchors" },
  { mark: "pull-off", obstacle: "anchor", reason: "B4 requires a pull-off arc to end on both note anchors" },
  { mark: "slide", obstacle: "anchor", reason: "B4 requires a slide stroke to end on both note anchors" },
];

function textWidth(text, size = GUITAR_TEXT_SIZE) {
  return Math.max(0.8, text.length * size * 0.62);
}

function box(left, right, top, bottom) {
  return { left: Math.min(left, right), right: Math.max(left, right), top: Math.min(top, bottom), bottom: Math.max(top, bottom) };
}

function markBoxes(mark) {
  if (mark.shape !== undefined && mark.x2 !== undefined && mark.y2 !== undefined) {
    const mid = (mark.x + mark.x2) / 2;
    const below = mark.placement === "below";
    const controlY = below ? Math.max(mark.y, mark.y2) + 0.45 : Math.min(mark.y, mark.y2) - 0.45;
    const boxes = [box(Math.min(mark.x, mark.x2, mid), Math.max(mark.x, mark.x2, mid), Math.min(mark.y, mark.y2, controlY), Math.max(mark.y, mark.y2, controlY))];
    if (mark.value.length > 0) {
      const left = mark.labelX ?? mark.x2 + 0.25;
      const baseline = mark.labelY ?? (below ? mark.y2 + 1.0 : mark.y2 + 0.35);
      boxes.push(box(left, left + textWidth(mark.value), baseline - GUITAR_TEXT_SIZE, baseline + GUITAR_TEXT_SIZE * 0.25));
    }
    return boxes;
  }
  if (mark.glyphName !== undefined) {
    const b = bravura.glyphBBoxes[mark.glyphName];
    const scale = mark.glyphScale ?? 1;
    return [box(mark.x + b.bBoxSW[0] * scale, mark.x + b.bBoxNE[0] * scale, mark.y - b.bBoxNE[1] * scale, mark.y - b.bBoxSW[1] * scale)];
  }
  const width = textWidth(mark.value || "T");
  return [box(mark.x, mark.x + width, mark.y - GUITAR_TEXT_SIZE, mark.y + GUITAR_TEXT_SIZE * 0.25)];
}

function spanBoxes(span) {
  if (!["hammer-on", "pull-off", "slide", "palm-mute", "let-ring", "tap"].includes(span.kind)) return [];
  const top = Math.min(span.y1, span.y2) - Math.abs(span.height);
  const bottom = Math.max(span.y1, span.y2) + Math.abs(span.height);
  const boxes = [box(span.x1, span.x2, top, bottom)];
  if (span.text !== undefined) {
    const left = span.labelX ?? (span.x1 + span.x2) / 2;
    const baseline = span.labelY ?? top - 0.35;
    const width = textWidth(span.text);
    boxes.push(box(left - width / 2, left + width / 2, baseline - GUITAR_TEXT_SIZE, baseline + GUITAR_TEXT_SIZE * 0.25));
  }
  return boxes;
}

function overlap(a, b) {
  return a.left < b.right - 0.01 && b.left < a.right - 0.01 && a.top < b.bottom - 0.01 && b.top < a.bottom - 0.01;
}

function anchorObstacles(layout) {
  const boxes = [];
  for (const event of layout.events) {
    if (event.tablature === true) {
      for (const fret of event.fretTexts ?? []) boxes.push({ what: `fret ${fret.text}`, pageIndex: event.pageIndex, sourceId: event.eventId, anchor: true, ...box(fret.x - 0.6, fret.x + 0.6, fret.y - 0.8, fret.y + 0.8) });
    } else {
      for (const head of event.noteheads) boxes.push({ what: `notehead ${head.sourceId}`, pageIndex: event.pageIndex, sourceId: event.eventId, anchor: true, ...box(head.x - 0.6, head.x + 0.6, head.y - 0.6, head.y + 0.6) });
    }
    if (event.stem !== undefined) boxes.push({ what: `stem ${event.eventId}`, pageIndex: event.pageIndex, sourceId: event.eventId, ...box(event.stem.x - event.stem.thickness / 2, event.stem.x + event.stem.thickness / 2, Math.min(event.stem.y1, event.stem.y2), Math.max(event.stem.y1, event.stem.y2)) });
  }
  return boxes;
}

function symbolObstacles(layout) {
  const boxes = [];
  for (const symbol of layout.symbols) {
    if (!["measureNumber", "tempo", "text", "part", "dynamic"].includes(symbol.kind)) continue;
    const width = textWidth(symbol.text ?? "", symbol.kind === "tempo" ? 1.3 : GUITAR_TEXT_SIZE);
    boxes.push({ what: `${symbol.kind} ${symbol.text}`, pageIndex: symbol.pageIndex, ...box(symbol.x, symbol.x + width, symbol.y - GUITAR_TEXT_SIZE, symbol.y + GUITAR_TEXT_SIZE * 0.25) });
  }
  for (const chord of layout.chordSymbols) {
    const height = chord.frame === undefined ? 1.4 : chordFrameHeight(chord.frame);
    const left = chord.frameX ?? chord.x;
    boxes.push({ what: `chord ${chord.value}`, pageIndex: chord.pageIndex, ...box(left, left + (chord.slotWidth ?? 4), (chord.y ?? 0) - height, chord.y ?? 0) });
  }
  return boxes;
}

function lineObstacles(layout) {
  return layout.spans
    .filter((span) => span.kind === "tie" || span.kind === "slur")
    .map((span) => ({ what: `${span.kind} ${span.fromSourceId}`, pageIndex: span.pageIndex, ...box(span.x1, span.x2, Math.min(span.y1, span.y2) - Math.abs(span.height), Math.max(span.y1, span.y2) + Math.abs(span.height)) }));
}

function guitarMarkBoxes(layout) {
  const marks = [];
  for (const mark of layout.marks) {
    if (!["technique", "fingering"].includes(mark.kind)) continue;
    for (const [index, boxValue] of markBoxes(mark).entries()) marks.push({ what: `${mark.kind} ${mark.value || mark.glyphName || "glyph"}`, kind: mark.kind, shape: mark.shape, pageIndex: mark.pageIndex, sourceId: mark.sourceId, owner: `${mark.sourceId}:${mark.kind}:${mark.shape ?? ""}`, index, ...boxValue });
  }
  for (const span of layout.spans) {
    if (!["hammer-on", "pull-off", "slide", "palm-mute", "let-ring", "tap"].includes(span.kind)) continue;
    for (const [index, boxValue] of spanBoxes(span).entries()) marks.push({ what: `${span.kind} ${span.text ?? ""}`, kind: span.kind, pageIndex: span.pageIndex, sourceId: span.fromSourceId, targetId: span.toSourceId, owner: `${span.fromSourceId}:${span.kind}:${span.toSourceId}`, index, ...boxValue });
  }
  return marks;
}

function assertNoOverlaps(label, layout) {
  const marks = guitarMarkBoxes(layout);
  const obstacles = [...anchorObstacles(layout), ...symbolObstacles(layout), ...lineObstacles(layout)];
  for (let left = 0; left < marks.length; left += 1) {
    for (let right = left + 1; right < marks.length; right += 1) {
      if (marks[left].owner === marks[right].owner || marks[left].pageIndex !== marks[right].pageIndex) continue;
      if (overlap(marks[left], marks[right])) assert.fail(`${label}: ${marks[left].what} overlaps ${marks[right].what}`);
    }
    for (const obstacle of obstacles) {
      if (marks[left].pageIndex !== obstacle.pageIndex || !overlap(marks[left], obstacle)) continue;
      const markKind = marks[left].shape ?? marks[left].kind;
      const allowed = ALLOWED.find((entry) => entry.mark === markKind && entry.obstacle === "anchor" && obstacle.anchor === true
        && (marks[left].sourceId === obstacle.sourceId || marks[left].targetId === obstacle.sourceId));
      if (allowed === undefined) assert.fail(`${label}: ${marks[left].what} overlaps ${obstacle.what}`);
    }
  }
}

test("the guitar technique fixture has no overlapping marks", () => {
  assertNoOverlaps("guitar technique fixture", layoutScore(guitarTechniqueScore()));
});

test("every corpus score has no overlapping guitar marks", () => {
  for (const entry of corpusFiles(root)) {
    const bytes = new Uint8Array(readFileSync(entry.path));
    const read = readMusicFile(bytes, { filename: entry.name });
    assert.ok(read.score, `${entry.key} produced no score`);
    assertNoOverlaps(entry.key, layoutScore(read.score));
  }
});

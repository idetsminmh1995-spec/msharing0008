import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  createGlyphLibrary,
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
  renderSvg,
} from "../dist/index.js";

const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const bravura = JSON.parse(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.json", import.meta.url)), "utf8"));
const quarter = makeWrittenDuration(4);
const at = (numerator) => fraction(numerator, 4);

function markBox(mark) {
  const b = bravura.glyphBBoxes[mark.glyphName];
  const scale = mark.glyphScale ?? 1;
  return { x1: mark.x + b.bBoxSW[0] * scale, x2: mark.x + b.bBoxNE[0] * scale, y1: mark.y - b.bBoxNE[1] * scale, y2: mark.y - b.bBoxSW[1] * scale };
}

function fixture() {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4),
    attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) }),
    barlines: [
      { location: "left", repeat: { direction: "forward" } },
      { location: "right", repeat: { direction: "backward" } },
    ],
    directions: [
      { id: "pedal-start", position: at(0), kind: "pedal", value: "", pedal: { type: "start", number: 1 } },
      { id: "pedal-stop", position: at(3), kind: "pedal", value: "", pedal: { type: "stop", number: 1 } },
      { id: "ottava-start", position: at(0), kind: "ottava", value: "", octaveShift: { type: "up", size: 8, number: 1 } },
      { id: "ottava-stop", position: at(3), kind: "ottava", value: "", octaveShift: { type: "stop", size: 8, number: 1 } },
    ],
    navigation: [
      { kind: "segno", position: at(0) },
      { kind: "coda", position: at(2) },
    ],
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: at(0), writtenDuration: quarter, pitch: makePitch("C", 0, 4), articulations: ["fermata"], ornaments: ["trill"] }),
      makeNote({ id: "n2", position: at(1), writtenDuration: quarter, pitch: makePitch("D", 0, 4), articulations: ["breath-mark"], ornaments: ["mordent"] }),
      makeNote({ id: "n3", position: at(2), writtenDuration: quarter, pitch: makePitch("E", 0, 4), arpeggio: { direction: "up" }, tremolo: { marks: 3, type: "single" } }),
      makeNote({ id: "n4", position: at(3), writtenDuration: quarter, pitch: makePitch("F", 0, 4) }),
    ] })],
  });
  return makeScore({ id: "mark-placement", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] });
}

test("ornament, fermata, breath, pedal, ottava, arpeggio, tremolo, repeat, segno and coda draw with a placement", () => {
  const score = fixture();
  const layout = layoutScore(score);
  const staff = layout.staves[0];
  const staffBottom = staff.y + (staff.lines - 1) * staff.lineSpacing;
  const marks = layout.marks.filter((mark) => mark.glyphName !== undefined);
  for (const value of ["fermata", "breath-mark"]) {
    const mark = marks.find((candidate) => candidate.kind === "articulation" && candidate.value === value);
    assert.ok(mark !== undefined, `${value} produced no glyph mark`);
    assert.ok(glyphs.hasGlyphOutline(mark.glyphName), `${value} glyph ${mark.glyphName} has no ink`);
    assert.ok(mark.placement === "above" || mark.placement === "below" || mark.placement === undefined, `${value} has an unknown placement`);
    const box = markBox(mark);
    assert.ok(box.y2 <= staff.y + 1e-6 || box.y1 >= staffBottom - 1e-6, `${value} sits on the staff`);
  }
  for (const value of ["trill", "mordent"]) {
    const mark = marks.find((candidate) => candidate.kind === "ornament" && candidate.value === value);
    assert.ok(mark !== undefined, `${value} produced no glyph mark`);
    assert.ok(glyphs.hasGlyphOutline(mark.glyphName), `${value} glyph ${mark.glyphName} has no ink`);
    assert.ok(mark.placement === "above" || mark.placement === "below" || mark.placement === undefined, `${value} has an unknown placement`);
    const box = markBox(mark);
    assert.ok(box.y2 <= staff.y + 1e-6 || box.y1 >= staffBottom - 1e-6, `${value} sits on the staff`);
  }
  for (const kind of ["pedal", "ottava"]) {
    const span = layout.spans.find((candidate) => candidate.kind === kind);
    assert.ok(span !== undefined, `${kind} produced no span`);
    assert.ok(span.y1 <= staff.y - 1 || span.y1 >= staffBottom + 1, `${kind} sits on the staff`);
  }
  assert.ok(layout.navigations.some((navigation) => navigation.kind === "segno" && navigation.glyphName !== undefined));
  assert.ok(layout.navigations.some((navigation) => navigation.kind === "coda" && navigation.glyphName !== undefined));
  assert.equal(layout.events[2].arpeggio?.direction, "up");
  assert.equal(layout.events[2].tremolo?.marks, 3);
  const svg = renderSvg(score, { glyphs });
  for (const needle of ["data-articulation=\"fermata\"", "data-articulation=\"breath-mark\"", "data-ornament=\"trill\"", "data-ornament=\"mordent\"", "data-arpeggio=\"up\"", "data-tremolo=\"3\"", "data-span=\"pedal\"", "data-span=\"ottava\"", "data-navigation=\"segno\"", "data-navigation=\"coda\""]) {
    assert.ok(svg.includes(needle), `SVG is missing ${needle}`);
  }
  assert.ok((svg.match(/<circle /g) ?? []).length >= 4, "repeat barlines should draw four dots");
});

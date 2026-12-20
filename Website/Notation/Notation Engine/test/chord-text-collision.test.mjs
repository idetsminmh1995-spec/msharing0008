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
const quarter = makeWrittenDuration(4);
const at = (numerator, denominator = 4) => fraction(numerator, denominator);
const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) });

function box(x, y, width, height) {
  return { left: x, right: x + width, top: y - height, bottom: y };
}

function overlaps(left, right) {
  return left.left < right.right && right.left < left.right && left.top < right.bottom && right.top < left.bottom;
}

function textWidth(text) {
  return Math.max(2, text.length * 0.82);
}

function chordNameBox(chord) {
  const width = textWidth(chord.value);
  const center = chord.nameX ?? chord.x;
  return box(center - width / 2, (chord.nameY ?? chord.y) + 0.35, width, 1.75);
}

function denseScore() {
  const measure = makeMeasure({
    id: "m1", number: "1", length: at(4), attributes,
    directions: [
      { id: "t1", position: at(0), kind: "tempo", value: "Allegro molto vivace" },
      { id: "r1", position: at(0), kind: "rehearsal", value: "Rehearsal A" },
    ],
    chordSymbols: [{ id: "h1", position: at(0), value: "Cmaj7", frame: { strings: 6, frets: 6, notes: [{ string: 1, fret: 3 }] } }],
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: at(0), writtenDuration: quarter, pitch: makePitch("C", 0, 5), lyrics: [{ verse: "1", text: "la" }] }),
    ] })],
  });
  return makeScore({ id: "dense", parts: [
    makePart({ id: "p1", name: "Acoustic Guitar", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] }),
    makePart({ id: "p2", name: "Flute", staves: [makeStaff({ id: "s2", number: 1, measures: [makeMeasure({
      id: "m2", number: "1", attributes,
      voices: [makeVoice({ id: "v2", number: 1, events: [makeNote({ id: "n2", position: at(0), writtenDuration: quarter, pitch: makePitch("D", 0, 5) })] })],
    })] })] }),
  ] });
}

test("a chord diagram and its symbol clear tempo, part name, lyrics and rehearsal text", () => {
  const layout = layoutScore(denseScore());
  const chord = layout.chordSymbols[0];
  assert.ok(chord?.frame !== undefined);
  const frame = chord.frame;
  const frameBox = box(chord.frameX ?? chord.x + 4, chord.y, Math.max(0, frame.strings - 1) * 0.9, frame.frets * 0.9);
  const symbolBox = chordNameBox(chord);
  assert.ok(!overlaps(symbolBox, frameBox), "the chord name overlaps its own diagram");
  const textBoxes = [
    ...layout.symbols.filter((symbol) => symbol.kind === "part" || symbol.kind === "tempo" || symbol.kind === "text")
      .map((symbol) => box(symbol.x, symbol.y, textWidth(symbol.text ?? ""), symbol.kind === "part" ? 1.2 : 1.5)),
    ...layout.lyrics.map((lyric) => box(lyric.x - textWidth(lyric.text) / 2, lyric.y, textWidth(lyric.text), 1.3)),
  ];
  for (const textBox of textBoxes) {
    assert.ok(!overlaps(frameBox, textBox), `chord frame overlaps text at ${textBox.left},${textBox.top}`);
    assert.ok(!overlaps(symbolBox, textBox), `chord symbol overlaps text at ${textBox.left},${textBox.top}`);
  }
});

test("combined standard and TAB share one barline that reaches the lowest TAB string", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: at(0), writtenDuration: quarter, pitch: makePitch("E", 0, 4), string: 1, fret: 0 }),
      makeNote({ id: "n2", position: at(1), writtenDuration: quarter, pitch: makePitch("G", 0, 4), string: 2, fret: 3 }),
    ] })],
  });
  const score = makeScore({ id: "combined", parts: [makePart({ id: "p1", name: "Guitar", staves: [makeStaff({ id: "s1", number: 1, display: "both", measures: [measure] })] })] });
  const layout = layoutScore(score);
  const lowestFret = Math.max(...layout.events.flatMap((event) => event.fretTexts.map((fret) => fret.y)));
  const svg = renderSvg(score, { glyphs });
  const starts = [...svg.matchAll(/<line data-system-edge-barline="start" x1="([^"]+)" y1="([^"]+)" x2="[^"]+" y2="([^"]+)"/g)];
  assert.equal(starts.length, 1);
  assert.ok(Number(starts[0][3]) >= lowestFret + 0.5, `system barline ends at ${starts[0][3]}, TAB reaches ${lowestFret}`);
  const ends = [...svg.matchAll(/<line data-system-edge-barline="end" x1="([^"]+)" y1="([^"]+)" x2="[^"]+" y2="([^"]+)"/g)];
  assert.equal(ends.length, 1);
  assert.equal(starts[0][2], ends[0][2], "start and end barlines start at the same y");
  assert.equal(starts[0][3], ends[0][3], "start and end barlines end at the same y");
});

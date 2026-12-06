import assert from "node:assert/strict";
import test from "node:test";
import {
  accidentalGlyphName,
  articulationGlyphName,
  clefGlyphName,
  dynamicGlyphName,
  fermataGlyphName,
  flagGlyphName,
  metNoteGlyphName,
  ornamentGlyphName,
  ottavaGlyphName,
  pedalGlyphName,
  tremoloGlyphName,
  tupletDigitGlyphName,
  hasSmuflGlyph,
  noteheadGlyphName,
  restGlyphName,
  timeSignatureDigitGlyphName,
} from "../dist/index.js";

const SHAPES = [
  "normal", "x", "diamond", "triangle", "inverted-triangle", "square", "rectangle",
  "slash", "circle-x", "circled", "slashed", "back-slashed", "plus", "cluster",
  "arrow-up", "arrow-down", "shape-do", "shape-re", "shape-mi", "shape-fa",
  "shape-fa-up", "shape-so", "shape-la", "shape-ti", "none",
];

const DYNAMICS = ["p", "pp", "ppp", "pppp", "ppppp", "pppppp", "f", "ff", "fff", "ffff", "fffff", "ffffff", "m", "mp", "mf", "s", "sf", "sfp", "sfpp", "sfzp", "z", "sfz", "sffz", "sfffz", "fz", "r", "rf", "rfz", "pf", "fp", "n"];

test("every glyph the engine can ask for is pinned in Bravura", () => {
  const names = new Set();
  for (const shape of SHAPES) {
    for (const filled of [true, false]) {
      for (const whole of [true, false]) {
        for (const doubleWhole of [true, false]) {
          for (const longa of [true, false]) {
            for (const maxima of [true, false]) {
              names.add(noteheadGlyphName(shape, filled, whole, doubleWhole, longa, maxima));
            }
          }
        }
      }
    }
  }
  for (const value of [8, 4, 2, 1, 0.5, 0.25, 0.125, 0.0625, 0.03125, 0.015625, 0.0078125]) names.add(restGlyphName(value));
  for (const alter of [-2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5]) {
    const glyph = accidentalGlyphName(alter);
    if (glyph !== undefined) names.add(glyph);
  }
  for (const sign of ["G", "F", "C", "percussion", "TAB"]) {
    for (const count of [undefined, 4, 6]) {
      const glyph = clefGlyphName(sign, count);
      if (glyph !== undefined) names.add(glyph);
    }
  }
  for (const value of ["staccato", "staccatissimo", "accent", "strong-accent", "marcato", "tenuto"]) {
    for (const placement of ["above", "below"]) {
      const glyph = articulationGlyphName(value, placement);
      if (glyph !== undefined) names.add(glyph);
    }
  }
  for (const count of [1, 2, 3, 4, 5]) {
    for (const direction of ["up", "down"]) names.add(flagGlyphName(count, direction));
  }
  for (const digit of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) names.add(timeSignatureDigitGlyphName(digit));
  for (const value of DYNAMICS) {
    const glyph = dynamicGlyphName(value);
    if (glyph !== undefined) names.add(glyph);
  }
  for (const type of ["normal", "angled", "square", "double-angled", "double-square", "double-dot", "half-curve", "curlew"]) {
    for (const placement of ["above", "below"]) {
      const glyph = fermataGlyphName(type, placement);
      if (glyph !== undefined) names.add(glyph);
    }
  }
  for (const ornament of ["trill", "mordent", "inverted-mordent", "turn", "inverted-turn", "delayed-turn", "delayed-inverted-turn", "vertical-turn", "shake", "haydn"]) {
    const glyph = ornamentGlyphName(ornament);
    if (glyph !== undefined) names.add(glyph);
  }
  for (const beatUnit of [1, 2, 4, 8, 16, 32]) {
    for (const placement of ["above", "below"]) {
      const glyph = metNoteGlyphName(beatUnit, placement);
      if (glyph !== undefined) names.add(glyph);
    }
  }
  for (let digit = 0; digit <= 9; digit += 1) names.add(tupletDigitGlyphName(digit));
  for (let marks = 1; marks <= 5; marks += 1) {
    const glyph = tremoloGlyphName(marks);
    if (glyph !== undefined) names.add(glyph);
  }
  for (const value of ["start", "continue", "stop", "change"]) {
    const glyph = pedalGlyphName(value);
    if (glyph !== undefined) names.add(glyph);
  }
  for (const placement of ["above", "below"]) {
    const glyph = ottavaGlyphName("8", placement);
    if (glyph !== undefined) names.add(glyph);
  }
  for (const glyph of ["segno", "coda", "pluckedSnapPizzicatoAbove", "pluckedSnapPizzicatoBelow", "graceNoteSlashStemUp", "graceNoteSlashStemDown", "dynamicCrescendoHairpin", "dynamicDiminuendoHairpin", "timeSigCommon", "timeSigCutCommon", "augmentationDot", "repeatDot", "wiggleTrill"]) names.add(glyph);

  const missing = [...names].filter((name) => name !== "noteheadNull" && !hasSmuflGlyph(name));
  assert.deepEqual(missing, []);
});

test("noteheadNull is the only intentional no-ink head outside the pinned table", () => {
  assert.equal(noteheadGlyphName("none", true, false), "noteheadNull");
  assert.equal(hasSmuflGlyph("noteheadNull"), false);
});

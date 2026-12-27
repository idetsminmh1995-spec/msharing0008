const STAFF_SPACES_PER_EM = 4;

export const escape = (value) => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const text = (x, y, value, size = 2.2, anchor = "start") => `<text x="${x}" y="${y}" font-size="${size}" font-family="serif" text-anchor="${anchor}" fill="#000">${escape(value)}</text>`;

const INTERNAL_NAMES = {
  gClef: "treble clef",
  gClef8vb: "treble clef, octave below",
  gClef8va: "treble clef, octave above",
  gClef15mb: "treble clef, two octaves below",
  gClef15ma: "treble clef, two octaves above",
  fClef: "bass clef",
  fClef8vb: "bass clef, octave below",
  fClef8va: "bass clef, octave above",
  fClef15mb: "bass clef, two octaves below",
  fClef15ma: "bass clef, two octaves above",
  cClef: "C clef",
  cClef8vb: "C clef, octave below",
  unpitchedPercussionClef1: "percussion clef",
  "4stringTabClef": "4-string TAB clef",
  "6stringTabClef": "6-string TAB clef",
  restWhole: "whole rest",
  restHalf: "half rest",
  restQuarter: "quarter rest",
  rest8th: "eighth rest",
  rest16th: "16th rest",
  rest32nd: "32nd rest",
  rest64th: "64th rest",
  rest128th: "128th rest",
  restHBar: "multi-bar rest, H-bar",
  restHBarLeft: "multi-bar rest, left end",
  restHBarRight: "multi-bar rest, right end",
  restHBarMiddle: "multi-bar rest, middle",
  noteheadWhole: "whole notehead",
  noteheadHalf: "half notehead",
  noteheadBlack: "black notehead",
  noteheadNull: "no-ink notehead",
  accidentalSharp: "sharp",
  accidentalFlat: "flat",
  accidentalNatural: "natural",
  accidentalDoubleSharp: "double sharp",
  accidentalDoubleFlat: "double flat",
  accidentalTripleSharp: "triple sharp",
  accidentalTripleFlat: "triple flat",
  flag8thUp: "eighth flag up",
  flag8thDown: "eighth flag down",
  augmentationDot: "augmentation dot",
  ornamentTrill: "trill",
  ornamentTurn: "turn",
  ornamentTurnSlash: "slashed turn",
  ornamentTurnInverted: "inverted turn",
  ornamentMordent: "mordent",
  ornamentShortTrill: "short trill",
  fermataAbove: "fermata above",
  fermataBelow: "fermata below",
  dynamicPiano: "piano",
  dynamicForte: "forte",
  segno: "segno",
  coda: "coda",
  keyboardPedalPed: "pedal down",
  keyboardPedalUp: "pedal up",
  arpeggiatoUp: "arpeggio up",
  arpeggiatoDown: "arpeggio down",
  tuplet3: "triplet digit",
  tuplet5: "quintuplet digit",
  tuplet7: "septuplet digit",
  "4stringTabClef": "4-string TAB clef",
};

export function glyphData(glyphs, name) {
  const metadata = glyphs.font.metadata;
  const borrowedFrom = name === "noteheadNull" ? "noteheadBlack" : undefined;
  const bBox = metadata.glyphBBoxes[name] ?? (borrowedFrom === undefined ? undefined : metadata.glyphBBoxes[borrowedFrom]);
  const advanceWidth = metadata.glyphAdvanceWidths[name] ?? (borrowedFrom === undefined ? undefined : metadata.glyphAdvanceWidths[borrowedFrom]);
  if (bBox === undefined || advanceWidth === undefined) throw new Error(`Bravura has no metadata for ${name}`);
  const anchors = metadata.glyphsWithAnchors[name] ?? (borrowedFrom === undefined ? {} : metadata.glyphsWithAnchors[borrowedFrom] ?? {});
  return { name, bBox, advanceWidth, anchors, hasOutline: glyphs.hasGlyphOutline(name), ...(borrowedFrom === undefined ? {} : { borrowedFrom }) };
}

export function glyphMarkup(glyphs, name, x, y, scale = 1) {
  const data = glyphData(glyphs, name);
  if (!data.hasOutline) {
    const width = (data.bBox.bBoxNE[0] - data.bBox.bBoxSW[0]) * scale;
    const height = (data.bBox.bBoxNE[1] - data.bBox.bBoxSW[1]) * scale;
    return `<g data-glyph="${escape(name)}" data-x="${x}" data-y="${y}" data-scale="${scale}" data-zero-ink="true"><rect x="${x}" y="${y - data.bBox.bBoxNE[1] * scale}" width="${width}" height="${height}" fill="none" stroke="#999" stroke-width="0.1" stroke-dasharray="0.3 0.3"/></g>`;
  }
  const glyph = glyphs.glyph(name);
  const s = (STAFF_SPACES_PER_EM / glyph.unitsPerEm) * scale;
  return `<g data-glyph="${escape(name)}" data-x="${x}" data-y="${y}" data-scale="${scale}"><path d="${glyph.path}" transform="translate(${x} ${y}) scale(${s} ${-s})" fill="#000"/></g>`;
}

export function staffMarkup(x, top, width, lines = 5) {
  const parts = [];
  for (let index = 0; index < lines; index += 1) {
    parts.push(`<line x1="${x}" y1="${top + index}" x2="${x + width}" y2="${top + index}" stroke="#000" stroke-width="0.08"/>`);
  }
  return parts.join("");
}

export function internalName(glyphs, name) {
  const mapped = INTERNAL_NAMES[name];
  if (mapped !== undefined) return mapped;
  return glyphs.font.metadata.glyphnames[name]?.description ?? name;
}

export function referenceFor(glyphs, name) {
  const data = glyphData(glyphs, name);
  return {
    source: "Bravura.json",
    advanceWidth: data.advanceWidth,
    bBoxNE: data.bBox.bBoxNE,
    bBoxSW: data.bBox.bBoxSW,
    anchors: data.anchors,
    ...(data.borrowedFrom === undefined ? {} : { borrowedFrom: data.borrowedFrom }),
  };
}

export function referenceText(reference) {
  if (reference.source === "none") return reference.reason ?? "no Bravura glyph";
  return `adv ${reference.advanceWidth}; bBox [${reference.bBoxSW[0]},${reference.bBoxSW[1]}]–[${reference.bBoxNE[0]},${reference.bBoxNE[1]}]`;
}

export function captionGroup(entry, x, y, options = {}) {
  const reference = entry.reference;
  const fontSize = options.fontSize ?? 1.05;
  const lineHeight = fontSize * 1.25;
  const lines = [
    ...(entry.rowLabel === undefined ? [] : [`row: ${entry.rowLabel}`]),
    `SMuFL: ${entry.smuflName ?? entry.glyph}`,
    `internal: ${entry.internal}`,
    `expected: ${entry.position}`,
    ...(entry.expectedOffset === undefined ? [] : [`offset: expected ${entry.expectedOffset.toFixed(2)}; observed ${entry.observedOffset.toFixed(2)}`]),
    `ref: ${referenceText(reference)}`,
  ];
  const body = lines.map((line, index) => `<text x="${x}" y="${y + index * lineHeight}" font-size="${fontSize}" font-family="serif" fill="#000">${escape(line)}</text>`).join("");
  return `<g data-caption="${escape(options.id ?? entry.glyph)}" data-glyph="${escape(entry.glyph)}" data-x="${entry.x}" data-y="${entry.y}" data-scale="${entry.scale}" data-internal="${escape(entry.internal)}" data-position="${escape(entry.position)}" data-reference-advance="${reference.advanceWidth}" data-reference-bbox-ne="${reference.bBoxNE.join(",")}" data-reference-bbox-sw="${reference.bBoxSW.join(",")}"${entry.expectedOffset === undefined ? "" : ` data-expected-offset="${entry.expectedOffset}" data-observed-offset="${entry.observedOffset}" data-staff-top="${entry.staffTop}"`}>${body}</g>`;
}

export function appendCaptionTable(glyphs, svg, entries, options = {}) {
  const unique = [];
  const seen = new Set();
  for (const entry of entries) {
    const key = `${entry.glyph}|${entry.x.toFixed(3)}|${entry.y.toFixed(3)}|${entry.scale.toFixed(3)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(entry);
  }
  const rowHeight = options.rowHeight ?? 5;
  const tableHeight = 8 + unique.length * rowHeight + 6;
  const match = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  if (match === null) throw new Error("sheet SVG has no viewBox");
  const width = Number(match[1]);
  const oldHeight = Number(match[2]);
  const newHeight = oldHeight + tableHeight;
  let out = svg.replace(/viewBox="0 0 [\d.]+ [\d.]+"/, `viewBox="0 0 ${width} ${newHeight}"`);
  out = out.replace(/height="[\d.]+"/, `height="${newHeight * 10}"`);
  const parts = [text(8, oldHeight + 6, options.title ?? "Glyph index", 2.4)];
  const captions = [];
  for (const [index, entry] of unique.entries()) {
    const rowY = oldHeight + 10 + index * rowHeight;
    const id = `${options.id ?? "score"}-${index}`;
    parts.push(captionGroup(entry, 8, rowY, { id, fontSize: 1.1 }));
    captions.push({ ...entry, captionId: id, pageIndex: entry.pageIndex ?? 0, captionBox: { x: 8, top: rowY - 1.1, width: width - 16, height: rowHeight - 1 } });
  }
  out = out.replace("</svg>", `${parts.join("\n")}</svg>`);
  return { svg: out, captions };
}

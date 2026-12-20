import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createGlyphLibrary, layoutScore, readMusicFile, renderPageSvg } from "../dist/index.js";
import { guitarTechniqueScore } from "../test/fixtures/guitar-technique-score.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const outDir = `${root}test/fixtures/glyph-sheets`;
const glyphs = createGlyphLibrary(readFileSync(`${root}third_party/bravura/Bravura.otf`));
const staffSpacesPerEm = 4;
const text = (x, y, value, size = 2.2, anchor = "start") => `<text x="${x}" y="${y}" font-size="${size}" font-family="serif" text-anchor="${anchor}" fill="#000">${value}</text>`;
const escape = (value) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function glyphData(name) {
  const metadata = glyphs.font.metadata;
  const borrowedFrom = name === "noteheadNull" ? "noteheadBlack" : undefined;
  const bBox = metadata.glyphBBoxes[name] ?? (borrowedFrom === undefined ? undefined : metadata.glyphBBoxes[borrowedFrom]);
  const advanceWidth = metadata.glyphAdvanceWidths[name];
  if (bBox === undefined || advanceWidth === undefined) throw new Error(`Bravura has no metadata for ${name}`);
  const anchors = metadata.glyphsWithAnchors[name] ?? (borrowedFrom === undefined ? {} : metadata.glyphsWithAnchors[borrowedFrom] ?? {});
  return { name, bBox, advanceWidth, anchors, hasOutline: glyphs.hasGlyphOutline(name), ...(borrowedFrom === undefined ? {} : { borrowedFrom }) };
}

function glyphMarkup(name, x, y, scale = 1) {
  const data = glyphData(name);
  if (!data.hasOutline) {
    const width = (data.bBox.bBoxNE[0] - data.bBox.bBoxSW[0]) * scale;
    const height = (data.bBox.bBoxNE[1] - data.bBox.bBoxSW[1]) * scale;
    return `<g data-glyph="${escape(name)}" data-x="${x}" data-y="${y}" data-scale="${scale}" data-zero-ink="true"><rect x="${x}" y="${y - data.bBox.bBoxNE[1] * scale}" width="${width}" height="${height}" fill="none" stroke="#999" stroke-width="0.1" stroke-dasharray="0.3 0.3"/></g>`;
  }
  const glyph = glyphs.glyph(name);
  const s = (staffSpacesPerEm / glyph.unitsPerEm) * scale;
  return `<g data-glyph="${escape(name)}" data-x="${x}" data-y="${y}" data-scale="${scale}"><path d="${glyph.path}" transform="translate(${x} ${y}) scale(${s} ${-s})" fill="#000"/></g>`;
}

function directSheet(family) {
  const margin = 8;
  const rowHeight = 8;
  const labelWidth = 24;
  const width = 180;
  const height = margin * 2 + family.rows.length * rowHeight;
  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width * 10}" height="${height * 10}" role="img" aria-label="${escape(family.title)}">`];
  parts.push(`<rect width="${width}" height="${height}" fill="#fff"/>`);
  parts.push(text(margin, margin + 2.2, family.title, 3.2));
  const entries = [];
  for (const [rowIndex, row] of family.rows.entries()) {
    const y = margin + 6 + rowIndex * rowHeight;
    parts.push(text(margin, y + 1.2, row.label, 2.1));
    let x = margin + labelWidth;
    for (const item of row.items) {
      const name = typeof item === "string" ? item : item.name;
      const scale = typeof item === "string" ? 1 : (item.scale ?? 1);
      const data = glyphData(name);
      const glyphWidth = (data.bBox.bBoxNE[0] - data.bBox.bBoxSW[0]) * scale;
      const baseline = y + 2.4;
      parts.push(glyphMarkup(name, x, baseline, scale));
      entries.push({ glyph: name, x, y: baseline, scale, zeroInk: !data.hasOutline, ...(data.borrowedFrom === undefined ? {} : { borrowedFrom: data.borrowedFrom }), source: "direct" });
      x += Math.max(glyphWidth, 3.2) + 4;
    }
  }
  parts.push("</svg>");
  return { svg: parts.join("\n"), entries };
}

function scoreSheet(family) {
  let score;
  if (family.fixture !== undefined) score = family.fixture();
  else {
    const bytes = new Uint8Array(readFileSync(`${root}${family.file}`));
    const read = readMusicFile(bytes, { filename: family.file.split("/").pop() });
    if (read.score === undefined) throw new Error(`could not read ${family.file}`);
    score = read.score;
  }
  const layout = layoutScore(score, { layoutMode: "page", maxMeasuresPerSystem: 4, maxSystemsPerPage: 3 });
  const page = family.page ?? 0;
  const svg = renderPageSvg(layout, page, { glyphs, title: family.title });
  const entries = [];
  const add = (glyph, x, y, scale = 1, source = "score", pageIndex = 0) => entries.push({ glyph, x, y, scale, source, pageIndex });
  for (const symbol of layout.symbols) if (symbol.glyphName !== undefined) add(symbol.glyphName, symbol.x, symbol.y, symbol.scale ?? 1, `symbol:${symbol.kind}`, symbol.pageIndex);
  for (const mark of layout.marks) if (mark.glyphName !== undefined) add(mark.glyphName, mark.x, mark.y, mark.glyphScale ?? 1, `mark:${mark.kind}`, mark.pageIndex ?? 0);
  for (const event of layout.events) {
    if (event.tablature !== true) for (const head of event.noteheads) if (head.glyphName.length > 0) add(head.glyphName, head.x, head.y, head.scale ?? 1, "notehead", event.pageIndex);
    for (const flag of event.flags) add(flag.glyphName, flag.x, flag.y, flag.scale ?? 1, "flag", event.pageIndex);
    for (const dot of event.dots) add(dot.glyphName, dot.x, dot.y, 1, "dot", event.pageIndex);
    if (event.tablature !== true) for (const accidental of event.accidentals ?? []) add(accidental.glyphName, accidental.x, accidental.y, 1, "accidental", event.pageIndex);
  }
  for (const tuplet of layout.tuplets) for (const name of tuplet.glyphNames ?? []) add(name, tuplet.x1, tuplet.y, 1, "tuplet", tuplet.pageIndex);
  const features = {
    beams: layout.beams.filter((beam) => beam.pageIndex === undefined || beam.pageIndex === page).length,
    ties: layout.spans.filter((span) => span.kind === "tie" && (span.pageIndex === undefined || span.pageIndex === page)).length,
    slurs: layout.spans.filter((span) => span.kind === "slur" && (span.pageIndex === undefined || span.pageIndex === page)).length,
    hairpins: layout.hairpins.filter((hairpin) => hairpin.pageIndex === undefined || hairpin.pageIndex === page).length,
    tuplets: layout.tuplets.filter((tuplet) => tuplet.pageIndex === page).length,
    lyrics: layout.lyrics.filter((lyric) => lyric.pageIndex === undefined || lyric.pageIndex === page).length,
    chordSymbols: layout.chordSymbols.filter((chord) => chord.pageIndex === page).length,
    events: layout.events.filter((event) => event.pageIndex === page).length,
  };
  return { svg, entries, features };
}

const articulationsAbove = ["articStaccatoAbove", "articStaccatissimoAbove", "articStaccatissimoStrokeAbove", "articAccentAbove", "articMarcatoAbove", "articTenutoAbove", "articTenutoStaccatoAbove", "articStressAbove", "articUnstressAbove", "articSoftAccentAbove", "stringsDownBow", "stringsUpBow", "brassScoop", "brassPlop", "brassDoitMedium", "brassFallSmoothMedium"];
const articulationsBelow = articulationsAbove.map((name) => name.replace(/Above$/, "Below"));
const ornaments = ["ornamentTrill", "ornamentTurn", "ornamentTurnSlash", "ornamentTurnInverted", "ornamentTurnUp", "ornamentTurnUpS", "ornamentMordent", "ornamentShortTrill", "ornamentSchleifer", "ornamentTremblement", "ornamentHaydn", "ornamentShake3"];
const dynamics = ["dynamicPiano", "dynamicPP", "dynamicPPP", "dynamicPPPP", "dynamicPPPPP", "dynamicPPPPPP", "dynamicForte", "dynamicFF", "dynamicFFF", "dynamicFFFF", "dynamicFFFFF", "dynamicFFFFFF", "dynamicMP", "dynamicMF", "dynamicFortePiano", "dynamicPF", "dynamicSforzando", "dynamicSforzando1", "dynamicSforzandoPiano", "dynamicSforzandoPianissimo", "dynamicSforzato", "dynamicSforzatoFF", "dynamicForzando", "dynamicRinforzando", "dynamicRinforzando1", "dynamicNiente", "dynamicZ"];
const noteheads = ["noteheadDoubleWhole", "noteheadWhole", "noteheadHalf", "noteheadBlack", "noteheadXWhole", "noteheadXHalf", "noteheadXBlack", "noteheadPlusWhole", "noteheadPlusHalf", "noteheadPlusBlack", "noteheadDiamondWhole", "noteheadDiamondHalf", "noteheadDiamondBlack", "noteheadLargeArrowUpWhole", "noteheadLargeArrowUpHalf", "noteheadLargeArrowUpBlack", "noteheadLargeArrowDownWhole", "noteheadLargeArrowDownHalf", "noteheadLargeArrowDownBlack", "noteheadCircledWhole", "noteheadCircledHalf", "noteheadCircledBlack", "noteheadTriangleUpWhole", "noteheadTriangleUpHalf", "noteheadTriangleUpBlack", "noteheadTriangleDownWhole", "noteheadTriangleDownHalf", "noteheadTriangleDownBlack", "noteheadSlashWhiteWhole", "noteheadSlashWhiteHalf", "noteheadSlashHorizontalEnds", "noteheadSquareWhite", "noteheadSquareBlack", "noteheadCircleXWhole", "noteheadCircleXHalf", "noteheadCircleX", "noteheadNull"];
const accidentals = ["accidentalSharp", "accidentalFlat", "accidentalNatural", "accidentalDoubleSharp", "accidentalDoubleFlat", "accidentalTripleSharp", "accidentalTripleFlat", "accidentalQuarterToneSharpStein", "accidentalQuarterToneFlatStein", "accidentalThreeQuarterTonesSharpStein", "accidentalThreeQuarterTonesFlatZimmermann", "accidentalSharpParens", "accidentalFlatParens", "accidentalNaturalParens"];
const keyRows = [];
for (let fifths = -7; fifths <= 7; fifths += 1) {
  const count = Math.abs(fifths);
  const name = fifths === 0 ? "C / A minor (0)" : `${fifths > 0 ? `${fifths} sharp${fifths === 1 ? "" : "s"}` : `${-fifths} flat${fifths === -1 ? "" : "s"}`}`;
  keyRows.push({ label: name, items: Array.from({ length: Math.max(1, count) }, () => fifths >= 0 ? "accidentalSharp" : "accidentalFlat") });
}

const FAMILIES = [
  { id: "clefs", title: "Clefs", kind: "direct", rows: [
    { label: "G", items: ["gClef", "gClef8vb", "gClef8va", "gClef15mb", "gClef15ma"] },
    { label: "F", items: ["fClef", "fClef8vb", "fClef8va", "fClef15mb", "fClef15ma"] },
    { label: "C", items: ["cClef", "cClef8vb"] },
    { label: "Percussion / TAB", items: ["unpitchedPercussionClef1", "4stringTabClef", "6stringTabClef"] },
  ] },
  { id: "time-signatures", title: "Time signatures", kind: "direct", rows: [
    { label: "Digits", items: ["timeSig0", "timeSig1", "timeSig2", "timeSig3", "timeSig4", "timeSig5", "timeSig6", "timeSig7", "timeSig8", "timeSig9"] },
    { label: "Common", items: ["timeSigCommon", "timeSigCutCommon"] },
  ] },
  { id: "key-signatures", title: "Key signatures — every key", kind: "direct", rows: keyRows },
  { id: "rests", title: "Rests", kind: "direct", rows: [
    { label: "Durations", items: ["restWhole", "restHalf", "restQuarter", "rest8th", "rest16th", "rest32nd", "rest64th", "rest128th"] },
    { label: "Multi-bar", items: ["restHBar", "restHBarLeft", "restHBarRight", "restHBarMiddle"] },
  ] },
  { id: "noteheads", title: "Noteheads", kind: "direct", rows: [
    { label: "Basic", items: noteheads.slice(0, 4) },
    { label: "X / plus / diamond", items: noteheads.slice(4, 13) },
    { label: "Arrows / circled / triangles", items: noteheads.slice(13, 28) },
    { label: "Slash / square / circle-x / null", items: noteheads.slice(28) },
  ] },
  { id: "accidentals", title: "Accidentals", kind: "direct", rows: [
    { label: "Standard", items: accidentals.slice(0, 7) },
    { label: "Quarter tones and parentheses", items: accidentals.slice(7) },
  ] },
  { id: "flags", title: "Flags", kind: "direct", rows: [
    { label: "Up", items: ["flag8thUp", "flag16thUp", "flag32ndUp", "flag64thUp", "flag128thUp"] },
    { label: "Down", items: ["flag8thDown", "flag16thDown", "flag32ndDown", "flag64thDown", "flag128thDown"] },
  ] },
  { id: "stems-and-dots", title: "Stems and dots", kind: "direct", rows: [
    { label: "Dots", items: ["augmentationDot", "textAugmentationDot", "metAugmentationDot", "repeatDot", "repeatDots", "keyboardPedalDot"] },
  ] },
  { id: "articulations", title: "Articulations", kind: "direct", rows: [
    { label: "Above", items: articulationsAbove },
    { label: "Below", items: articulationsBelow },
  ] },
  { id: "ornaments", title: "Ornaments", kind: "direct", rows: [{ label: "Mapped set", items: ornaments }] },
  { id: "fermatas-breaths", title: "Fermatas, breaths and caesura", kind: "direct", rows: [
    { label: "Fermata above", items: ["fermataAbove", "fermataVeryShortAbove", "fermataShortAbove", "fermataLongAbove", "fermataVeryLongAbove"] },
    { label: "Fermata below", items: ["fermataBelow", "fermataVeryShortBelow", "fermataShortBelow", "fermataLongBelow", "fermataVeryLongBelow"] },
    { label: "Breath / caesura", items: ["breathMarkComma", "breathMarkTick", "breathMarkUpbow", "breathMarkSalzedo", "caesura"] },
  ] },
  { id: "dynamics", title: "Dynamics", kind: "direct", rows: [
    { label: "Letters", items: dynamics.slice(0, 14) },
    { label: "Sforzando and niente", items: dynamics.slice(14) },
  ] },
  { id: "repeats-navigation", title: "Repeats and navigation", kind: "direct", rows: [
    { label: "Marks", items: ["segno", "coda", "codaSquare", "repeatDot", "repeatDots", "repeatBarUpperDot", "repeatBarLowerDot", "repeatBarSlash"] },
  ] },
  { id: "ottava-lines", title: "Ottava lines", kind: "direct", rows: [
    { label: "Ottava", items: ["ottavaAlta", "ottavaBassa", "ottava", "ottavaBassaVb"] },
  ] },
  { id: "arpeggio-pedal", title: "Arpeggio and pedal", kind: "direct", rows: [
    { label: "Arpeggio", items: ["arpeggiatoUp", "arpeggiatoDown"] },
    { label: "Pedal", items: ["keyboardPedalPed", "keyboardPedalUp", "keyboardPedalSost"] },
  ] },
  { id: "tuplets", title: "Tuplets", kind: "direct", rows: [
    { label: "Digits and brackets", items: ["tuplet3", "tuplet5", "tuplet7", "tupletBracketLeftRoman", "tupletBracketRightRoman"] },
  ] },
  { id: "ties-and-slurs", title: "Ties and slurs", kind: "score", file: "test/fixtures/ties-slurs.musicxml" },
  { id: "beams", title: "Beams", kind: "score", file: "test/corpus/guitarpro/bach-prelude.gp" },
  { id: "hairpins", title: "Hairpins", kind: "score", file: "test/corpus/musicxml/bantock-old-fisherman.musicxml", page: 2 },
  { id: "lyrics", title: "Lyrics", kind: "score", file: "test/fixtures/simple.musicxml" },
  { id: "chord-symbols", title: "Chord symbols and diagrams", kind: "score", file: "test/corpus/guitarpro/chords.gp5" },
  { id: "percussion", title: "Percussion", kind: "score", file: "test/corpus/guitarpro/percussion-all.gp5" },
  { id: "tab-techniques", title: "TAB techniques", kind: "score", fixture: guitarTechniqueScore },
];

mkdirSync(outDir, { recursive: true });
const report = { generatedBy: "npm run glyph:sheets", families: [] };
for (const family of FAMILIES) {
  const sheet = family.kind === "direct" ? directSheet(family) : scoreSheet(family);
  const file = `${outDir}/${family.id}.svg`;
  writeFileSync(file, `${sheet.svg}\n`);
  report.families.push({ id: family.id, title: family.title, kind: family.kind, ...(family.page === undefined ? {} : { page: family.page }), file: `test/fixtures/glyph-sheets/${family.id}.svg`, entries: sheet.entries, ...(sheet.features === undefined ? {} : { features: sheet.features }) });
  console.log(`${family.id}: ${sheet.entries.length} glyph entries`);
}
writeFileSync(`${outDir}/glyph-sheets.json`, `${JSON.stringify(report, null, 2)}\n`);
console.log(`wrote ${FAMILIES.length} sheets and glyph-sheets.json`);

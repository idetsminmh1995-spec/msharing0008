import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createGlyphLibrary, layoutScore, readMusicFile, renderPageSvg, staffY } from "../dist/index.js";
import { guitarTechniqueScore } from "../test/fixtures/guitar-technique-score.mjs";
import {
  appendCaptionTable,
  captionGroup,
  escape,
  glyphData,
  glyphMarkup,
  internalName,
  referenceFor,
  staffMarkup,
  text,
} from "./glyph-sheet-utils.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const outDir = `${root}test/fixtures/glyph-sheets`;
const glyphs = createGlyphLibrary(readFileSync(`${root}third_party/bravura/Bravura.otf`));

const STEP_INDEX = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
const SHARP_ORDER = [{ step: "F", octave: 5 }, { step: "C", octave: 5 }, { step: "G", octave: 5 }, { step: "D", octave: 5 }, { step: "A", octave: 4 }, { step: "E", octave: 5 }, { step: "B", octave: 4 }];
const FLAT_ORDER = [{ step: "B", octave: 4 }, { step: "E", octave: 5 }, { step: "A", octave: 4 }, { step: "D", octave: 5 }, { step: "G", octave: 4 }, { step: "C", octave: 5 }, { step: "F", octave: 4 }];
const STEP_LABELS = ["line 1", "space 1", "line 2", "space 2", "line 3", "space 3", "line 4", "space 4", "line 5"];

function keySignatureStep(fifths, index) {
  const order = fifths >= 0 ? SHARP_ORDER : FLAT_ORDER;
  const pitch = order[index] ?? { step: "C", octave: 5 };
  const bottom = 30; // G clef line 2: E4 is the bottom line.
  return ((pitch.octave * 7 + STEP_INDEX[pitch.step]) - bottom) * 0.5;
}

function stepLabel(step) {
  if (step > 4) return "space above staff";
  if (step < 0) return "space below staff";
  return STEP_LABELS[Math.round(step * 2)] ?? "staff";
}

function restPosition(name) {
  if (name === "restWhole") return "hangs below line 4";
  if (name === "restHalf") return "sits on line 3";
  if (name === "restHBar") return "H-bar, centred on line 3, spans the measure";
  if (name === "restHBarLeft") return "left end of a multi-measure rest, centred on line 3";
  if (name === "restHBarRight") return "right end of a multi-measure rest, centred on line 3";
  if (name === "restHBarMiddle") return "middle of a multi-measure rest, centred on line 3";
  return "centred on line 3";
}

function placementFor(family, row, name) {
  if (family.id === "dynamics") return "below";
  if (family.id === "arpeggio-pedal") return name.startsWith("keyboardPedal") ? "below" : "beside";
  if (/below/i.test(row.label)) return "below";
  return "above";
}

function positionFor(family, row, name, step) {
  if (family.id === "key-signatures") return stepLabel(step);
  if (family.id === "rests") return restPosition(name);
  if (family.id === "clefs") {
    if (name.startsWith("gClef")) return "line 2 (from bottom)";
    if (name.startsWith("fClef")) return "line 4 (from bottom)";
    if (name.startsWith("cClef")) return "line 3 (from bottom)";
    return "line 3 (from bottom, percussion)";
  }
  if (family.id === "time-signatures") return "centred on line 3";
  if (family.id === "noteheads") return "line 3, centred";
  if (family.id === "accidentals") return "line 3";
  if (family.id === "flags") return "stem end, line 3";
  if (family.id === "stems-and-dots") return "line 3";
  if (family.id === "articulations") return row.label.toLowerCase().includes("below") ? "below staff, 1.5 spaces" : "above staff, 1.5 spaces";
  if (family.id === "ornaments") return "above staff, 1.5 spaces";
  if (family.id === "fermatas-breaths") return row.label.toLowerCase().includes("below") ? "below staff, 1.5 spaces" : "above staff, 1.5 spaces";
  if (family.id === "dynamics") return "below staff, 2 spaces";
  if (family.id === "repeats-navigation") return "above staff, 1.5 spaces";
  if (family.id === "ottava-lines") return "above staff, 1.5 spaces";
  if (family.id === "arpeggio-pedal") return name.startsWith("keyboardPedal") ? "below staff, 2 spaces" : "beside staff, line 3";
  if (family.id === "tuplets") return "above staff, 1.5 spaces";
  return "line 3";
}

function staffYFor(family, item, staffTop, lines) {
  if (family.id === "key-signatures") return staffTop + 4 - item.step;
  if (family.id === "rests") return item.name === "restWhole" ? staffTop + Math.max(0, lines - 4) : staffTop + 2;
  if (family.id === "clefs") {
    if (item.name.startsWith("gClef")) return staffTop + 3;
    if (item.name.startsWith("fClef")) return staffTop + 1;
    if (item.name.endsWith("TabClef")) return staffTop + (lines - 1) / 2;
    return staffTop + 2;
  }
  if (family.id === "noteheads" || family.id === "accidentals") return staffTop + 2;
  if (item.placement === "below") return family.id === "dynamics" || family.id === "arpeggio-pedal" ? staffTop + 6 : staffTop + 5.5;
  if (item.placement === "above") return staffTop - 1.5;
  return staffTop + 2;
}

/** The line each anchor family is expected to sit on, independent of the drawing rule. */
function expectedStaffY(family, item, staffTop, lines) {
  if (family.id === "clefs") {
    if (item.name.startsWith("gClef")) return staffTop + 3;
    if (item.name.startsWith("fClef")) return staffTop + 1;
    if (item.name.endsWith("TabClef")) return staffTop + (lines - 1) / 2;
    return staffTop + 2;
  }
  if (family.id === "rests") return item.name === "restWhole" ? staffTop + Math.max(0, lines - 4) : staffTop + 2;
  if (family.id === "noteheads" || family.id === "accidentals") return staffTop + 2;
  if (family.id === "ornaments") return staffTop - 1.5;
  return undefined;
}

function parsePitchName(name) {
  const match = /^([A-G])([#b]?)(-?\d+)$/.exec(name);
  if (match === null) return undefined;
  return { step: match[1], alter: match[2] === "#" ? 1 : match[2] === "b" ? -1 : 0, octave: Number(match[3]) };
}

function wavyPath(x1, y1, x2, y2) {
  const length = x2 - x1;
  const waves = Math.max(1, Math.round(length / 0.7));
  const amplitude = 0.18;
  let path = `M ${x1} ${y1}`;
  for (let index = 0; index < waves; index += 1) {
    const mid = x1 + (length * (index + 0.5)) / waves;
    const end = x1 + (length * (index + 1)) / waves;
    const direction = index % 2 === 0 ? -1 : 1;
    path += ` Q ${mid} ${y1 + direction * amplitude} ${end} ${y1}`;
  }
  return path;
}

function normalizeItem(family, row, raw, index) {
  const item = typeof raw === "string" ? { name: raw } : raw;
  const step = item.step ?? (family.id === "key-signatures" ? keySignatureStep(row.fifths, index) : undefined);
  const placement = item.placement ?? placementFor(family, row, item.name);
  return {
    name: item.name,
    scale: item.scale ?? 1,
    placement,
    wavy: item.wavy === true,
    rowLabel: row.label,
    ...(step === undefined ? {} : { step }),
    position: item.position ?? positionFor(family, row, item.name, step ?? 0),
    internal: item.internal ?? internalName(glyphs, item.name),
  };
}

function entryFor(item, x, y, source = "direct") {
  const data = glyphData(glyphs, item.name);
  return {
    glyph: item.name,
    x,
    y,
    scale: item.scale,
    source,
    rowLabel: item.rowLabel,
    internal: item.internal,
    position: item.position,
    reference: referenceFor(glyphs, item.name),
    zeroInk: !data.hasOutline,
    ...(data.borrowedFrom === undefined ? {} : { borrowedFrom: data.borrowedFrom }),
  };
}

function directSheet(family) {
  const margin = 8;
  const width = 180;
  const columns = family.columns ?? 3;
  const cellWidth = (width - margin * 2) / columns;
  const headerHeight = 14;
  const rowHeight = 27;
  const cells = [];
  for (const row of family.rows) for (const [index, raw] of row.items.entries()) cells.push({ row, item: normalizeItem(family, row, raw, index) });
  const visualRows = Math.ceil(cells.length / columns);
  const height = headerHeight + visualRows * rowHeight + margin;
  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width * 10}" height="${height * 10}" role="img" aria-label="${escape(family.title)}">`];
  parts.push(`<rect width="${width}" height="${height}" fill="#fff"/>`);
  parts.push(text(margin, margin + 2.2, family.title, 3.2));
  const entries = [];
  const captions = [];
  for (const [index, cell] of cells.entries()) {
    const visualRow = Math.floor(index / columns);
    const column = index % columns;
    const rowTop = headerHeight + visualRow * rowHeight;
    const cellX = margin + column * cellWidth;
    const staffTop = rowTop + 4;
    const lines = cell.row.staffLines ?? family.staffLines ?? 5;
    parts.push(staffMarkup(cellX + 1, staffTop, Math.min(cellWidth - 4, 16), lines));
    const x = cellX + 2;
    const y = staffYFor(family, cell.item, staffTop, lines);
    parts.push(glyphMarkup(glyphs, cell.item.name, x, y, cell.item.scale));
    if (cell.item.wavy) {
      const advance = glyphData(glyphs, cell.item.name).advanceWidth * cell.item.scale;
      const start = x + advance + 0.2;
      parts.push(`<path data-wavy-sample="true" d="${wavyPath(start, y - 0.8, start + 6, y - 0.8)}" fill="none" stroke="#000" stroke-width="0.08"/>`);
    }
    const entry = entryFor(cell.item, x, y);
    const expectedY = expectedStaffY(family, cell.item, staffTop, lines);
    if (expectedY !== undefined) {
      entry.expectedY = expectedY;
      entry.renderedY = y;
      entry.difference = y - expectedY;
    }
    const captionId = `${family.id}-${index}`;
    parts.push(captionGroup(entry, cellX + 1, staffTop + 6.5, { id: captionId, fontSize: 1.0 }));
    entries.push(entry);
    captions.push({ ...entry, captionId });
  }
  parts.push("</svg>");
  return { svg: parts.join("\n"), entries, captions };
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
  const add = (glyph, x, y, scale = 1, source = "score", pageIndex = 0, positionInfo = {}) => entries.push({
    glyph,
    x,
    y,
    scale,
    source,
    pageIndex,
    rowLabel: family.title,
    internal: internalName(glyphs, glyph),
    position: "score position (see score)",
    reference: referenceFor(glyphs, glyph),
    zeroInk: !glyphData(glyphs, glyph).hasOutline,
    ...positionInfo,
  });
  for (const symbol of layout.symbols) if (symbol.glyphName !== undefined) add(symbol.glyphName, symbol.x, symbol.y, symbol.scale ?? 1, `symbol:${symbol.kind}`, symbol.pageIndex);
  for (const mark of layout.marks) if (mark.glyphName !== undefined) add(mark.glyphName, mark.x, mark.y, mark.glyphScale ?? 1, `mark:${mark.kind}`, mark.pageIndex ?? 0);
  for (const event of layout.events) {
    if (event.tablature !== true) {
      const staff = layout.staves.find((candidate) => candidate.staffNumber === event.staffNumber && candidate.systemIndex === event.systemIndex && candidate.pageIndex === event.pageIndex);
      for (const head of event.noteheads) {
        if (head.glyphName.length === 0) continue;
        const positionInfo = family.id === "percussion" && staff !== undefined
          ? (() => {
            const pitch = parsePitchName(head.pitch);
            if (pitch === undefined) return {};
            const expectedY = staffY(pitch, { sign: "percussion" }, staff.y, staff.height);
            return { position: `${head.pitch} (written pitch)`, expectedY, renderedY: head.y, difference: head.y - expectedY };
          })()
          : {};
        add(head.glyphName, head.x, head.y, head.scale ?? 1, "notehead", event.pageIndex, positionInfo);
      }
    }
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
  const pageEntries = entries.filter((entry) => entry.pageIndex === page);
  const table = appendCaptionTable(glyphs, svg, pageEntries, { id: family.id, title: `${family.title} — glyph index` });
  return { svg: table.svg, entries, captions: table.captions, features };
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
  const name = fifths === 0 ? "C / A minor (0)" : `${fifths > 0 ? `${fifths} sharp${fifths === 1 ? "" : "s"}` : `${-fifths} flat${-fifths === 1 ? "" : "s"}`}`;
  const items = fifths === 0
    ? [{ name: "accidentalNatural", internal: "natural (no key signature)", position: "line 3", step: 2 }]
    : Array.from({ length: count }, () => fifths >= 0 ? "accidentalSharp" : "accidentalFlat");
  keyRows.push({ label: name, fifths, items });
}

const FAMILIES = [
  { id: "clefs", title: "Clefs", kind: "direct", rows: [
    { label: "G", items: ["gClef", "gClef8vb", "gClef8va", "gClef15mb", "gClef15ma"] },
    { label: "F", items: ["fClef", "fClef8vb", "fClef8va", "fClef15mb", "fClef15ma"] },
    { label: "C", items: ["cClef", "cClef8vb"] },
    { label: "Percussion", staffLines: 5, items: ["unpitchedPercussionClef1"] },
    { label: "TAB", staffLines: 6, items: [
      { name: "4stringTabClef", position: "centred on the 6-line TAB staff" },
      { name: "6stringTabClef", position: "centred on the 6-line TAB staff" },
    ] },
  ] },
  { id: "time-signatures", title: "Time signatures", kind: "direct", rows: [
    { label: "Digits", items: ["timeSig0", "timeSig1", "timeSig2", "timeSig3", "timeSig4", "timeSig5", "timeSig6", "timeSig7", "timeSig8", "timeSig9"] },
    { label: "Common", items: ["timeSigCommon", "timeSigCutCommon"] },
  ] },
  { id: "key-signatures", title: "Key signatures — every key", kind: "direct", columns: 3, rows: keyRows },
  { id: "rests", title: "Rests", kind: "direct", rows: [
    { label: "Durations", items: ["restWhole", "restHalf", "restQuarter", "rest8th", "rest16th", "rest32nd", "rest64th", "rest128th"] },
    { label: "Multi-bar", items: [
      { name: "restHBar", internal: "multi-bar rest, H-bar" },
      { name: "restHBarLeft", internal: "multi-bar rest, left end" },
      { name: "restHBarRight", internal: "multi-bar rest, right end" },
      { name: "restHBarMiddle", internal: "multi-bar rest, middle" },
    ] },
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
  { id: "ornaments", title: "Ornaments", kind: "direct", rows: [
    { label: "Mapped set", items: ornaments },
    { label: "Trill with wavy line", items: [{ name: "ornamentTrill", wavy: true, internal: "trill with wavy line" }] },
  ] },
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
  report.families.push({ id: family.id, title: family.title, kind: family.kind, ...(family.page === undefined ? {} : { page: family.page }), file: `test/fixtures/glyph-sheets/${family.id}.svg`, entries: sheet.entries, captions: sheet.captions ?? [], ...(sheet.features === undefined ? {} : { features: sheet.features }) });
  console.log(`${family.id}: ${sheet.entries.length} glyph entries, ${(sheet.captions ?? []).length} captions`);
}
writeFileSync(`${outDir}/glyph-sheets.json`, `${JSON.stringify(report, null, 2)}\n`);
console.log(`wrote ${FAMILIES.length} sheets and glyph-sheets.json`);

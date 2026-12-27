import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createGlyphLibrary, GUITAR_TEXT_SIZE, guitarTextWidth, layoutScore, readMusicFile, renderPageSvg, renderSvg, staffY } from "../dist/index.js";
import { chordFrameHeight, chordFrameTop, chordFrameWidth } from "../dist/chord-frame.js";
import { guitarTechniqueScore } from "../test/fixtures/guitar-technique-score.mjs";
import { guitarChordDiagramScore, guitarTechniqueReviewScore } from "../test/fixtures/guitar-review-scores.mjs";
import { percussionReviewScore } from "../test/percussion-fixture.mjs";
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
  if (family.id === "time-signatures") return staffTop + 2;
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
  if (family.id === "time-signatures") return staffTop + 2;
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
    ...(item.composite === undefined ? {} : { composite: item.composite }),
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

function timeSignatureStack(item, staffTop, cellX, cellWidth) {
  const targetHeight = 2;
  const staffCenter = staffTop + 2;
  const rows = [item.composite.numerator, item.composite.denominator];
  const glyphScale = (name) => {
    const bBox = glyphData(glyphs, name).bBox;
    return targetHeight / (bBox.bBoxNE[1] - bBox.bBoxSW[1]);
  };
  const rowWidth = (names) => names.reduce((sum, name, index) => {
    const data = glyphData(glyphs, name);
    const scale = glyphScale(name);
    let width = sum + data.advanceWidth * scale;
    if (index === 0) width -= data.bBox.bBoxSW[0] * scale;
    if (index === names.length - 1) width -= (data.advanceWidth - data.bBox.bBoxNE[0]) * scale;
    return width;
  }, 0);
  const leftBearing = (names) => glyphData(glyphs, names[0]).bBox.bBoxSW[0] * glyphScale(names[0]);
  const columnWidth = Math.max(...rows.map(rowWidth));
  const specs = [];
  rows.forEach((names, rowIndex) => {
    const centerY = staffCenter + (rowIndex === 0 ? -1 : 1);
    let x = cellX + 2 + (cellWidth - 2 - columnWidth) / 2 - leftBearing(names);
    for (const name of names) {
      const data = glyphData(glyphs, name);
      const scale = glyphScale(name);
      const glyphCenter = (data.bBox.bBoxNE[1] + data.bBox.bBoxSW[1]) / 2;
      specs.push({
        name, scale, x, y: centerY + glyphCenter * scale, expectedY: centerY + glyphCenter * scale,
        internal: internalName(glyphs, name),
        position: `${item.name} ${rowIndex === 0 ? "numerator" : "denominator"}, offset ${(centerY + glyphCenter * scale - staffTop).toFixed(2)}`,
      });
      x += data.advanceWidth * scale;
    }
  });
  return specs;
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
    parts.push(staffMarkup(cellX + 1, staffTop, cellWidth - 4, lines));
    const specs = cell.item.composite === undefined
      ? [(() => {
        const x = cellX + 2;
        const y = staffYFor(family, cell.item, staffTop, lines);
        return { name: cell.item.name, scale: cell.item.scale, x, y, expectedY: expectedStaffY(family, cell.item, staffTop, lines) ?? y, position: cell.item.position };
      })()]
      : timeSignatureStack(cell.item, staffTop, cellX, cellWidth);
    let lowestInk = staffTop + 5;
    for (const [specIndex, spec] of specs.entries()) {
      parts.push(glyphMarkup(glyphs, spec.name, spec.x, spec.y, spec.scale));
      if (cell.item.wavy) {
        const advance = glyphData(glyphs, spec.name).advanceWidth * spec.scale;
        const start = spec.x + advance + 0.2;
        parts.push(`<path data-wavy-sample="true" d="${wavyPath(start, spec.y - 0.8, start + 6, spec.y - 0.8)}" fill="none" stroke="#000" stroke-width="0.08"/>`);
      }
      const entry = entryFor({ ...cell.item, name: spec.name, scale: spec.scale, position: spec.position, internal: spec.internal ?? cell.item.internal }, spec.x, spec.y);
      const expectedY = spec.expectedY;
      entry.expectedY = expectedY;
      entry.renderedY = spec.y;
      entry.difference = spec.y - expectedY;
      entry.expectedOffset = expectedY - staffTop;
      entry.observedOffset = spec.y - staffTop;
      entry.staffTop = staffTop;
      entry.staffBox = { x: cellX + 1, top: staffTop, width: cellWidth - 4, height: lines - 1 };
      const data = glyphData(glyphs, spec.name);
      entry.glyphBox = {
        left: spec.x + data.bBox.bBoxSW[0] * spec.scale,
        right: spec.x + data.bBox.bBoxNE[0] * spec.scale,
        top: spec.y - data.bBox.bBoxNE[1] * spec.scale,
        bottom: spec.y - data.bBox.bBoxSW[1] * spec.scale,
      };
      lowestInk = Math.max(lowestInk, entry.glyphBox.bottom);
      const captionId = `${family.id}-${index}-${specIndex}`;
      const captionY = Math.max(staffTop + 6.5, lowestInk + 1);
      entry.captionBox = { x: cellX + 1, top: captionY - 1, width: cellWidth - 2, height: 6.5 };
      parts.push(captionGroup(entry, cellX + 1, captionY, { id: captionId, fontSize: 1.0 }));
      entries.push(entry);
      captions.push({ ...entry, captionId });
    }
  }
  parts.push("</svg>");
  return { svg: parts.join("\n"), entries, captions };
}

function combinePages(pageSvgs, title) {
  const first = pageSvgs[0];
  const width = Number(/viewBox="0 0 ([\d.]+) [\d.]+"/.exec(first)?.[1] ?? 0);
  const heights = pageSvgs.map((svg) => Number(/viewBox="0 0 [\d.]+ ([\d.]+)"/.exec(svg)?.[1] ?? 0));
  const total = heights.reduce((sum, height) => sum + height, 0);
  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${total}" width="${width * 10}" height="${total * 10}" role="img" aria-label="${escape(title)}">`];
  let offset = 0;
  for (const [index, svg] of pageSvgs.entries()) {
    const inner = svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
    parts.push(`<g data-page="${index}" transform="translate(0 ${offset})">${inner}</g>`);
    offset += heights[index];
  }
  parts.push("</svg>");
  return parts.join("\n");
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
  const layout = layoutScore(score, family.layoutOptions ?? { layoutMode: "page", maxMeasuresPerSystem: 4, maxSystemsPerPage: 3 });
  const page = family.page ?? 0;
  const pageSvgs = layout.pages.map((_, index) => renderPageSvg(layout, index, { glyphs, title: family.title }));
  const svg = family.allPages === true ? combinePages(pageSvgs, family.title) : pageSvgs[page];
  const entries = [];
  const pageOffsets = [];
  let pageOffset = 0;
  for (const pageSvg of pageSvgs) {
    pageOffsets.push(pageOffset);
    pageOffset += Number(/viewBox="0 0 [\d.]+ ([\d.]+)"/.exec(pageSvg)?.[1] ?? 0);
  }
  const add = (glyph, x, y, scale = 1, source = "score", pageIndex = 0, positionInfo = {}) => entries.push({
    glyph,
    x,
    y,
    scale,
    source,
    pageIndex,
    pageOffset: pageOffsets[pageIndex] ?? 0,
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
  const captionEntries = family.allPages === true ? entries : pageEntries;
  for (const entry of entries) {
    const staffCandidates = layout.staves.filter((candidate) => (candidate.pageIndex === undefined || candidate.pageIndex === entry.pageIndex) && candidate.x - 1 <= entry.x && entry.x <= candidate.x + candidate.width + 1);
    const staff = staffCandidates.sort((left, right) => Math.abs(entry.y - (left.y + left.height / 2)) - Math.abs(entry.y - (right.y + right.height / 2)))[0]
      ?? layout.staves.find((candidate) => candidate.pageIndex === entry.pageIndex);
    if (staff !== undefined) {
      entry.staffBox = { x: staff.x, top: staff.y + (entry.pageOffset ?? 0), width: staff.width, height: staff.height };
      entry.staffTop = entry.staffBox.top;
      entry.observedOffset = entry.y + (entry.pageOffset ?? 0) - entry.staffTop;
      entry.expectedOffset = entry.observedOffset;
      entry.position = `score position, offset ${entry.observedOffset.toFixed(2)}`;
    }
    const data = glyphData(glyphs, entry.borrowedFrom ?? entry.glyph);
    const offset = entry.pageOffset ?? 0;
    entry.glyphBox = {
      left: entry.x + data.bBox.bBoxSW[0] * entry.scale,
      right: entry.x + data.bBox.bBoxNE[0] * entry.scale,
      top: entry.y - data.bBox.bBoxNE[1] * entry.scale + offset,
      bottom: entry.y - data.bBox.bBoxSW[1] * entry.scale + offset,
    };
  }
  const table = appendCaptionTable(glyphs, svg, captionEntries, { id: family.id, title: `${family.title} — glyph index` });
  for (const caption of table.captions) {
    const entry = entries.find((candidate) => candidate.glyph === caption.glyph && Math.abs(candidate.x - caption.x) <= 1e-6 && Math.abs(candidate.y - caption.y) <= 1e-6 && Math.abs(candidate.scale - caption.scale) <= 1e-6);
    if (entry !== undefined) entry.captionBox = caption.captionBox;
  }
  return { svg: table.svg, entries, captions: table.captions, features, pages: family.allPages === true ? layout.pages.map((_, index) => index) : [page] };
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

function guitarSheet(family) {
  const score = family.fixture();
  const layout = layoutScore(score);
  const svg = renderSvg(score, { glyphs });
  const entries = layout.marks
    .filter((mark) => mark.glyphName !== undefined)
    .map((mark) => ({
      glyph: mark.glyphName,
      x: mark.x,
      y: mark.y,
      scale: mark.glyphScale ?? 1,
      rowLabel: "TAB technique",
      internal: internalName(glyphs, mark.glyphName),
      position: "score position (see TAB)",
      reference: referenceFor(glyphs, mark.glyphName),
      zeroInk: !glyphData(glyphs, mark.glyphName).hasOutline,
    }));
  for (const entry of entries) {
    const staff = layout.staves.sort((left, right) => Math.abs(entry.y - (left.y + left.height / 2)) - Math.abs(entry.y - (right.y + right.height / 2)))[0];
    if (staff !== undefined) {
      entry.staffBox = { x: staff.x, top: staff.y, width: staff.width, height: staff.height };
      entry.staffTop = staff.y;
      entry.observedOffset = entry.y - staff.y;
      entry.expectedOffset = entry.observedOffset;
      entry.position = `score position, offset ${entry.observedOffset.toFixed(2)}`;
    }
    const data = glyphData(glyphs, entry.borrowedFrom ?? entry.glyph);
    entry.glyphBox = {
      left: entry.x + data.bBox.bBoxSW[0] * entry.scale,
      right: entry.x + data.bBox.bBoxNE[0] * entry.scale,
      top: entry.y - data.bBox.bBoxNE[1] * entry.scale,
      bottom: entry.y - data.bBox.bBoxSW[1] * entry.scale,
    };
  }
  for (const diagnostic of layout.diagnostics) if (diagnostic.code === "MISSING_GLYPH") diagnostics.push(diagnostic);

  const table = appendCaptionTable(glyphs, svg, entries, { id: family.id, title: `${family.title} — glyph index` });
  for (const caption of table.captions) {
    const entry = entries.find((candidate) => candidate.glyph === caption.glyph && Math.abs(candidate.x - caption.x) <= 1e-6 && Math.abs(candidate.y - caption.y) <= 1e-6 && Math.abs(candidate.scale - caption.scale) <= 1e-6);
    if (entry !== undefined) entry.captionBox = caption.captionBox;
  }
  return { svg: table.svg, entries, captions: table.captions, features: { events: layout.events.length, marks: layout.marks.length }, pages: [0] };
}

function noReference(reason) {
  return { source: "none", reason, advanceWidth: 0, bBoxNE: [0, 0], bBoxSW: [0, 0], anchors: {} };
}

function reviewEntry(entry, layout) {
  const staff = layout.staves
    .slice()
    .sort((left, right) => Math.abs(entry.y - (left.y + left.height / 2)) - Math.abs(entry.y - (right.y + right.height / 2)))[0];
  if (staff !== undefined) {
    entry.staffBox = { x: staff.x, top: staff.y, width: staff.width, height: staff.height };
    entry.staffTop = staff.y;
    entry.observedOffset = entry.y - staff.y;
    entry.expectedOffset = entry.observedOffset;
    entry.position = `score position, offset ${entry.observedOffset.toFixed(2)}`;
  }
  if (entry.reference.source === "none") {
    if (entry.frame !== undefined) {
      entry.glyphBox = {
        left: entry.x,
        right: entry.x + chordFrameWidth(entry.frame),
        top: entry.y,
        bottom: entry.y + chordFrameHeight(entry.frame),
      };
    } else {
      const width = guitarTextWidth(entry.value ?? entry.glyph);
      entry.glyphBox = {
        left: entry.x,
        right: entry.x + width,
        top: entry.y - GUITAR_TEXT_SIZE,
        bottom: entry.y + GUITAR_TEXT_SIZE * 0.25,
      };
    }
  } else {
    const data = glyphData(glyphs, entry.borrowedFrom ?? entry.glyph);
    entry.glyphBox = {
      left: entry.x + data.bBox.bBoxSW[0] * entry.scale,
      right: entry.x + data.bBox.bBoxNE[0] * entry.scale,
      top: entry.y - data.bBox.bBoxNE[1] * entry.scale,
      bottom: entry.y - data.bBox.bBoxSW[1] * entry.scale,
    };
  }
  return entry;
}

function guitarReviewSheet(family) {
  const score = family.fixture();
  const layout = layoutScore(score);
  const svg = renderSvg(score, { glyphs });
  const entries = [];
  const diagnostics = [];
  const add = (entry) => entries.push(reviewEntry(entry, layout));

  for (const mark of layout.marks) {
    if (mark.kind !== "technique") continue;
    const hasGlyph = mark.glyphName !== undefined;
    const customPath = mark.shape === "bend" || mark.shape === "whammy";
    const technique = mark.technique ?? (customPath ? mark.shape : mark.value);
    const diagnostic = hasGlyph ? undefined : customPath ? "GUITAR_TECHNIQUE_CUSTOM_PATH" : "GUITAR_TECHNIQUE_TEXT_MARK";
    if (diagnostic !== undefined) diagnostics.push({ code: diagnostic, severity: "info", message: `${technique} is a ${customPath ? "custom path" : "text mark"}; no Bravura glyph is drawn` });
    add({
      glyph: hasGlyph ? mark.glyphName : mark.value,
      smuflName: hasGlyph ? mark.glyphName : customPath ? "none (custom path)" : "none (text mark)",
      x: mark.x, y: mark.y, scale: mark.glyphScale ?? 1,
      value: mark.value,
      technique,
      source: `mark:${technique}`,
      rowLabel: family.title,
      internal: hasGlyph ? internalName(glyphs, mark.glyphName) : customPath ? `${technique} arrow` : `text mark: ${mark.value}`,
      position: "score position (see TAB)",
      reference: hasGlyph ? referenceFor(glyphs, mark.glyphName) : noReference(customPath ? "no Bravura glyph; custom path" : "no Bravura glyph; text mark"),
      zeroInk: hasGlyph ? !glyphData(glyphs, mark.glyphName).hasOutline : false,
      ...(diagnostic === undefined ? {} : { diagnostic }),
    });
  }
  for (const span of layout.spans) {
    if (!["hammer-on", "pull-off", "slide", "palm-mute", "let-ring", "vibrato", "tap"].includes(span.kind)) continue;
    const value = span.text ?? span.kind;
    diagnostics.push({ code: "GUITAR_TECHNIQUE_CUSTOM_SPAN", severity: "info", message: `${span.kind} is a line/text span; no Bravura glyph is drawn` });
    add({
      glyph: value,
      smuflName: `none (${span.kind} span)`,
      x: span.x1, y: span.y1, scale: 1,
      value,
      technique: span.kind,
      source: `span:${span.kind}`,
      rowLabel: family.title,
      internal: `${span.kind} span: ${value}`,
      position: "score position (see TAB)",
      reference: noReference("no Bravura glyph; text/custom span"),
      zeroInk: false,
      diagnostic: "GUITAR_TECHNIQUE_CUSTOM_SPAN",
    });
  }
  for (const chord of layout.chordSymbols) {
    if (chord.frame === undefined) continue;
    const top = chordFrameTop(chord.y, chord.frame, chord.placement);
    diagnostics.push({ code: "CHORD_DIAGRAM_CUSTOM_GRID", severity: "info", message: `${chord.value} uses the custom chord grid; no Bravura glyph is drawn` });
    add({
      glyph: chord.value,
      smuflName: "none (custom chord grid)",
      x: chord.frameX ?? chord.x + 4, y: top, scale: 1,
      value: chord.value,
      technique: "chord-diagram",
      source: "chord-diagram",
      rowLabel: family.title,
      internal: `${chord.value} chord diagram, ${chord.frame.strings}x${chord.frame.frets}`,
      position: `above staff, grid top offset ${(top - (layout.staves[0]?.y ?? 0)).toFixed(2)}`,
      reference: noReference("no Bravura glyph; custom chord grid"),
      zeroInk: false,
      diagnostic: "CHORD_DIAGRAM_CUSTOM_GRID",
      frame: chord.frame,
    });
  }

  for (const diagnostic of layout.diagnostics) if (diagnostic.code === "MISSING_GLYPH") diagnostics.push(diagnostic);

  const table = appendCaptionTable(glyphs, svg, entries, { id: family.id, title: `${family.title} — glyph index` });
  for (const caption of table.captions) {
    const entry = entries.find((candidate) => candidate.glyph === caption.glyph && Math.abs(candidate.x - caption.x) <= 1e-6 && Math.abs(candidate.y - caption.y) <= 1e-6);
    if (entry !== undefined) entry.captionBox = caption.captionBox;
  }
  return { svg: table.svg, entries, captions: table.captions, diagnostics, features: { marks: layout.marks.length, spans: layout.spans.length, chordSymbols: layout.chordSymbols.length }, pages: [0] };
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
    { label: "Stacked examples", items: [
      { name: "3/4", composite: { numerator: ["timeSig3"], denominator: ["timeSig4"] } },
      { name: "6/8", composite: { numerator: ["timeSig6"], denominator: ["timeSig8"] } },
      { name: "12/8", composite: { numerator: ["timeSig1", "timeSig2"], denominator: ["timeSig8"] } },
      { name: "5/4", composite: { numerator: ["timeSig5"], denominator: ["timeSig4"] } },
      { name: "7/8", composite: { numerator: ["timeSig7"], denominator: ["timeSig8"] } },
      { name: "2/2", composite: { numerator: ["timeSig2"], denominator: ["timeSig2"] } },
    ] },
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
  { id: "percussion", title: "Percussion — GM 35–87, durations and open hi-hat", kind: "score", fixture: percussionReviewScore, layoutOptions: { layoutMode: "page", maxMeasuresPerSystem: 9, maxSystemsPerPage: 8 }, allPages: true },
  { id: "tab-techniques", title: "TAB techniques", kind: "score", fixture: guitarTechniqueScore },
  { id: "guitar-techniques", title: "Guitar techniques", kind: "guitar", fixture: guitarTechniqueScore },
  { id: "guitar-technique-marks", title: "Guitar technique marks — bend, slide, hammer, pull, harmonic, palm mute, vibrato, let ring", kind: "guitar-review", fixture: guitarTechniqueReviewScore },
  { id: "guitar-chord-diagrams", title: "Guitar chord diagrams — Bravura review", kind: "guitar-review", fixture: guitarChordDiagramScore },
];

export function buildGlyphSheets({ write = true } = {}) {
  const report = { generatedBy: "npm run glyph:sheets", families: [] };
  const sheets = new Map();
  if (write) mkdirSync(outDir, { recursive: true });
  for (const family of FAMILIES) {
    const sheet = family.kind === "direct" ? directSheet(family) : family.kind === "guitar" ? guitarSheet(family) : family.kind === "guitar-review" ? guitarReviewSheet(family) : scoreSheet(family);
    const svg = `${sheet.svg}\n`;
    sheets.set(family.id, svg);
    if (write) writeFileSync(`${outDir}/${family.id}.svg`, svg);
    report.families.push({ id: family.id, title: family.title, kind: family.kind, ...(family.page === undefined ? {} : { page: family.page }), file: `test/fixtures/glyph-sheets/${family.id}.svg`, entries: sheet.entries, captions: sheet.captions ?? [], ...(sheet.features === undefined ? {} : { features: sheet.features }), ...(sheet.diagnostics === undefined ? {} : { diagnostics: sheet.diagnostics }), ...(sheet.pages === undefined ? {} : { pages: sheet.pages }) });
  }
  const json = `${JSON.stringify(report, null, 2)}\n`;
  if (write) writeFileSync(`${outDir}/glyph-sheets.json`, json);
  return { sheets, report, json };
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { report } = buildGlyphSheets();
  for (const family of report.families) console.log(`${family.id}: ${family.entries.length} glyph entries, ${(family.captions ?? []).length} captions`);
  console.log(`wrote ${FAMILIES.length} sheets and glyph-sheets.json`);
}

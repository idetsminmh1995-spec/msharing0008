import type { Rect } from "../geometry/primitives.js";
import type { NoteheadShapeName } from "../document/model.js";
import {
  BRAVURA_VERSION,
  SMUFL_ANCHORS,
  SMUFL_ENGRAVING_DEFAULTS,
  SMUFL_FONT_NAME,
  SMUFL_GLYPH_DATA,
  SMUFL_UNITS_PER_EM,
  SMUFL_UNITS_PER_STAFF_SPACE,
  type SmuflAnchor,
  type SmuflEngravingDefaults,
  type SmuflGlyphData,
} from "./bravura-data.js";

export {
  BRAVURA_VERSION,
  SMUFL_ANCHORS,
  SMUFL_ENGRAVING_DEFAULTS,
  SMUFL_FONT_NAME,
  SMUFL_GLYPH_DATA,
  SMUFL_UNITS_PER_EM,
  SMUFL_UNITS_PER_STAFF_SPACE,
};
export type { SmuflAnchor, SmuflEngravingDefaults, SmuflGlyphData };

export type { NoteheadShapeName };
export type GlyphDirection = "up" | "down";
export type ArticulationPlacement = "above" | "below" | undefined;

export interface SmuflGlyphMetrics {
  readonly width: number;
  readonly height: number;
  readonly advance: number;
}

export interface PlacedSmuflGlyph {
  readonly d: string;
  readonly transform: string;
}

export interface PlacedSmuflGlyphAtOrigin extends PlacedSmuflGlyph {
  readonly bounds: Rect;
}

export function smuflGlyphNames(): readonly string[] {
  return Object.keys(SMUFL_GLYPH_DATA);
}

export function hasSmuflGlyph(name: string): boolean {
  return Object.prototype.hasOwnProperty.call(SMUFL_GLYPH_DATA, name);
}

export function smuflGlyph(name: string): SmuflGlyphData | undefined {
  return hasSmuflGlyph(name) ? SMUFL_GLYPH_DATA[name] : undefined;
}

export function requireSmuflGlyph(name: string): SmuflGlyphData {
  const glyph = smuflGlyph(name);
  if (glyph === undefined) throw new Error(`Unknown SMuFL glyph: ${name}`);
  return glyph;
}

/** Glyph bounds and advance in staff spaces, derived from the pinned SMuFL metadata. */
/** SMuFL anchor points for a glyph, in staff spaces relative to its origin. */
export function smuflAnchors(name: string): Readonly<Record<string, SmuflAnchor>> | undefined {
  return SMUFL_ANCHORS[name];
}

export function smuflAnchor(name: string, anchor: string): SmuflAnchor | undefined {
  return SMUFL_ANCHORS[name]?.[anchor];
}

export function smuflGlyphMetrics(name: string): SmuflGlyphMetrics {
  const glyph = requireSmuflGlyph(name);
  return {
    width: (glyph.bBoxNE[0] - glyph.bBoxSW[0]) / SMUFL_UNITS_PER_STAFF_SPACE,
    height: (glyph.bBoxNE[1] - glyph.bBoxSW[1]) / SMUFL_UNITS_PER_STAFF_SPACE,
    advance: glyph.advance / SMUFL_UNITS_PER_STAFF_SPACE,
  };
}

/**
 * Maps a SMuFL outline onto an SVG rectangle. The stored outline is y-up in
 * font units; the returned transform flips y into SVG space and scales the
 * glyph bounding box onto `rect`, so layout geometry keeps its own numbers.
 */
export function placeSmuflGlyph(name: string, rect: Rect): PlacedSmuflGlyph {
  const glyph = requireSmuflGlyph(name);
  const [southWestX, southWestY] = glyph.bBoxSW;
  const [northEastX, northEastY] = glyph.bBoxNE;
  const glyphWidth = northEastX - southWestX;
  const glyphHeight = northEastY - southWestY;
  const scaleX = glyphWidth === 0 ? 1 : rect.width / glyphWidth;
  const scaleY = glyphHeight === 0 ? 1 : rect.height / glyphHeight;
  const translateX = rect.x - southWestX * scaleX;
  const translateY = rect.y + northEastY * scaleY;
  return {
    d: glyph.path,
    transform: `translate(${formatNumber(translateX)} ${formatNumber(translateY)}) scale(${formatNumber(scaleX)} ${formatNumber(-scaleY)})`,
  };
}

/**
 * Places a SMuFL glyph at its own origin (the glyph reference point) at the
 * natural SMuFL size for `staffSpace`. Clefs and other anchored glyphs use
 * this so the reference line, not the bounding box, is what stays fixed.
 */
export function placeSmuflGlyphAtOrigin(name: string, originX: number, originY: number, staffSpace: number): PlacedSmuflGlyphAtOrigin {
  const glyph = requireSmuflGlyph(name);
  const scale = staffSpace / SMUFL_UNITS_PER_STAFF_SPACE;
  const [southWestX, southWestY] = glyph.bBoxSW;
  const [northEastX, northEastY] = glyph.bBoxNE;
  return {
    d: glyph.path,
    transform: `translate(${formatNumber(originX)} ${formatNumber(originY)}) scale(${formatNumber(scale)} ${formatNumber(-scale)})`,
    bounds: {
      x: originX + southWestX * scale,
      y: originY - northEastY * scale,
      width: (northEastX - southWestX) * scale,
      height: (northEastY - southWestY) * scale,
    },
  };
}

export function noteheadGlyphName(shape: NoteheadShapeName, filled: boolean, whole: boolean, doubleWhole = false, longa = false, maxima = false): string {
  if (maxima) return "mensuralNoteheadMaximaWhite";
  if (longa) return "mensuralNoteheadLongaWhite";
  if (doubleWhole) {
    switch (shape) {
      case "x": return "noteheadXDoubleWhole";
      case "diamond": return "noteheadDiamondDoubleWhole";
      case "triangle": return "noteheadTriangleUpDoubleWhole";
      case "inverted-triangle": return "noteheadTriangleDownDoubleWhole";
      case "square":
      case "rectangle": return "noteheadDoubleWholeSquare";
      case "slash": return "noteheadSlashWhiteDoubleWhole";
      case "circle-x": return "noteheadCircleXDoubleWhole";
      case "circled": return "noteheadCircledDoubleWhole";
      case "slashed": return "noteheadSlashedDoubleWhole1";
      case "back-slashed": return "noteheadSlashedDoubleWhole2";
      case "plus": return "noteheadPlusDoubleWhole";
      case "cluster": return "noteheadClusterDoubleWhole2nd";
      case "arrow-up": return "noteheadLargeArrowUpDoubleWhole";
      case "arrow-down": return "noteheadLargeArrowDownDoubleWhole";
      case "shape-do": return "noteShapeIsoscelesTriangleDoubleWhole";
      case "shape-re": return "noteShapeMoonDoubleWhole";
      case "shape-mi": return "noteShapeDiamondDoubleWhole";
      case "shape-fa": return "noteShapeTriangleRightDoubleWhole";
      case "shape-fa-up":
      case "shape-ti": return "noteShapeTriangleUpDoubleWhole";
      case "shape-so": return "noteShapeSquareDoubleWhole";
      case "shape-la": return "noteShapeKeystoneDoubleWhole";
      case "none": return "noteheadNull";
      case "normal":
      default: return "noteheadDoubleWhole";
    }
  }
  const suffix = whole ? "Whole" : filled ? "Black" : "Half";
  switch (shape) {
    case "x": return `noteheadX${suffix}`;
    case "diamond": return `noteheadDiamond${suffix}`;
    case "triangle": return `noteheadTriangleUp${suffix}`;
    case "inverted-triangle": return `noteheadTriangleDown${suffix}`;
    case "square":
    case "rectangle": return filled ? "noteheadSquareBlack" : "noteheadSquareWhite";
    case "slash": return whole ? "noteheadSlashWhiteWhole" : filled ? "noteheadSlashHorizontalEnds" : "noteheadSlashWhiteHalf";
    case "circle-x": return whole ? "noteheadCircleXWhole" : filled ? "noteheadCircleX" : "noteheadCircleXHalf";
    case "circled": return `noteheadCircled${suffix}`;
    case "slashed": return `noteheadSlashed${suffix}1`;
    case "back-slashed": return `noteheadSlashed${suffix}2`;
    case "plus": return `noteheadPlus${suffix}`;
    case "cluster": return `noteheadCluster${whole ? "Whole" : filled ? "Quarter" : "Half"}2nd`;
    case "arrow-up": return `noteheadLargeArrowUp${suffix}`;
    case "arrow-down": return `noteheadLargeArrowDown${suffix}`;
    case "shape-do": return filled ? "noteShapeIsoscelesTriangleBlack" : "noteShapeIsoscelesTriangleWhite";
    case "shape-re": return filled ? "noteShapeMoonBlack" : "noteShapeMoonWhite";
    case "shape-mi": return filled ? "noteShapeDiamondBlack" : "noteShapeDiamondWhite";
    case "shape-fa": return filled ? "noteShapeTriangleRightBlack" : "noteShapeTriangleRightWhite";
    case "shape-fa-up": return filled ? "noteShapeTriangleUpBlack" : "noteShapeTriangleUpWhite";
    case "shape-so": return filled ? "noteShapeSquareBlack" : "noteShapeSquareWhite";
    case "shape-la": return filled ? "noteShapeKeystoneBlack" : "noteShapeKeystoneWhite";
    case "shape-ti": return filled ? "noteShapeTriangleUpBlack" : "noteShapeTriangleUpWhite";
    case "none": return "noteheadNull";
    case "normal":
    default: return whole ? "noteheadWhole" : filled ? "noteheadBlack" : "noteheadHalf";
  }
}

export function restGlyphName(durationValue: number): string {
  if (durationValue >= 8) return "restMaxima";
  if (durationValue >= 4) return "restLonga";
  if (durationValue >= 2) return "restDoubleWhole";
  if (durationValue >= 1) return "restWhole";
  if (durationValue >= 0.5) return "restHalf";
  if (durationValue >= 0.25) return "restQuarter";
  if (durationValue >= 0.125) return "rest8th";
  if (durationValue >= 0.0625) return "rest16th";
  if (durationValue >= 0.03125) return "rest32nd";
  if (durationValue >= 0.015625) return "rest64th";
  return "rest128th";
}

const ACCIDENTAL_GLYPHS: Readonly<Record<string, string>> = {
  "-2": "accidentalDoubleFlat",
  "-1.5": "accidentalThreeQuarterTonesFlatZimmermann",
  "-1": "accidentalFlat",
  "-0.5": "accidentalQuarterToneFlatStein",
  "0": "accidentalNatural",
  "0.5": "accidentalQuarterToneSharpStein",
  "1": "accidentalSharp",
  "1.5": "accidentalThreeQuarterTonesSharpStein",
  "2": "accidentalDoubleSharp",
  "2.5": "accidentalFiveQuarterTonesSharpArrowUp",
  "-2.5": "accidentalFiveQuarterTonesFlatArrowDown",
};

export function accidentalGlyphName(alter: number): string | undefined {
  return ACCIDENTAL_GLYPHS[String(alter)];
}

export function clefGlyphName(sign: string, stringCount?: number): string | undefined {
  if (sign === "G") return "gClef";
  if (sign === "F") return "fClef";
  if (sign === "C") return "cClef";
  if (sign === "percussion") return "unpitchedPercussionClef1";
  // SMuFL defines only 4- and 6-string TAB clefs; a tablature staff with any
  // other string count takes the nearer of the two.
  if (sign === "TAB") return stringCount === 4 ? "4stringTabClef" : "6stringTabClef";
  return undefined;
}

const ARTICULATION_GLYPHS: Readonly<Record<string, string>> = {
  staccato: "articStaccato",
  staccatissimo: "articStaccatissimo",
  accent: "articAccent",
  "strong-accent": "articMarcato",
  marcato: "articMarcato",
  tenuto: "articTenuto",
};

export function articulationGlyphName(value: string, placement: ArticulationPlacement): string | undefined {
  const stem = ARTICULATION_GLYPHS[value];
  if (stem === undefined) return undefined;
  return `${stem}${placement === "below" ? "Below" : "Above"}`;
}

const DYNAMIC_GLYPHS: Readonly<Record<string, string>> = {
  p: "dynamicPiano",
  pp: "dynamicPP",
  ppp: "dynamicPPP",
  pppp: "dynamicPPPP",
  ppppp: "dynamicPPPPP",
  pppppp: "dynamicPPPPPP",
  f: "dynamicForte",
  ff: "dynamicFF",
  fff: "dynamicFFF",
  ffff: "dynamicFFFF",
  fffff: "dynamicFFFFF",
  ffffff: "dynamicFFFFFF",
  m: "dynamicMezzo",
  mp: "dynamicMP",
  mf: "dynamicMF",
  s: "dynamicSforzando",
  sf: "dynamicSforzando",
  sfp: "dynamicSforzandoPiano",
  sfpp: "dynamicSforzandoPianissimo",
  sfzp: "dynamicSforzandoPiano",
  z: "dynamicZ",
  sfz: "dynamicSforzato",
  sffz: "dynamicSforzatoFF",
  sfffz: "dynamicSforzatoFF",
  fz: "dynamicForzando",
  r: "dynamicRinforzando",
  rf: "dynamicRinforzando",
  rfz: "dynamicRinforzando1",
  pf: "dynamicPF",
  fp: "dynamicFortePiano",
  n: "dynamicNiente",
};

export function dynamicGlyphName(value: string): string | undefined {
  return DYNAMIC_GLYPHS[value.trim().toLowerCase()];
}

export function tremoloGlyphName(marks: number): string | undefined {
  if (marks < 1 || marks > 5 || !Number.isInteger(marks)) return undefined;
  return `tremolo${marks}`;
}

export function pedalGlyphName(value: string): string | undefined {
  if (value === "start" || value === "continue") return "keyboardPedalPed";
  if (value === "stop") return "keyboardPedalUp";
  if (value === "change") return "keyboardPedalHalf";
  return undefined;
}

export function ottavaGlyphName(size: string, placement: "above" | "below" | undefined): string | undefined {
  if (size !== "8") return undefined;
  return placement === "below" ? "ottavaBassa" : "ottavaAlta";
}

export function tupletDigitGlyphName(digit: number): string {
  return `tuplet${digit}`;
}

export function metNoteGlyphName(beatUnit: number, placement: "above" | "below" | undefined): string | undefined {
  if (beatUnit === 1) return "metNoteWhole";
  if (beatUnit === 2) return placement === "below" ? "metNoteHalfDown" : "metNoteHalfUp";
  if (beatUnit === 4) return placement === "below" ? "metNoteQuarterDown" : "metNoteQuarterUp";
  if (beatUnit === 8) return placement === "below" ? "metNote8thDown" : "metNote8thUp";
  if (beatUnit === 16) return placement === "below" ? "metNote16thDown" : "metNote16thUp";
  if (beatUnit === 32) return placement === "below" ? "metNote32ndDown" : "metNote32ndUp";
  return undefined;
}

const ORNAMENT_GLYPHS: Readonly<Record<string, string>> = {
  trill: "ornamentTrill",
  mordent: "ornamentMordent",
  "inverted-mordent": "ornamentShortTrill",
  turn: "ornamentTurn",
  "inverted-turn": "ornamentTurnInverted",
  "delayed-turn": "ornamentTurn",
  "delayed-inverted-turn": "ornamentTurnInverted",
  "vertical-turn": "ornamentTurnSlash",
  shake: "ornamentShake3",
  haydn: "ornamentHaydn",
};

export function ornamentGlyphName(value: string): string | undefined {
  return ORNAMENT_GLYPHS[value];
}

const FERMATA_BASES: Readonly<Record<string, string>> = {
  normal: "fermata",
  angled: "fermataShort",
  square: "fermataLong",
  "double-angled": "fermataVeryShort",
  "double-square": "fermataVeryLong",
  "double-dot": "fermata",
  "half-curve": "fermata",
  curlew: "fermata",
};

export function fermataGlyphName(type: string, placement: "above" | "below" | undefined): string | undefined {
  const base = FERMATA_BASES[type];
  if (base === undefined) return undefined;
  return `${base}${placement === "below" ? "Below" : "Above"}`;
}

const FLAG_COUNTS: Readonly<Record<number, string>> = { 1: "8th", 2: "16th", 3: "32nd", 4: "64th", 5: "128th" };

export function flagGlyphName(count: number, direction: GlyphDirection): string {
  const name = FLAG_COUNTS[Math.min(5, Math.max(1, count))];
  return `flag${name}${direction === "down" ? "Down" : "Up"}`;
}

export function timeSignatureDigitGlyphName(digit: number): string {
  if (!Number.isInteger(digit) || digit < 0 || digit > 9) throw new Error(`Not a time-signature digit: ${digit}`);
  return `timeSig${digit}`;
}

function formatNumber(value: number): string {
  return Number(value.toFixed(6)).toString();
}

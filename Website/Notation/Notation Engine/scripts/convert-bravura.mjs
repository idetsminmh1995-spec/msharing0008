import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import opentype from "opentype.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const bravuraDir = `${root}third_party/bravura/`;
const outputPath = `${root}src/geometry/bravura-data.ts`;

const GLYPH_NAMES = [
  "gClef", "fClef", "cClef", "unpitchedPercussionClef1", "4stringTabClef", "gClef8vb", "gClef8va", "fClef8vb", "fClef8va", "cClef8vb",
  "noteheadDoubleWhole", "noteheadWhole", "noteheadHalf", "noteheadBlack", "noteheadXBlack", "noteheadXHalf", "noteheadXWhole",
  "noteheadDiamondBlack", "noteheadDiamondHalf", "noteheadDiamondWhole", "noteheadTriangleUpBlack", "noteheadTriangleDownBlack",
  "noteheadSlashHorizontalEnds", "noteheadSlashVerticalEnds", "noteheadNull",
  "accidentalFlat", "accidentalNatural", "accidentalSharp", "accidentalDoubleFlat", "accidentalDoubleSharp",
  "accidentalQuarterFlatEqualTempered", "accidentalQuarterSharpEqualTempered",
  "restWhole", "restHalf", "restQuarter", "rest8th", "rest16th", "rest32nd", "rest64th", "rest128th",
  "restWholeLegerLine", "restHalfLegerLine",
  "flag8thUp", "flag8thDown", "flag16thUp", "flag16thDown", "flag32ndUp", "flag32ndDown", "flag64thUp", "flag64thDown",
  "flag128thUp", "flag128thDown",
  "timeSig0", "timeSig1", "timeSig2", "timeSig3", "timeSig4", "timeSig5", "timeSig6", "timeSig7", "timeSig8", "timeSig9",
  "timeSigCommon", "timeSigCutCommon", "timeSigPlus", "timeSigMinus", "timeSigParensLeft", "timeSigParensRight",
  "augmentationDot",
  "articStaccatoAbove", "articStaccatoBelow", "articAccentAbove", "articAccentBelow", "articTenutoAbove", "articTenutoBelow",
  "articMarcatoAbove", "articMarcatoBelow", "articStaccatissimoAbove", "articStaccatissimoBelow",
  "articAccentStaccatoAbove", "articAccentStaccatoBelow", "articTenutoStaccatoAbove", "articTenutoStaccatoBelow",
  "articTenutoAccentAbove", "articTenutoAccentBelow",
  "dynamicPiano", "dynamicMezzo", "dynamicForte", "dynamicRinforzando", "dynamicSforzando", "dynamicZ", "dynamicNiente",
  "fermataAbove", "fermataBelow", "breathMarkComma", "caesura",
  "ornamentTrill", "ornamentTurn", "ornamentMordent", "ornamentShortTrill", "ornamentTremblement",
];

function formatNumber(value) {
  const rounded = Math.abs(value) < 1e-9 ? 0 : Number(value.toFixed(4));
  return String(rounded);
}

function pathToSvg(path, scale) {
  const parts = [];
  for (const command of path.commands) {
    const x = (value) => formatNumber(value * scale);
    const y = (value) => formatNumber(-value * scale);
    if (command.type === "M") parts.push(`M${x(command.x)} ${y(command.y)}`);
    else if (command.type === "L") parts.push(`L${x(command.x)} ${y(command.y)}`);
    else if (command.type === "C") parts.push(`C${x(command.x1)} ${y(command.y1)} ${x(command.x2)} ${y(command.y2)} ${x(command.x)} ${y(command.y)}`);
    else if (command.type === "Q") parts.push(`Q${x(command.x1)} ${y(command.y1)} ${x(command.x)} ${y(command.y)}`);
    else if (command.type === "Z") parts.push("Z");
    else throw new Error(`Unsupported path command ${command.type}`);
  }
  return parts.join("");
}

function sortedObject(entries) {
  return Object.fromEntries([...entries].sort(([left], [right]) => left.localeCompare(right)));
}

export function generateBravuraData() {
  const font = opentype.parse(readFileSync(`${bravuraDir}Bravura.otf`).buffer);
  const metadata = JSON.parse(readFileSync(`${bravuraDir}Bravura.json`, "utf8"));
  const glyphNames = JSON.parse(readFileSync(`${bravuraDir}glyphnames.json`, "utf8"));
  if (metadata.fontName !== "Bravura" || String(metadata.fontVersion) !== "1.482") {
    throw new Error(`Expected Bravura 1.482, found ${metadata.fontName} ${metadata.fontVersion}`);
  }
  const unitsPerEm = font.unitsPerEm;
  const scale = 4 / unitsPerEm;
  const glyphs = {};
  for (const name of GLYPH_NAMES) {
    const definition = glyphNames[name];
    if (definition === undefined) throw new Error(`SMuFL glyphnames has no ${name}`);
    const codepoint = Number.parseInt(definition.codepoint.slice(2), 16);
    const glyphIndex = font.tables.cmap.glyphIndexMap[codepoint];
    if (glyphIndex === undefined) throw new Error(`Bravura has no glyph for ${name} U+${codepoint.toString(16).toUpperCase()}`);
    const glyph = font.glyphs.get(glyphIndex);
    const bbox = metadata.glyphBBoxes[name];
    const advanceWidth = metadata.glyphAdvanceWidths[name];
    if (advanceWidth === undefined) throw new Error(`Bravura metadata has no advance width for ${name}`);
    const bBox = bbox === undefined
      ? { xMin: 0, yMin: 0, xMax: advanceWidth, yMax: 0 }
      : { xMin: bbox.bBoxSW[0], yMin: bbox.bBoxSW[1], xMax: bbox.bBoxNE[0], yMax: bbox.bBoxNE[1] };
    const anchors = metadata.glyphsWithAnchors[name];
    glyphs[name] = {
      name,
      codepoint,
      advanceWidth,
      bBox,
      path: pathToSvg(glyph.getPath(0, 0, unitsPerEm), scale),
      ...(anchors === undefined ? {} : { anchors: sortedObject(Object.entries(anchors)) }),
    };
  }
  const engravingDefaults = sortedObject(Object.entries(metadata.engravingDefaults));
  const lines = [
    "// Generated by scripts/convert-bravura.mjs. Do not edit by hand.",
    "// Source: Bravura 1.482 and SMuFL glyphnames metadata; see third_party/bravura/SOURCE.json.",
    "",
    "export interface BravuraBoundingBox {",
    "  readonly xMin: number;",
    "  readonly yMin: number;",
    "  readonly xMax: number;",
    "  readonly yMax: number;",
    "}",
    "",
    "export interface BravuraGlyphData {",
    "  readonly name: string;",
    "  readonly codepoint: number;",
    "  readonly advanceWidth: number;",
    "  readonly bBox: BravuraBoundingBox;",
    "  readonly path: string;",
    "  readonly anchors?: Readonly<Record<string, readonly [number, number]>>;",
    "}",
    "",
    'export const BRAVURA_VERSION = "1.482";',
    `export const BRAVURA_FONT_UNITS_PER_EM = ${unitsPerEm};`,
    `export const BRAVURA_STAFF_SPACE_UNITS = ${unitsPerEm / 4};`,
    `export const BRAVURA_ENGRAVING_DEFAULTS: Readonly<Record<string, number | string | readonly string[]>> = ${JSON.stringify(engravingDefaults, null, 2)};`,
    "",
    "export const BRAVURA_GLYPHS: Readonly<Record<string, BravuraGlyphData>> = {",
    ...Object.entries(glyphs).map(([name, glyph]) => `  ${JSON.stringify(name)}: ${JSON.stringify(glyph)},`),
    "};",
    "",
    `export const BRAVURA_GLYPH_NAMES: readonly string[] = ${JSON.stringify(GLYPH_NAMES)};`,
    "",
  ];
  return lines.join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(outputPath, generateBravuraData());
  console.log(`wrote ${outputPath}`);
}

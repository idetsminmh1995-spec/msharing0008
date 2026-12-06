import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import process from "node:process";
import opentype from "opentype.js";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const bravuraDirectory = `${packageRoot}third_party/bravura`;
const outputPath = `${packageRoot}src/glyphs/bravura-data.ts`;

// Every SMuFL glyph the engine draws. The list is deliberately bounded: the
// conversion stores only these outlines, and a renderer request for a name
// outside it is a diagnostic, not a silent omission.
export const SMUFL_GLYPH_NAMES = [
  "noteheadBlack",
  "noteheadHalf",
  "noteheadWhole",
  "noteheadDoubleWhole",
  "noteheadDoubleWholeSquare",
  "noteheadXDoubleWhole",
  "noteheadDiamondDoubleWhole",
  "noteheadTriangleUpDoubleWhole",
  "noteheadTriangleDownDoubleWhole",
  "noteheadCircleXDoubleWhole",
  "noteheadCircledDoubleWhole",
  "noteheadSlashedDoubleWhole1",
  "noteheadSlashedDoubleWhole2",
  "noteheadPlusDoubleWhole",
  "noteheadClusterDoubleWhole2nd",
  "noteheadLargeArrowUpDoubleWhole",
  "noteheadLargeArrowDownDoubleWhole",
  "noteheadSlashWhiteDoubleWhole",
  "mensuralNoteheadLongaWhite",
  "mensuralNoteheadMaximaWhite",
  "noteheadXBlack",
  "noteheadXHalf",
  "noteheadXWhole",
  "noteheadDiamondBlack",
  "noteheadDiamondHalf",
  "noteheadDiamondWhole",
  "noteheadTriangleUpBlack",
  "noteheadTriangleUpHalf",
  "noteheadTriangleUpWhole",
  "noteheadSquareBlack",
  "noteheadSquareWhite",
  "noteheadSlashHorizontalEnds",
  "noteheadSlashWhiteHalf",
  "noteheadSlashWhiteWhole",
  "noteheadCircleX",
  "noteheadCircleXHalf",
  "noteheadCircleXWhole",
  "noteheadTriangleDownBlack",
  "noteheadTriangleDownHalf",
  "noteheadTriangleDownWhole",
  "noteheadCircledBlack",
  "noteheadCircledHalf",
  "noteheadCircledWhole",
  "noteheadSlashedBlack1",
  "noteheadSlashedHalf1",
  "noteheadSlashedWhole1",
  "noteheadSlashedBlack2",
  "noteheadSlashedHalf2",
  "noteheadSlashedWhole2",
  "noteheadPlusBlack",
  "noteheadPlusHalf",
  "noteheadPlusWhole",
  "noteheadClusterQuarter2nd",
  "noteheadClusterHalf2nd",
  "noteheadClusterWhole2nd",
  "noteheadLargeArrowUpBlack",
  "noteheadLargeArrowUpHalf",
  "noteheadLargeArrowUpWhole",
  "noteheadLargeArrowDownBlack",
  "noteheadLargeArrowDownHalf",
  "noteheadLargeArrowDownWhole",
  "noteShapeIsoscelesTriangleBlack",
  "noteShapeIsoscelesTriangleWhite",
  "noteShapeMoonBlack",
  "noteShapeMoonWhite",
  "noteShapeDiamondBlack",
  "noteShapeDiamondWhite",
  "noteShapeTriangleRightBlack",
  "noteShapeTriangleRightWhite",
  "noteShapeTriangleUpBlack",
  "noteShapeTriangleUpWhite",
  "noteShapeSquareBlack",
  "noteShapeSquareWhite",
  "noteShapeKeystoneBlack",
  "noteShapeKeystoneWhite",
  "noteShapeIsoscelesTriangleDoubleWhole",
  "noteShapeMoonDoubleWhole",
  "noteShapeDiamondDoubleWhole",
  "noteShapeTriangleRightDoubleWhole",
  "noteShapeTriangleUpDoubleWhole",
  "noteShapeSquareDoubleWhole",
  "noteShapeKeystoneDoubleWhole",
  "graceNoteSlashStemUp",
  "graceNoteSlashStemDown",
  "restWhole",
  "restDoubleWhole",
  "restLonga",
  "restMaxima",
  "restHalf",
  "restQuarter",
  "rest8th",
  "rest16th",
  "rest32nd",
  "rest64th",
  "rest128th",
  "accidentalSharp",
  "accidentalFlat",
  "accidentalNatural",
  "accidentalDoubleSharp",
  "accidentalDoubleFlat",
  "accidentalQuarterToneSharpStein",
  "accidentalQuarterToneFlatStein",
  "accidentalThreeQuarterTonesSharpStein",
  "accidentalThreeQuarterTonesFlatZimmermann",
  "accidentalFiveQuarterTonesSharpArrowUp",
  "accidentalFiveQuarterTonesFlatArrowDown",
  "augmentationDot",
  "gClef",
  "fClef",
  "cClef",
  "unpitchedPercussionClef1",
  "4stringTabClef",
  "6stringTabClef",
  "segno",
  "coda",
  "articStaccatoAbove",
  "articStaccatoBelow",
  "articStaccatissimoAbove",
  "articStaccatissimoBelow",
  "articAccentAbove",
  "articAccentBelow",
  "articMarcatoAbove",
  "articMarcatoBelow",
  "articTenutoAbove",
  "articTenutoBelow",
  "dynamicPiano",
  "dynamicPP",
  "dynamicPPP",
  "dynamicPPPP",
  "dynamicPPPPP",
  "dynamicPPPPPP",
  "dynamicForte",
  "dynamicFF",
  "dynamicFFF",
  "dynamicFFFF",
  "dynamicFFFFF",
  "dynamicFFFFFF",
  "dynamicMezzo",
  "dynamicMP",
  "dynamicMF",
  "dynamicSforzando",
  "dynamicSforzandoPiano",
  "dynamicSforzandoPianissimo",
  "dynamicSforzato",
  "dynamicSforzatoFF",
  "dynamicForzando",
  "dynamicRinforzando",
  "dynamicRinforzando1",
  "dynamicRinforzando2",
  "dynamicPF",
  "dynamicFortePiano",
  "dynamicNiente",
  "dynamicZ",
  "dynamicCrescendoHairpin",
  "dynamicDiminuendoHairpin",
  "timeSigCommon",
  "timeSigCutCommon",
  "fermataAbove",
  "fermataBelow",
  "fermataShortAbove",
  "fermataShortBelow",
  "fermataLongAbove",
  "fermataLongBelow",
  "fermataVeryShortAbove",
  "fermataVeryShortBelow",
  "fermataVeryLongAbove",
  "fermataVeryLongBelow",
  "ornamentTrill",
  "ornamentMordent",
  "ornamentShortTrill",
  "ornamentTurn",
  "ornamentTurnInverted",
  "ornamentTurnSlash",
  "ornamentShake3",
  "ornamentHaydn",
  "metNoteWhole",
  "metNoteHalfUp",
  "metNoteHalfDown",
  "metNoteQuarterUp",
  "metNoteQuarterDown",
  "metNote8thUp",
  "metNote8thDown",
  "metNote16thUp",
  "metNote16thDown",
  "metNote32ndUp",
  "metNote32ndDown",
  "tuplet0",
  "tuplet1",
  "tuplet2",
  "tuplet3",
  "tuplet4",
  "tuplet5",
  "tuplet6",
  "tuplet7",
  "tuplet8",
  "tuplet9",
  "repeatDot",
  "keyboardPedalPed",
  "keyboardPedalUp",
  "keyboardPedalHalf",
  "tremolo1",
  "tremolo2",
  "tremolo3",
  "tremolo4",
  "tremolo5",
  "wiggleTrill",
  "ottavaAlta",
  "ottavaBassa",
  "pluckedSnapPizzicatoAbove",
  "pluckedSnapPizzicatoBelow",
  "flag8thUp",
  "flag16thUp",
  "flag32ndUp",
  "flag64thUp",
  "flag128thUp",
  "flag8thDown",
  "flag16thDown",
  "flag32ndDown",
  "flag64thDown",
  "flag128thDown",
  "timeSig0",
  "timeSig1",
  "timeSig2",
  "timeSig3",
  "timeSig4",
  "timeSig5",
  "timeSig6",
  "timeSig7",
  "timeSig8",
  "timeSig9",
];

function parseCodepoint(value) {
  const match = /^U\+([0-9A-F]+)$/.exec(value);
  if (match === null) throw new Error(`Unexpected SMuFL codepoint: ${value}`);
  return Number.parseInt(match[1], 16);
}

function num(value) {
  const rounded = Number(value.toFixed(3));
  return rounded === 0 ? 0 : rounded;
}

// opentype.js emits y-down coordinates for an SVG baseline origin. SMuFL
// metadata and the engine use y-up staff space, so the y value is negated here.
function commandToSvg(command) {
  const p = (value) => num(-value);
  switch (command.type) {
    case "M":
      return `M ${num(command.x)} ${p(command.y)}`;
    case "L":
      return `L ${num(command.x)} ${p(command.y)}`;
    case "C":
      return `C ${num(command.x1)} ${p(command.y1)} ${num(command.x2)} ${p(command.y2)} ${num(command.x)} ${p(command.y)}`;
    case "Q":
      return `Q ${num(command.x1)} ${p(command.y1)} ${num(command.x)} ${p(command.y)}`;
    case "Z":
      return "Z";
    default:
      throw new Error(`Unsupported path command: ${command.type}`);
  }
}

export async function generateBravuraModule() {
  const [fontBuffer, metadataText, glyphNamesText] = await Promise.all([
    readFile(`${bravuraDirectory}/Bravura.otf`),
    readFile(`${bravuraDirectory}/Bravura.json`, "utf8"),
    readFile(`${bravuraDirectory}/glyphnames.json`, "utf8"),
  ]);
  const metadata = JSON.parse(metadataText);
  const glyphNames = JSON.parse(glyphNamesText);
  const arrayBuffer = fontBuffer.buffer.slice(fontBuffer.byteOffset, fontBuffer.byteOffset + fontBuffer.byteLength);
  const font = opentype.parse(arrayBuffer);
  if (font.unitsPerEm !== 1000) throw new Error(`Unexpected Bravura unitsPerEm: ${font.unitsPerEm}`);

  const entries = SMUFL_GLYPH_NAMES.map((name) => {
    const record = glyphNames[name];
    if (record === undefined) throw new Error(`SMuFL glyph name not found: ${name}`);
    const codepoint = parseCodepoint(record.codepoint);
    const glyph = font.charToGlyph(String.fromCodePoint(codepoint));
    if (glyph.index === 0) throw new Error(`Bravura has no glyph for ${name} (U+${codepoint.toString(16).toUpperCase()})`);
    const bbox = glyph.getBoundingBox();
    const expected = metadata.glyphBBoxes[name];
    if (expected === undefined) throw new Error(`Bravura metadata has no bbox for ${name}`);
    const expectedSw = [num(expected.bBoxSW[0] * 250), num(expected.bBoxSW[1] * 250)];
    const expectedNe = [num(expected.bBoxNE[0] * 250), num(expected.bBoxNE[1] * 250)];
    const near = (a, b) => Math.abs(a - b) < 0.01;
    if (!near(bbox.x1, expectedSw[0]) || !near(bbox.y1, expectedSw[1]) || !near(bbox.x2, expectedNe[0]) || !near(bbox.y2, expectedNe[1])) {
      throw new Error(`Bravura outline and metadata disagree for ${name}`);
    }
    const path = glyph.getPath(0, 0, font.unitsPerEm).commands.map(commandToSvg).join(" ");
    return { name, codepoint, advance: num(glyph.advanceWidth), bBoxSW: expectedSw, bBoxNE: expectedNe, path };
  });

  const defaultEntries = Object.entries(metadata.engravingDefaults ?? {}).filter(([, value]) => typeof value === "number");
  const anchorEntries = SMUFL_GLYPH_NAMES
    .filter((name) => metadata.glyphsWithAnchors?.[name] !== undefined)
    .map((name) => [name, metadata.glyphsWithAnchors[name]]);

  const lines = [];
  lines.push("// AUTO-GENERATED by tools/convert-bravura.mjs from third_party/bravura/.");
  lines.push("// Do not edit by hand. Run `npm run bravura:generate` after changing the pinned files.");
  lines.push("");
  lines.push("export interface SmuflGlyphData {");
  lines.push("  readonly codepoint: number;");
  lines.push("  readonly advance: number;");
  lines.push("  readonly bBoxSW: readonly [number, number];");
  lines.push("  readonly bBoxNE: readonly [number, number];");
  lines.push("  readonly path: string;");
  lines.push("}");
  lines.push("");
  lines.push(`export const BRAVURA_VERSION = ${JSON.stringify(metadata.fontVersion)} as const;`);
  lines.push(`export const SMUFL_FONT_NAME = ${JSON.stringify(metadata.fontName)} as const;`);
  lines.push("export const SMUFL_UNITS_PER_EM = 1000 as const;");
  lines.push("export const SMUFL_UNITS_PER_STAFF_SPACE = SMUFL_UNITS_PER_EM / 4;");
  lines.push("");
  lines.push("export interface SmuflEngravingDefaults {");
  for (const [key] of defaultEntries) lines.push(`  readonly ${key}: number;`);
  lines.push("}");
  lines.push("");
  lines.push("export const SMUFL_ENGRAVING_DEFAULTS: SmuflEngravingDefaults = {");
  for (const [key, value] of defaultEntries) lines.push(`  ${key}: ${num(value)},`);
  lines.push("};");
  lines.push("");
  lines.push("export type SmuflAnchor = readonly [number, number];");
  lines.push("");
  lines.push("export const SMUFL_ANCHORS: Readonly<Record<string, Readonly<Record<string, SmuflAnchor>>>> = {");
  for (const [name, anchors] of anchorEntries) {
    lines.push(`  ${JSON.stringify(name)}: {`);
    for (const [key, value] of Object.entries(anchors)) lines.push(`    ${JSON.stringify(key)}: [${num(value[0])}, ${num(value[1])}],`);
    lines.push("  },");
  }
  lines.push("};");
  lines.push("");
  lines.push("export const SMUFL_GLYPH_DATA: Readonly<Record<string, SmuflGlyphData>> = {");
  for (const entry of entries) {
    lines.push(`  ${JSON.stringify(entry.name)}: {`);
    lines.push(`    codepoint: 0x${entry.codepoint.toString(16).toUpperCase()},`);
    lines.push(`    advance: ${entry.advance},`);
    lines.push(`    bBoxSW: [${entry.bBoxSW[0]}, ${entry.bBoxSW[1]}],`);
    lines.push(`    bBoxNE: [${entry.bBoxNE[0]}, ${entry.bBoxNE[1]}],`);
    lines.push(`    path: ${JSON.stringify(entry.path)},`);
    lines.push("  },");
  }
  lines.push("};");
  lines.push("");
  return `${lines.join("\n")}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const moduleText = await generateBravuraModule();
  await writeFile(outputPath, moduleText, "utf8");
  console.log(`Wrote ${outputPath} (${SMUFL_GLYPH_NAMES.length} glyphs, Bravura 1.482).`);
}

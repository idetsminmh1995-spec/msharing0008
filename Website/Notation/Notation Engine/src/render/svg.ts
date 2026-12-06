import type { Diagnostic } from "../diagnostics.js";
import type { Measure, ScoreDocument, Staff } from "../document/model.js";
import type {
  AccidentalGeometry,
  NoteheadGeometry,
  Point,
  Rect,
  RestGeometry,
  StemGeometry,
} from "../geometry/primitives.js";
import type { MarkGeometry, BeamGeometry, DotGeometry, FlagGeometry, SlurGeometry, TieGeometry } from "../geometry/marks.js";
import type { MeasureGeometry, ScoreGeometry, StaffLayoutGeometry, VoiceGeometry } from "../geometry/engraver.js";
import { articulationGlyphId, GLYPH_CATALOG_VERSION, glyphDefinition, glyphIdForAccidental, type GlyphId } from "./glyphs.js";

export interface SvgRenderOptions {
  readonly padding?: number;
  readonly width?: number;
  readonly height?: number;
  readonly title?: string;
  readonly description?: string;
  readonly document?: ScoreDocument;
}

export interface SvgRenderResult {
  readonly svg: string;
  readonly diagnostics: readonly Diagnostic[];
}

const DEFAULT_OPTIONS: Required<Pick<SvgRenderOptions, "padding">> = { padding: 8 };

export function renderScoreSvg(geometry: ScoreGeometry, options: SvgRenderOptions = {}): SvgRenderResult {
  const resolved = { ...DEFAULT_OPTIONS, ...options };
  const diagnostics: Diagnostic[] = [];
  const viewBox = paddedBounds(boundsIncludingTrebleClefs(geometry, options.document), resolved.padding);
  const width = options.width ?? viewBox.width;
  const height = options.height ?? viewBox.height;
  const body: string[] = [];
  body.push(`<title id="score-title">${escapeXml(options.title ?? "M Sharing notation score")}</title>`);
  if (options.description !== undefined) body.push(`<desc id="score-description">${escapeXml(options.description)}</desc>`);
  body.push(`<g id="score-geometry" data-kind="score" data-source-id="${escapeXml(geometry.kind)}">`);
  for (const [staffIndex, staff] of geometry.staves.entries()) {
    const semanticStaff = findStaff(options.document, staff.staffId);
    body.push(renderStaff(staff, semanticStaff, diagnostics, staffIndex + 1));
  }
  body.push("</g>");
  const attributes = [
    `xmlns="http://www.w3.org/2000/svg"`,
    `version="1.1"`,
    `width="${formatNumber(width)}"`,
    `height="${formatNumber(height)}"`,
    `viewBox="${formatNumber(viewBox.x)} ${formatNumber(viewBox.y)} ${formatNumber(viewBox.width)} ${formatNumber(viewBox.height)}"`,
    `preserveAspectRatio="xMidYMid meet"`,
    `role="img"`,
    `aria-labelledby="score-title${options.description === undefined ? "" : " score-description"}"`,
    `data-renderer="m-sharing-notation-svg"`,
    `data-glyph-catalog="${GLYPH_CATALOG_VERSION}"`,
  ];
  return { svg: `<svg ${attributes.join(" ")}>${body.join("")}</svg>`, diagnostics };
}

function renderStaff(staff: StaffLayoutGeometry, semanticStaff: Staff | undefined, diagnostics: Diagnostic[], readingOrder: number): string {
  const children = staff.measures.map((measure, index) => renderMeasure(measure, semanticStaff?.measures.find((candidate) => candidate.id === measure.sourceId), diagnostics, `${readingOrder}.${index + 1}`)).join("");
  return `<g id="${idFor("staff", staff.staffId)}" data-kind="staff" data-source-id="${escapeXml(staff.staffId)}" data-reading-order="${readingOrder}" aria-label="Staff ${escapeXml(staff.staffId)}">${children}</g>`;
}

function renderMeasure(measure: MeasureGeometry, semanticMeasure: Measure | undefined, diagnostics: Diagnostic[], readingOrder: string): string {
  const children: string[] = [];
  if (semanticMeasure !== undefined) children.push(renderMeasureHeader(measure, semanticMeasure, diagnostics));
  children.push(`<g id="${idFor("staff-geometry", measure.staff.sourceId)}" data-kind="staff-lines" data-source-id="${escapeXml(measure.staff.sourceId)}">`);
  for (const [index, y] of measure.staff.lineY.entries()) {
    const glyph = glyphDefinition("staff-line");
    children.push(`<line id="${idFor("staff-line", `${measure.staff.sourceId}-${index + 1}`)}" data-glyph-id="${glyph.id}" x1="${formatNumber(measure.staff.bounds.x)}" y1="${formatNumber(y)}" x2="${formatNumber(measure.staff.bounds.x + measure.staff.bounds.width)}" y2="${formatNumber(y)}" stroke="currentColor" stroke-width="${formatNumber(glyph.metrics.height)}" vector-effect="non-scaling-stroke"/>`);
  }
  children.push("</g>");
  for (const [voiceIndex, voice] of measure.voices.entries()) children.push(renderVoice(voice, diagnostics, `${readingOrder}.${voiceIndex + 1}`));
  for (const tie of measure.ties) children.push(renderTie(tie));
  for (const slur of measure.slurs) children.push(renderSlur(slur));
  for (const mark of measure.marks) children.push(renderMark(mark));
  return `<g id="${idFor("measure", measure.sourceId)}" data-kind="measure" data-source-id="${escapeXml(measure.sourceId)}" data-reading-order="${readingOrder}" aria-label="Measure ${escapeXml(measure.sourceId)}">${children.join("")}</g>`;
}

function renderMeasureHeader(measure: MeasureGeometry, semanticMeasure: Measure, diagnostics: Diagnostic[]): string {
  const firstLine = measure.staff.lineY[0];
  const secondLine = measure.staff.lineY[1];
  const staffSpace = firstLine !== undefined && secondLine !== undefined ? Math.abs(secondLine - firstLine) : 10;
  const centerY = (measure.staff.top + measure.staff.bottom) / 2;
  const startX = measure.staff.bounds.x + staffSpace * 1.5;
  const clefId = semanticMeasure.clef.sign === "G" ? "clef-g" : semanticMeasure.clef.sign === "F" ? "clef-f" : semanticMeasure.clef.sign === "C" ? "clef-c" : semanticMeasure.clef.sign === "percussion" ? "clef-percussion" : undefined;
  const clefLine = semanticMeasure.clef.line ?? 2;
  const clefReferenceY = measure.staff.lineY[clefLine - 1] ?? centerY;
  const children: string[] = [];
  let nextX = startX;
  if (clefId === undefined) {
    diagnostics.push({ severity: "warning", code: "SVG_MISSING_GLYPH", message: `No owned clef glyph for ${semanticMeasure.clef.sign} in ${semanticMeasure.id}` });
    children.push(textGlyph(`${semanticMeasure.id}-clef`, "?", "text-fallback", nextX, centerY, staffSpace * 2, `clef ${semanticMeasure.clef.sign}`));
    nextX += staffSpace * 1.2;
  } else {
    children.push(clefGlyph(`${semanticMeasure.id}-clef`, clefId, nextX, centerY, staffSpace, semanticMeasure.clef.octaveChange, clefReferenceY, clefLine));
    nextX += staffSpace * 2.4;
  }

  const fifths = semanticMeasure.keySignature.fifths;
  if (Math.abs(fifths) > 7) {
    diagnostics.push({ severity: "warning", code: "SVG_KEY_SIGNATURE_LIMIT", message: `Key signature ${fifths} exceeds the supported seven-accidental glyph range` });
  }
  const keyGlyph: GlyphId = fifths < 0 ? "key-signature-flat" : "key-signature-sharp";
  const keyCount = Math.min(7, Math.abs(fifths));
  for (let index = 0; index < keyCount; index += 1) {
    const y = centerY + ((index % 4) - 1.5) * staffSpace;
    children.push(accidentalGlyph(`${semanticMeasure.id}-key-${index + 1}`, keyGlyph, nextX + index * staffSpace * 0.7, y, staffSpace));
  }
  nextX += keyCount * staffSpace * 0.7 + (keyCount > 0 ? staffSpace * 0.4 : 0);
  children.push(timeGlyph(`${semanticMeasure.id}-time`, semanticMeasure.meter.beats, semanticMeasure.meter.beatUnit, nextX, centerY, staffSpace));
  return `<g id="${idFor("measure-header", semanticMeasure.id)}" data-kind="measure-header" data-source-id="${escapeXml(semanticMeasure.id)}" aria-label="Clef, key signature, and time signature">${children.join("")}</g>`;
}

function clefGlyph(sourceId: string, glyph: Extract<GlyphId, "clef-g" | "clef-f" | "clef-c" | "clef-percussion">, x: number, centerY: number, staffSpace: number, octaveChange?: number, referenceY = centerY, clefLine = 2): string {
  const width = staffSpace * glyphDefinition(glyph).metrics.width;
  const height = staffSpace * glyphDefinition(glyph).metrics.height;
  const y = glyph === "clef-g" ? referenceY - staffSpace * 4.4 : centerY - height / 2;
  const bounds = { x, y, width, height };
  const path = glyph === "clef-g"
    ? trebleClefPath(x, referenceY, width, staffSpace)
    : glyph === "clef-f"
      ? `M ${formatNumber(x)} ${formatNumber(centerY - staffSpace * 0.35)} q ${formatNumber(width * 0.6)} ${formatNumber(-staffSpace * 0.45)} ${formatNumber(width)} 0 M ${formatNumber(x + width * 0.3)} ${formatNumber(centerY - staffSpace * 0.05)} h ${formatNumber(width * 0.65)} M ${formatNumber(x + width * 0.3)} ${formatNumber(centerY + staffSpace * 0.25)} h ${formatNumber(width * 0.65)}`
      : glyph === "clef-c"
        ? `M ${formatNumber(x + width * 0.9)} ${formatNumber(centerY - staffSpace * 0.7)} Q ${formatNumber(x)} ${formatNumber(centerY)} ${formatNumber(x + width * 0.9)} ${formatNumber(centerY + staffSpace * 0.7)} M ${formatNumber(x + width * 0.1)} ${formatNumber(centerY - staffSpace * 0.7)} v ${formatNumber(staffSpace * 1.4)} M ${formatNumber(x + width * 0.7)} ${formatNumber(centerY - staffSpace * 0.7)} v ${formatNumber(staffSpace * 1.4)}`
        : `M ${formatNumber(x + width * 0.35)} ${formatNumber(bounds.y)} V ${formatNumber(bounds.y + height)} M ${formatNumber(x + width * 0.65)} ${formatNumber(bounds.y)} V ${formatNumber(bounds.y + height)}`;
  const octave = octaveChange === undefined ? "" : ` data-octave-change="${octaveChange}"`;
  const label = octaveChange === undefined ? `clef ${glyph}` : `clef ${glyph} octave ${octaveChange}`;
  const reference = glyph === "clef-g" ? ` data-clef-line="${clefLine}" data-reference-y="${formatNumber(referenceY)}"` : "";
  const strokeWidth = Math.max(0.8, staffSpace * (glyph === "clef-g" ? 0.14 : 0.12));
  return `<g id="${idFor(glyph, sourceId)}" data-kind="${escapeXml(label)}" data-source-id="${escapeXml(sourceId)}" data-glyph-id="${glyph}"${octave}${reference} aria-label="${escapeXml(label)}" data-bounds="${rectString(bounds)}"><path d="${path}" fill="none" stroke="currentColor" stroke-width="${formatNumber(strokeWidth)}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}

function trebleClefPath(x: number, referenceY: number, width: number, staffSpace: number): string {
  const point = (xRatio: number, yInStaffSpaces: number): string => `${formatNumber(x + width * xRatio)} ${formatNumber(referenceY + staffSpace * yInStaffSpaces)}`;
  return [
    `M ${point(0.54, -4.4)}`,
    `C ${point(0.29, -4.05)} ${point(0.2, -3.52)} ${point(0.43, -3.05)}`,
    `C ${point(0.73, -2.45)} ${point(1, -2.48)} ${point(1.05, -3.04)}`,
    `C ${point(1.1, -3.59)} ${point(0.7, -4.08)} ${point(0.54, -4.4)}`,
    `C ${point(0.41, -3.48)} ${point(0.5, -2.48)} ${point(0.88, -1.87)}`,
    `C ${point(1.35, -1.15)} ${point(1.28, -0.55)} ${point(0.86, -0.12)}`,
    `C ${point(0.18, -0.3)} ${point(0.18, 0.53)} ${point(0.78, 0.8)}`,
    `C ${point(1.4, 1.1)} ${point(1.95, 0.5)} ${point(1.78, -0.13)}`,
    `C ${point(1.63, -0.73)} ${point(0.9, -1.11)} ${point(0.45, -0.68)}`,
    `C ${point(0.02, -0.27)} ${point(0.31, 0.51)} ${point(0.92, 0.55)}`,
    `C ${point(1.35, 0.58)} ${point(1.52, 0.2)} ${point(1.27, -0.07)}`,
    `C ${point(0.95, 0.15)} ${point(1.3, 0.78)} ${point(1.73, 1.1)}`,
    `C ${point(2.05, 1.45)} ${point(2.05, 2.16)} ${point(1.52, 2.12)}`,
    `C ${point(1.08, 2.1)} ${point(0.86, 1.72)} ${point(1.12, 1.49)}`,
    `C ${point(1.31, 1.33)} ${point(1.61, 1.53)} ${point(1.56, 1.75)}`,
  ].join(" ");
}

function accidentalGlyph(sourceId: string, glyph: Extract<GlyphId, "key-signature-sharp" | "key-signature-flat" | "key-signature-natural">, x: number, centerY: number, staffSpace: number): string {
  const mapped: GlyphId = glyph === "key-signature-sharp" ? "accidental-sharp" : glyph === "key-signature-flat" ? "accidental-flat" : "accidental-natural";
  const bounds = { x, y: centerY - staffSpace * 0.55, width: staffSpace * 0.65, height: staffSpace * 1.1 };
  return glyphGroup(sourceId, glyph, bounds, `<path d="${accidentalPath(mapped, bounds.x, bounds.y, bounds.width, bounds.height)}" fill="currentColor"/>`, `key signature ${glyph}`);
}

function timeGlyph(sourceId: string, beats: number, beatUnit: number, x: number, centerY: number, staffSpace: number): string {
  const glyph = glyphDefinition("time-signature");
  const bounds = { x, y: centerY - staffSpace, width: staffSpace * glyph.metrics.width, height: staffSpace * 2 };
  return `<g id="${idFor("time-signature", sourceId)}" data-kind="time-signature" data-source-id="${escapeXml(sourceId)}" data-glyph-id="time-signature" aria-label="Time signature ${beats}/${beatUnit}" data-bounds="${rectString(bounds)}"><text x="${formatNumber(x + bounds.width / 2)}" y="${formatNumber(centerY - staffSpace * 0.25)}" text-anchor="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber(staffSpace)}" fill="currentColor">${beats}</text><text x="${formatNumber(x + bounds.width / 2)}" y="${formatNumber(centerY + staffSpace * 0.75)}" text-anchor="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber(staffSpace)}" fill="currentColor">${beatUnit}</text></g>`;
}

function glyphGroup(sourceId: string, glyph: GlyphId, bounds: Rect, body: string, label: string): string {
  return `<g id="${idFor(glyph, sourceId)}" data-kind="${escapeXml(label)}" data-source-id="${escapeXml(sourceId)}" data-glyph-id="${glyph}" aria-label="${escapeXml(label)}" data-bounds="${rectString(bounds)}">${body}</g>`;
}

function textGlyph(sourceId: string, value: string, glyph: GlyphId, x: number, centerY: number, height: number, label: string): string {
  const bounds = { x, y: centerY - height / 2, width: height, height };
  return `<text id="${idFor(glyph, sourceId)}" data-kind="${escapeXml(label)}" data-source-id="${escapeXml(sourceId)}" data-glyph-id="${glyph}" x="${formatNumber(x + bounds.width / 2)}" y="${formatNumber(centerY)}" text-anchor="middle" dominant-baseline="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber(height)}" fill="currentColor" aria-label="${escapeXml(label)}">${escapeXml(value)}</text>`;
}

function findStaff(document: ScoreDocument | undefined, staffId: string): Staff | undefined {
  return document?.parts.flatMap((part) => part.staves).find((staff) => staff.id === staffId);
}

function boundsIncludingTrebleClefs(geometry: ScoreGeometry, document: ScoreDocument | undefined): Rect {
  let top = geometry.bounds.y;
  let bottom = geometry.bounds.y + geometry.bounds.height;
  for (const staffLayout of geometry.staves) {
    const semanticStaff = findStaff(document, staffLayout.staffId);
    if (semanticStaff === undefined) continue;
    for (const measure of staffLayout.measures) {
      const semanticMeasure = semanticStaff.measures.find((candidate) => candidate.id === measure.sourceId);
      if (semanticMeasure?.clef.sign !== "G") continue;
      const firstLine = measure.staff.lineY[0];
      const secondLine = measure.staff.lineY[1];
      const staffSpace = firstLine !== undefined && secondLine !== undefined ? Math.abs(secondLine - firstLine) : 10;
      const line = semanticMeasure.clef.line ?? 2;
      const referenceY = measure.staff.lineY[line - 1] ?? (measure.staff.top + measure.staff.bottom) / 2;
      const clefTop = referenceY - staffSpace * 4.4;
      const clefBottom = clefTop + staffSpace * glyphDefinition("clef-g").metrics.height;
      const halfStroke = Math.max(0.8, staffSpace * 0.14) / 2;
      top = Math.min(top, clefTop - halfStroke);
      bottom = Math.max(bottom, clefBottom + halfStroke);
    }
  }
  return { ...geometry.bounds, y: top, height: bottom - top };
}

function renderVoice(voice: VoiceGeometry, diagnostics: Diagnostic[], readingOrder: string): string {
  const children: string[] = [];
  for (const notehead of voice.noteheads) children.push(renderNotehead(notehead));
  for (const stem of voice.stems) children.push(renderStem(stem));
  for (const rest of voice.rests) children.push(renderRest(rest));
  for (const accidental of voice.accidentals) children.push(renderAccidental(accidental, diagnostics));
  for (const dot of voice.dots) children.push(renderDot(dot));
  for (const flag of voice.flags) children.push(renderFlag(flag));
  for (const beam of voice.beams) children.push(renderBeam(beam));
  return `<g id="${idFor("voice", voice.voiceId)}" data-kind="voice" data-source-id="${escapeXml(voice.voiceId)}" data-reading-order="${readingOrder}" aria-label="Voice ${escapeXml(voice.voiceId)}">${children.join("")}</g>`;
}

function renderNotehead(item: NoteheadGeometry): string {
  const glyph: GlyphId = item.noteheadShape === "x" ? "notehead-x" : item.noteheadShape === "diamond" ? "notehead-diamond" : item.noteheadShape === "triangle" ? "notehead-triangle" : item.noteheadShape === "square" ? "notehead-square" : item.filled ? "notehead-filled" : item.bounds.width > item.bounds.height * 1.4 ? "notehead-whole" : "notehead-open";
  const definition = glyphDefinition(glyph);
  const staffSpace = item.bounds.height / 0.85;
  const ledgerLines = renderLedgerLines(item, staffSpace);
  const note = element(item, glyph, noteheadMarkup(item, glyph), `${item.grace ? "grace note" : item.unpitched ? "unpitched note" : "note"} ${item.pitch.step}${item.pitch.octave}`, definition.id, item.eventId, `${item.sourceId}-pitch-${item.pitchIndex}`, item.instrumentId);
  const slash = item.graceSlash ? glyphGroup(`${item.sourceId}-slash`, "grace-slash", item.bounds, `<path d="M ${formatNumber(item.bounds.x)} ${formatNumber(item.bounds.y + item.bounds.height)} L ${formatNumber(item.bounds.x + item.bounds.width)} ${formatNumber(item.bounds.y)}" stroke="currentColor" stroke-width="${formatNumber(Math.max(0.08, item.bounds.height * 0.12))}"/>`, "grace slash") : "";
  return `${ledgerLines}${note}${slash}`;
}

function noteheadMarkup(item: NoteheadGeometry, glyph: GlyphId): string {
  const { x, y, width: w, height: h } = item.bounds;
  const { x: cx, y: cy } = item.center;
  const stroke = `stroke="currentColor" stroke-width="${formatNumber(Math.max(0.08, h * 0.12))}"`;
  if (glyph === "notehead-x") return `path d="M ${formatNumber(x)} ${formatNumber(y)} L ${formatNumber(x + w)} ${formatNumber(y + h)} M ${formatNumber(x + w)} ${formatNumber(y)} L ${formatNumber(x)} ${formatNumber(y + h)}" ${stroke} fill="none"`;
  if (glyph === "notehead-diamond") return `polygon points="${formatNumber(cx)},${formatNumber(y)} ${formatNumber(x + w)},${formatNumber(cy)} ${formatNumber(cx)},${formatNumber(y + h)} ${formatNumber(x)},${formatNumber(cy)}" ${stroke} fill="${item.filled ? "currentColor" : "none"}"`;
  if (glyph === "notehead-triangle") return `polygon points="${formatNumber(cx)},${formatNumber(y)} ${formatNumber(x + w)},${formatNumber(y + h)} ${formatNumber(x)},${formatNumber(y + h)}" ${stroke} fill="${item.filled ? "currentColor" : "none"}"`;
  if (glyph === "notehead-square") return `rect x="${formatNumber(x)}" y="${formatNumber(y)}" width="${formatNumber(w)}" height="${formatNumber(h)}" ${stroke} fill="${item.filled ? "currentColor" : "none"}"`;
  return `ellipse cx="${formatNumber(cx)}" cy="${formatNumber(cy)}" rx="${formatNumber(w / 2)}" ry="${formatNumber(h / 2)}" transform="rotate(-20 ${formatNumber(cx)} ${formatNumber(cy)})" fill="${item.filled ? "currentColor" : "none"}" ${stroke}`;
}

function renderLedgerLines(item: NoteheadGeometry, staffSpace: number): string {
  const positions: number[] = [];
  if (item.staffPosition < 0) {
    for (let position = -2; position >= item.staffPosition; position -= 2) positions.push(position);
  } else if (item.staffPosition > 8) {
    for (let position = 10; position <= item.staffPosition; position += 2) positions.push(position);
  }
  return positions.map((position) => {
    const y = item.center.y + (item.staffPosition - position) * staffSpace / 2;
    const width = staffSpace * glyphDefinition("ledger-line").metrics.width;
    const bounds = { x: item.center.x - width / 2, y: y - staffSpace * 0.05, width, height: staffSpace * 0.1 };
    return glyphGroup(`${item.sourceId}-ledger-${position}`, "ledger-line", bounds, `<line x1="${formatNumber(bounds.x)}" y1="${formatNumber(y)}" x2="${formatNumber(bounds.x + bounds.width)}" y2="${formatNumber(y)}" stroke="currentColor" stroke-width="${formatNumber(bounds.height)}"/>`, `ledger line ${position}`);
  }).join("");
}

function renderStem(item: StemGeometry): string {
  const glyph = glyphDefinition("stem");
  return element(item, glyph.id, `line x1="${formatNumber(item.start.x)}" y1="${formatNumber(item.start.y)}" x2="${formatNumber(item.end.x)}" y2="${formatNumber(item.end.y)}" stroke="currentColor" stroke-width="${formatNumber(glyph.metrics.width)}"`, `stem ${item.direction}`, glyph.id, item.eventId, `${item.sourceId}-stem-${item.pitchIndex}`);
}

function renderRest(item: RestGeometry): string {
  const value = item.duration.numerator / item.duration.denominator;
  const glyph: GlyphId = value >= 1 ? "rest-whole" : value >= 0.5 ? "rest-half" : value >= 0.125 ? "rest-quarter" : "rest-short";
  const definition = glyphDefinition(glyph);
  const x = item.bounds.x;
  const y = item.bounds.y;
  const w = item.bounds.width;
  const h = item.bounds.height;
  const path = glyph === "rest-whole" ? `M ${formatNumber(x)} ${formatNumber(y)} h ${formatNumber(w)} v ${formatNumber(h / 2)} h ${formatNumber(-w)} z` : glyph === "rest-half" ? `M ${formatNumber(x)} ${formatNumber(y + h / 2)} h ${formatNumber(w)} v ${formatNumber(h / 2)} h ${formatNumber(-w)} z` : `M ${formatNumber(x + w * 0.45)} ${formatNumber(y)} l ${formatNumber(w * 0.25)} ${formatNumber(h * 0.28)} l ${formatNumber(-w * 0.25)} ${formatNumber(h * 0.28)} l ${formatNumber(w * 0.25)} ${formatNumber(h * 0.28)} l ${formatNumber(-w * 0.35)} ${formatNumber(h * 0.19)} h ${formatNumber(w * 0.2)} v ${formatNumber(-h * 0.9)} z`;
  return element(item, glyph, `path d="${path}" fill="currentColor"`, "rest", definition.id, item.eventId);
}

function renderAccidental(item: AccidentalGeometry, diagnostics: Diagnostic[]): string {
  const glyph = glyphIdForAccidental(item.alter);
  if (glyph === undefined) {
    diagnostics.push({ severity: "warning", code: "SVG_MISSING_GLYPH", message: `No owned accidental glyph for alter ${item.alter} on ${item.eventId}` });
    return textElement(item, "?", "text-fallback", `accidental alter ${item.alter}`);
  }
  const x = item.bounds.x;
  const y = item.bounds.y;
  const w = item.bounds.width;
  const h = item.bounds.height;
  const path = accidentalPath(glyph, x, y, w, h);
  return element(item, glyph, `path d="${path}" fill="currentColor"`, `accidental ${item.alter}`, glyph, item.eventId, `${item.sourceId}-accidental-${item.pitchIndex}`);
}

function renderDot(item: DotGeometry): string {
  return element(item, "dot", `circle cx="${formatNumber(item.center.x)}" cy="${formatNumber(item.center.y)}" r="${formatNumber(item.bounds.width / 2)}" fill="currentColor"`, "augmentation dot", "dot", item.eventId);
}

function renderFlag(item: FlagGeometry): string {
  const x = item.bounds.x;
  const y = item.bounds.y;
  const w = item.bounds.width;
  const h = item.bounds.height;
  const step = h / item.count;
  const paths = Array.from({ length: item.count }, (_, index) => {
    const offset = index * step;
    return `M ${formatNumber(x)} ${formatNumber(y + offset)} q ${formatNumber(w * 0.75)} ${formatNumber(step * 0.15)} ${formatNumber(w)} ${formatNumber(step * 0.48)} q ${formatNumber(-w * 0.45)} ${formatNumber(-step * 0.2)} ${formatNumber(-w)} ${formatNumber(-step * 0.1)}`;
  }).join(" ");
  return element(item, "flag", `path d="${paths}" fill="none" stroke="currentColor" stroke-width="${formatNumber(Math.max(0.1, w * 0.16))}"`, `${item.count}-flag ${item.direction}`, "flag", item.eventId);
}

function renderBeam(item: BeamGeometry): string {
  return element(item, "beam", `polygon points="${item.polygon.map(pointString).join(" ")}" fill="currentColor"`, `beam ${item.direction}`, "beam");
}

function renderTie(item: TieGeometry): string {
  const midX = (item.start.x + item.end.x) / 2;
  const lift = Math.max(0.4, item.bounds.height * 1.8);
  const path = `M ${pointString(item.start)} C ${formatNumber(midX)} ${formatNumber(item.start.y + lift)} ${formatNumber(midX)} ${formatNumber(item.end.y + lift)} ${pointString(item.end)}`;
  return element(item, "tie", `path d="${path}" fill="none" stroke="currentColor" stroke-width="0.8"`, `tie ${item.fromEventId} to ${item.toEventId}`, "tie", `${item.fromEventId} ${item.toEventId}`);
}

function renderSlur(item: SlurGeometry): string {
  const path = `M ${pointString(item.start)} Q ${pointString(item.control)} ${pointString(item.end)}`;
  return element(item, "slur", `path d="${path}" fill="none" stroke="currentColor" stroke-width="0.8"`, `slur ${item.fromEventId} to ${item.toEventId}`, "slur", `${item.fromEventId} ${item.toEventId}`);
}

function renderMark(item: MarkGeometry): string {
  const event = item.eventId === undefined ? "" : ` data-event-id="${escapeXml(item.eventId)}"`;
  const verse = item.verse === undefined ? "" : ` data-verse="${escapeXml(item.verse)}"`;
  const placement = item.placement === undefined ? "" : ` data-placement="${item.placement}"`;
  if (item.kind === "direction" && (item.value === "segno" || item.value === "coda")) return navigationGlyph(item, item.value, event);
  if (item.kind === "hairpin") return renderHairpin(item, placement);
  if (item.kind === "technique" && item.value === "snap-pizzicato") return renderSnapPizzicato(item, event, placement);
  if (item.kind === "technique" && item.value === "open-string") return renderOpenString(item, event, placement);
  if (item.kind === "articulation") {
    const glyph = articulationGlyphId(item.value);
    if (glyph !== undefined) return renderArticulation(item, glyph, placement);
  }
  const ariaLabel = item.kind === "lyric-hyphen" ? "lyric syllable separator" : item.value;
  return `<text id="${idFor(item.kind, item.sourceId)}" data-kind="${item.kind}" data-source-id="${escapeXml(item.sourceId)}"${event}${verse}${placement} data-glyph-id="text-fallback" x="${formatNumber(item.anchor.x)}" y="${formatNumber(item.anchor.y)}" text-anchor="middle" dominant-baseline="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber(Math.max(6, item.bounds.height * 0.9))}" fill="currentColor" aria-label="${escapeXml(ariaLabel)}">${escapeXml(item.value)}</text>`;
}

function renderSnapPizzicato(item: MarkGeometry, event: string, placement: string): string {
  const definition = glyphDefinition("snap-pizzicato");
  const radius = Math.min(item.bounds.width, item.bounds.height) * 0.32;
  const strokeWidth = Math.max(0.8, radius * 0.28);
  const { x, y } = item.anchor;
  const circle = `<circle cx="${formatNumber(x)}" cy="${formatNumber(y)}" r="${formatNumber(radius)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(strokeWidth)}"/>`;
  const line = `<path d="M ${formatNumber(x)} ${formatNumber(y - radius)} V ${formatNumber(y + radius * 0.3)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(strokeWidth)}" stroke-linecap="round"/>`;
  return `<g id="${idFor("technique", item.sourceId)}" data-kind="technique" data-source-id="${escapeXml(item.sourceId)}"${event}${placement} data-glyph-id="${definition.id}" aria-label="snap-pizzicato" data-bounds="${rectString(item.bounds)}">${circle}${line}</g>`;
}

function renderOpenString(item: MarkGeometry, event: string, placement: string): string {
  const definition = glyphDefinition("open-string");
  const radius = Math.min(item.bounds.width, item.bounds.height) * 0.32;
  const strokeWidth = Math.max(0.8, radius * 0.28);
  const circle = `<circle cx="${formatNumber(item.anchor.x)}" cy="${formatNumber(item.anchor.y)}" r="${formatNumber(radius)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(strokeWidth)}"/>`;
  return `<g id="${idFor("technique", item.sourceId)}" data-kind="technique" data-source-id="${escapeXml(item.sourceId)}"${event}${placement} data-glyph-id="${definition.id}" aria-label="open-string" data-bounds="${rectString(item.bounds)}">${circle}</g>`;
}

function renderHairpin(item: MarkGeometry, placement: string): string {
  const { x, width, height } = item.bounds;
  const centerY = item.anchor.y;
  const halfGap = height * 0.38;
  const startClosed = item.value === "crescendo";
  const upperStart = startClosed ? centerY : centerY - halfGap;
  const lowerStart = startClosed ? centerY : centerY + halfGap;
  const upperEnd = startClosed ? centerY - halfGap : centerY;
  const lowerEnd = startClosed ? centerY + halfGap : centerY;
  const strokeWidth = Math.max(0.7, height * 0.09);
  const body = `path d="M ${formatNumber(x)} ${formatNumber(upperStart)} L ${formatNumber(x + width)} ${formatNumber(upperEnd)} M ${formatNumber(x)} ${formatNumber(lowerStart)} L ${formatNumber(x + width)} ${formatNumber(lowerEnd)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(strokeWidth)}" stroke-linecap="round"`;
  return `<g id="${idFor("hairpin", item.sourceId)}" data-kind="hairpin" data-source-id="${escapeXml(item.sourceId)}"${placement} data-type="${escapeXml(item.value)}" aria-label="${escapeXml(item.value)} hairpin" data-bounds="${rectString(item.bounds)}">${shapeMarkup(body)}</g>`;
}

function renderArticulation(item: MarkGeometry, glyph: GlyphId, placement: string): string {
  const { x, y, width, height } = item.bounds;
  const centerX = item.anchor.x;
  const centerY = item.anchor.y;
  const strokeWidth = Math.max(0.8, height * 0.14);
  let body: string;
  if (glyph === "articulation-staccato") {
    body = `circle cx="${formatNumber(centerX)}" cy="${formatNumber(centerY)}" r="${formatNumber(Math.min(width, height) * 0.17)}" fill="currentColor"`;
  } else if (glyph === "articulation-staccatissimo") {
    body = `path d="M ${formatNumber(centerX - width * 0.24)} ${formatNumber(centerY - height * 0.15)} L ${formatNumber(centerX + width * 0.24)} ${formatNumber(centerY - height * 0.15)} L ${formatNumber(centerX)} ${formatNumber(centerY + height * 0.28)} Z" fill="currentColor"`;
  } else if (glyph === "articulation-accent") {
    body = `path d="M ${formatNumber(x + width * 0.18)} ${formatNumber(y + height * 0.18)} L ${formatNumber(x + width * 0.82)} ${formatNumber(centerY)} L ${formatNumber(x + width * 0.18)} ${formatNumber(y + height * 0.82)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(strokeWidth)}" stroke-linecap="round" stroke-linejoin="round"`;
  } else if (glyph === "articulation-marcato") {
    body = `path d="M ${formatNumber(x + width * 0.18)} ${formatNumber(y + height * 0.78)} L ${formatNumber(centerX)} ${formatNumber(y + height * 0.18)} L ${formatNumber(x + width * 0.82)} ${formatNumber(y + height * 0.78)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(strokeWidth)}" stroke-linecap="round" stroke-linejoin="round"`;
  } else {
    body = `path d="M ${formatNumber(x + width * 0.16)} ${formatNumber(centerY)} H ${formatNumber(x + width * 0.84)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(strokeWidth)}" stroke-linecap="round"`;
  }
  return `<g id="${idFor(glyph, item.sourceId)}" data-kind="articulation" data-source-id="${escapeXml(item.sourceId)}"${item.eventId === undefined ? "" : ` data-event-id="${escapeXml(item.eventId)}"`}${placement} data-glyph-id="${glyph}" aria-label="${escapeXml(item.value)}" data-bounds="${rectString(item.bounds)}">${shapeMarkup(body)}</g>`;
}

function navigationGlyph(item: MarkGeometry, glyph: "segno" | "coda", event: string): string {
  const definition = glyphDefinition(glyph);
  const width = item.bounds.width;
  const height = item.bounds.height;
  const x = item.anchor.x - width / 2;
  const y = item.anchor.y - height / 2;
  const body = glyph === "segno"
    ? `<path d="M ${formatNumber(x + width * 0.72)} ${formatNumber(y)} C ${formatNumber(x + width * 0.15)} ${formatNumber(y + height * 0.12)} ${formatNumber(x + width * 0.85)} ${formatNumber(y + height * 0.42)} ${formatNumber(x + width * 0.28)} ${formatNumber(y + height * 0.58)} C ${formatNumber(x - width * 0.12)} ${formatNumber(y + height * 0.82)} ${formatNumber(x + width * 0.7)} ${formatNumber(y + height * 0.9)} ${formatNumber(x + width * 0.42)} ${formatNumber(y + height)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(Math.max(0.8, height * 0.11))}"/><path d="M ${formatNumber(x + width * 0.18)} ${formatNumber(y + height * 0.05)} L ${formatNumber(x + width * 0.82)} ${formatNumber(y + height * 0.95)} M ${formatNumber(x + width * 0.82)} ${formatNumber(y + height * 0.05)} L ${formatNumber(x + width * 0.18)} ${formatNumber(y + height * 0.95)}" stroke="currentColor" stroke-width="${formatNumber(Math.max(0.7, height * 0.09))}"/>`
    : `<circle cx="${formatNumber(x + width * 0.5)}" cy="${formatNumber(y + height * 0.5)}" r="${formatNumber(Math.min(width, height) * 0.34)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(Math.max(0.8, height * 0.1))}"/><path d="M ${formatNumber(x + width * 0.5)} ${formatNumber(y)} V ${formatNumber(y + height)} M ${formatNumber(x)} ${formatNumber(y + height * 0.5)} H ${formatNumber(x + width)}" stroke="currentColor" stroke-width="${formatNumber(Math.max(0.7, height * 0.09))}"/>`;
  return `<g id="${idFor(glyph, item.sourceId)}" data-kind="navigation" data-source-id="${escapeXml(item.sourceId)}"${event} data-glyph-id="${definition.id}" aria-label="${glyph}" data-bounds="${rectString(item.bounds)}">${body}</g>`;
}

function element(item: { readonly sourceId: string; readonly bounds: Rect }, glyph: GlyphId, body: string, label: string, catalogGlyph: GlyphId = glyph, eventId?: string, identity = item.sourceId, instrumentId?: string): string {
  const event = eventId === undefined ? "" : ` data-event-id="${escapeXml(eventId)}"`;
  const instrument = instrumentId === undefined ? "" : ` data-instrument-id="${escapeXml(instrumentId)}"`;
  return `<g id="${idFor(glyph, identity)}" data-kind="${escapeXml(label)}" data-source-id="${escapeXml(item.sourceId)}"${event}${instrument} data-glyph-id="${catalogGlyph}" aria-label="${escapeXml(label)}" data-bounds="${rectString(item.bounds)}">${shapeMarkup(body)}</g>`;
}

function textElement(item: { readonly sourceId: string; readonly bounds: Rect }, value: string, glyph: GlyphId, label: string): string {
  return `<text id="${idFor(glyph, item.sourceId)}" data-kind="${escapeXml(label)}" data-source-id="${escapeXml(item.sourceId)}" data-glyph-id="text-fallback" x="${formatNumber(item.bounds.x + item.bounds.width / 2)}" y="${formatNumber(item.bounds.y + item.bounds.height / 2)}" text-anchor="middle" dominant-baseline="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber(Math.max(6, item.bounds.height))}" fill="currentColor" aria-label="${escapeXml(label)}">${escapeXml(value)}</text>`;
}

function shapeMarkup(attributes: string): string {
  const space = attributes.indexOf(" ");
  const tag = space === -1 ? attributes : attributes.slice(0, space);
  const rest = space === -1 ? "" : attributes.slice(space + 1);
  return `<${tag}${rest.length === 0 ? "" : ` ${rest}`}/>`;
}

function accidentalPath(glyph: GlyphId, x: number, y: number, width: number, height: number): string {
  const mid = y + height / 2;
  if (glyph === "accidental-sharp") return `M ${formatNumber(x + width * 0.35)} ${formatNumber(y)} v ${formatNumber(height)} M ${formatNumber(x + width * 0.78)} ${formatNumber(y)} v ${formatNumber(height)} M ${formatNumber(x)} ${formatNumber(mid - height * 0.12)} h ${formatNumber(width)} M ${formatNumber(x)} ${formatNumber(mid + height * 0.2)} h ${formatNumber(width)}`;
  if (glyph === "accidental-flat") return `M ${formatNumber(x + width * 0.25)} ${formatNumber(y)} v ${formatNumber(height)} q ${formatNumber(width * 0.8)} ${formatNumber(-height * 0.05)} 0 ${formatNumber(-height * 0.28)} q ${formatNumber(-width * 0.5)} ${formatNumber(-height * 0.12)} 0 ${formatNumber(-height * 0.22)}`;
  if (glyph === "accidental-natural") return `M ${formatNumber(x + width * 0.35)} ${formatNumber(y)} v ${formatNumber(height)} M ${formatNumber(x + width * 0.8)} ${formatNumber(y + height * 0.2)} v ${formatNumber(height * 0.8)} M ${formatNumber(x + width * 0.35)} ${formatNumber(y + height * 0.48)} l ${formatNumber(width * 0.45)} ${formatNumber(-height * 0.18)} M ${formatNumber(x + width * 0.35)} ${formatNumber(y + height * 0.72)} l ${formatNumber(width * 0.45)} ${formatNumber(-height * 0.18)}`;
  if (glyph === "accidental-double-sharp") return `M ${formatNumber(x)} ${formatNumber(y + height * 0.15)} l ${formatNumber(width)} ${formatNumber(height * 0.7)} M ${formatNumber(width + x)} ${formatNumber(y + height * 0.15)} l ${formatNumber(-width)} ${formatNumber(height * 0.7)} M ${formatNumber(x + width * 0.5)} ${formatNumber(y)} v ${formatNumber(height)}`;
  return `M ${formatNumber(x + width * 0.1)} ${formatNumber(y + height * 0.25)} q ${formatNumber(width * 0.8)} ${formatNumber(-height * 0.3)} ${formatNumber(width * 0.8)} ${formatNumber(height * 0.18)} q 0 ${formatNumber(height * 0.3)} ${formatNumber(-width * 0.8)} ${formatNumber(height * 0.14)} M ${formatNumber(x + width * 0.1)} ${formatNumber(y + height * 0.55)} q ${formatNumber(width * 0.8)} ${formatNumber(-height * 0.3)} ${formatNumber(width * 0.8)} ${formatNumber(height * 0.18)} q 0 ${formatNumber(height * 0.3)} ${formatNumber(-width * 0.8)} ${formatNumber(height * 0.14)}`;
}

function paddedBounds(bounds: Rect, padding: number): Rect {
  return { x: bounds.x - padding, y: bounds.y - padding, width: Math.max(1, bounds.width + padding * 2), height: Math.max(1, bounds.height + padding * 2) };
}

function idFor(kind: string, sourceId: string): string {
  return `msharing-${kind}-${sourceId.replace(/[^A-Za-z0-9_.:-]+/g, "-")}`;
}

function pointString(point: Point): string {
  return `${formatNumber(point.x)},${formatNumber(point.y)}`;
}

function rectString(rect: Rect): string {
  return `${formatNumber(rect.x)},${formatNumber(rect.y)},${formatNumber(rect.width)},${formatNumber(rect.height)}`;
}

function formatNumber(value: number): string {
  return Number(value.toFixed(6)).toString();
}

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

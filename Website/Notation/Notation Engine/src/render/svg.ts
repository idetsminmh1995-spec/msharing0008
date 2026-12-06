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
import {
  BRAVURA_VERSION,
  SMUFL_ENGRAVING_DEFAULTS,
  SMUFL_FONT_NAME,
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
  noteheadGlyphName,
  placeSmuflGlyph,
  placeSmuflGlyphAtOrigin,
  restGlyphName,
  timeSignatureDigitGlyphName,
  type NoteheadShapeName,
} from "../glyphs/smufl.js";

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

// SMuFL engravingDefaults, in staff spaces.
const STAFF_LINE_THICKNESS = SMUFL_ENGRAVING_DEFAULTS.staffLineThickness;
const STEM_THICKNESS = SMUFL_ENGRAVING_DEFAULTS.stemThickness;

export function renderScoreSvg(geometry: ScoreGeometry, options: SvgRenderOptions = {}): SvgRenderResult {
  const resolved = { ...DEFAULT_OPTIONS, ...options };
  const diagnostics: Diagnostic[] = [];
  const viewBox = paddedBounds(boundsIncludingClefs(geometry, options.document), resolved.padding);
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
    `data-glyph-font="${SMUFL_FONT_NAME}"`,
    `data-glyph-font-version="${BRAVURA_VERSION}"`,
  ];
  return { svg: `<svg ${attributes.join(" ")}>${body.join("")}</svg>`, diagnostics };
}

function renderStaff(staff: StaffLayoutGeometry, semanticStaff: Staff | undefined, diagnostics: Diagnostic[], readingOrder: number): string {
  const stringCount = semanticStaff?.tuning?.length;
  const children = staff.measures.map((measure, index) => renderMeasure(measure, semanticStaff?.measures.find((candidate) => candidate.id === measure.sourceId), diagnostics, `${readingOrder}.${index + 1}`, stringCount)).join("");
  return `<g id="${idFor("staff", staff.staffId)}" data-kind="staff" data-source-id="${escapeXml(staff.staffId)}" data-reading-order="${readingOrder}" aria-label="Staff ${escapeXml(staff.staffId)}">${children}</g>`;
}

function renderMeasure(measure: MeasureGeometry, semanticMeasure: Measure | undefined, diagnostics: Diagnostic[], readingOrder: string, stringCount?: number): string {
  const children: string[] = [];
  if (semanticMeasure !== undefined) children.push(renderMeasureHeader(measure, semanticMeasure, diagnostics, stringCount));
  children.push(`<g id="${idFor("staff-geometry", measure.staff.sourceId)}" data-kind="staff-lines" data-source-id="${escapeXml(measure.staff.sourceId)}">`);
  for (const [index, y] of measure.staff.lineY.entries()) {
    children.push(`<line id="${idFor("staff-line", `${measure.staff.sourceId}-${index + 1}`)}" data-primitive="staff-line" x1="${formatNumber(measure.staff.bounds.x)}" y1="${formatNumber(y)}" x2="${formatNumber(measure.staff.bounds.x + measure.staff.bounds.width)}" y2="${formatNumber(y)}" stroke="currentColor" stroke-width="${formatNumber(STAFF_LINE_THICKNESS)}" vector-effect="non-scaling-stroke"/>`);
  }
  children.push("</g>");
  const firstLine = measure.staff.lineY[0];
  const secondLine = measure.staff.lineY[1];
  const staffSpace = firstLine !== undefined && secondLine !== undefined ? Math.abs(secondLine - firstLine) : 10;
  const centerY = (measure.staff.top + measure.staff.bottom) / 2;
  const leftX = measure.staff.bounds.x;
  const rightX = measure.staff.bounds.x + measure.staff.bounds.width;
  const leftRepeat = semanticMeasure?.barlines?.find((barline) => barline.location === "left" && barline.repeat !== undefined);
  const rightRepeat = semanticMeasure?.barlines?.find((barline) => barline.location === "right" && barline.repeat !== undefined);
  if (leftRepeat !== undefined) children.push(renderRepeatBarline(`${measure.sourceId}-repeat-left`, leftX, "forward", measure.staff.top, measure.staff.bottom, centerY, staffSpace));
  if (rightRepeat !== undefined) children.push(renderRepeatBarline(`${measure.sourceId}-repeat-right`, rightX, "backward", measure.staff.top, measure.staff.bottom, centerY, staffSpace));
  else children.push(`<line id="${idFor("barline", measure.sourceId)}" data-kind="barline" data-source-id="${escapeXml(measure.sourceId)}" data-primitive="barline" x1="${formatNumber(rightX)}" y1="${formatNumber(measure.staff.top)}" x2="${formatNumber(rightX)}" y2="${formatNumber(measure.staff.bottom)}" stroke="currentColor" stroke-width="${formatNumber(STAFF_LINE_THICKNESS)}" vector-effect="non-scaling-stroke"/>`);
  for (const [voiceIndex, voice] of measure.voices.entries()) children.push(renderVoice(voice, diagnostics, `${readingOrder}.${voiceIndex + 1}`));
  for (const tie of measure.ties) children.push(renderTie(tie));
  for (const slur of measure.slurs) children.push(renderSlur(slur));
  for (const mark of measure.marks) children.push(renderMark(mark));
  return `<g id="${idFor("measure", measure.sourceId)}" data-kind="measure" data-source-id="${escapeXml(measure.sourceId)}" data-reading-order="${readingOrder}" aria-label="Measure ${escapeXml(measure.sourceId)}">${children.join("")}</g>`;
}

function renderRepeatBarline(sourceId: string, x: number, direction: "forward" | "backward", top: number, bottom: number, centerY: number, staffSpace: number): string {
  const thickX = direction === "forward" ? x + staffSpace * 0.35 : x - staffSpace * 0.35;
  const thinX = direction === "forward" ? x + staffSpace * 0.95 : x - staffSpace * 0.95;
  const dotX = direction === "forward" ? x + staffSpace * 1.35 : x - staffSpace * 1.35;
  const thick = `<line data-primitive="barline-thick" x1="${formatNumber(thickX)}" y1="${formatNumber(top)}" x2="${formatNumber(thickX)}" y2="${formatNumber(bottom)}" stroke="currentColor" stroke-width="${formatNumber(staffSpace * 0.25)}" vector-effect="non-scaling-stroke"/>`;
  const thin = `<line data-primitive="barline-thin" x1="${formatNumber(thinX)}" y1="${formatNumber(top)}" x2="${formatNumber(thinX)}" y2="${formatNumber(bottom)}" stroke="currentColor" stroke-width="${formatNumber(STAFF_LINE_THICKNESS)}" vector-effect="non-scaling-stroke"/>`;
  const dots = [-0.5, 0.5].map((offset) => {
    const bounds = { x: dotX - staffSpace * 0.18, y: centerY + offset * staffSpace - staffSpace * 0.18, width: staffSpace * 0.36, height: staffSpace * 0.36 };
    return `<g data-kind="repeat-dot" data-glyph-id="repeatDot" data-bounds="${rectString(bounds)}">${glyphPath("repeatDot", bounds)}</g>`;
  }).join("");
  return `<g id="${idFor("barline", sourceId)}" data-kind="barline" data-source-id="${escapeXml(sourceId)}" data-repeat="${direction}" data-primitive="barline-repeat">${thick}${thin}${dots}</g>`;
}

function renderMeasureHeader(measure: MeasureGeometry, semanticMeasure: Measure, diagnostics: Diagnostic[], stringCount?: number): string {
  const firstLine = measure.staff.lineY[0];
  const secondLine = measure.staff.lineY[1];
  const staffSpace = firstLine !== undefined && secondLine !== undefined ? Math.abs(secondLine - firstLine) : 10;
  const centerY = (measure.staff.top + measure.staff.bottom) / 2;
  const repeatInset = semanticMeasure.barlines?.some((barline) => barline.location === "left" && barline.repeat !== undefined) ? staffSpace * 1.8 : 0;
  const startX = measure.staff.bounds.x + staffSpace * 1.5 + repeatInset;
  const clefName = clefGlyphName(semanticMeasure.clef.sign, stringCount);
  const clefLine = semanticMeasure.clef.line ?? 2;
  const clefReferenceY = measure.staff.lineY[clefLine - 1] ?? centerY;
  const children: string[] = [];
  let nextX = startX;
  if (clefName === undefined) {
    diagnostics.push({ severity: "warning", code: "SVG_MISSING_GLYPH", message: `No SMuFL clef glyph for ${semanticMeasure.clef.sign} in ${semanticMeasure.id}` });
    children.push(textGlyph(`${semanticMeasure.id}-clef`, "?", nextX, centerY, staffSpace * 2, `clef ${semanticMeasure.clef.sign}`));
    nextX += staffSpace * 1.2;
  } else {
    children.push(clefGlyph(`${semanticMeasure.id}-clef`, clefName, nextX, centerY, staffSpace, semanticMeasure.clef.octaveChange, clefReferenceY, clefLine));
    nextX += staffSpace * 2.4;
  }

  const fifths = semanticMeasure.keySignature.fifths;
  if (Math.abs(fifths) > 7) {
    diagnostics.push({ severity: "warning", code: "SVG_KEY_SIGNATURE_LIMIT", message: `Key signature ${fifths} exceeds the supported seven-accidental glyph range` });
  }
  const keyGlyph = fifths < 0 ? "accidentalFlat" : "accidentalSharp";
  const keyCount = Math.min(7, Math.abs(fifths));
  for (let index = 0; index < keyCount; index += 1) {
    const y = centerY + ((index % 4) - 1.5) * staffSpace;
    children.push(accidentalGlyph(`${semanticMeasure.id}-key-${index + 1}`, keyGlyph, nextX + index * staffSpace * 0.7, y, staffSpace));
  }
  nextX += keyCount * staffSpace * 0.7 + (keyCount > 0 ? staffSpace * 0.4 : 0);
  children.push(timeGlyph(`${semanticMeasure.id}-time`, semanticMeasure.meter.beats, semanticMeasure.meter.beatUnit, nextX, centerY, staffSpace, semanticMeasure.meter.symbol));
  return `<g id="${idFor("measure-header", semanticMeasure.id)}" data-kind="measure-header" data-source-id="${escapeXml(semanticMeasure.id)}" aria-label="Clef, key signature, and time signature">${children.join("")}</g>`;
}

function clefGlyph(sourceId: string, glyph: string, x: number, centerY: number, staffSpace: number, octaveChange?: number, referenceY = centerY, clefLine = 2): string {
  const placed = placeSmuflGlyphAtOrigin(glyph, x, referenceY, staffSpace);
  const bounds = placed.bounds;
  const octave = octaveChange === undefined ? "" : ` data-octave-change="${octaveChange}"`;
  const label = octaveChange === undefined ? `clef ${glyph}` : `clef ${glyph} octave ${octaveChange}`;
  const reference = ` data-clef-line="${clefLine}" data-reference-y="${formatNumber(referenceY)}"`;
  return `<g id="${idFor(glyph, sourceId)}" data-kind="${escapeXml(label)}" data-source-id="${escapeXml(sourceId)}" data-glyph-id="${glyph}"${octave}${reference} aria-label="${escapeXml(label)}" data-bounds="${rectString(bounds)}"><path d="${placed.d}" transform="${placed.transform}" fill="currentColor"/></g>`;
}

function accidentalGlyph(sourceId: string, glyph: string, x: number, centerY: number, staffSpace: number): string {
  const bounds = { x, y: centerY - staffSpace * 0.55, width: staffSpace * 0.65, height: staffSpace * 1.1 };
  return glyphGroup(sourceId, glyph, bounds, glyphPath(glyph, bounds), `key signature ${glyph}`);
}

function timeGlyph(sourceId: string, beats: number, beatUnit: number, x: number, centerY: number, staffSpace: number, symbol?: "common" | "cut"): string {
  if (symbol !== undefined) {
    const glyph = symbol === "common" ? "timeSigCommon" : "timeSigCutCommon";
    const label = symbol === "common" ? "Common time" : "Cut time";
    const bounds = { x, y: centerY - staffSpace * 0.8, width: staffSpace * 1.4, height: staffSpace * 1.6 };
    return `<g id="${idFor("time-signature", sourceId)}" data-kind="time-signature" data-source-id="${escapeXml(sourceId)}" data-glyph-id="${glyph}" aria-label="${label}" data-bounds="${rectString(bounds)}">${glyphPath(glyph, bounds)}</g>`;
  }
  const bounds = { x, y: centerY - staffSpace, width: staffSpace * 1.1, height: staffSpace * 2 };
  const digitWidth = staffSpace * 0.9;
  const digitHeight = staffSpace * 0.95;
  const row = (values: readonly number[], rowCenterY: number): string => {
    const totalWidth = values.length * digitWidth;
    return values.map((digit, index) => {
      const name = timeSignatureDigitGlyphName(digit);
      const rect = { x: x + (bounds.width - totalWidth) / 2 + index * digitWidth, y: rowCenterY - digitHeight / 2, width: digitWidth, height: digitHeight };
      const placed = placeSmuflGlyph(name, rect);
      return `<path data-glyph-id="${name}" d="${placed.d}" transform="${placed.transform}" fill="currentColor"/>`;
    }).join("");
  };
  const digits = String(beats).split("").map(Number);
  const units = String(beatUnit).split("").map(Number);
  const body = `${row(digits, centerY - staffSpace * 0.5)}${row(units, centerY + staffSpace * 0.5)}`;
  return `<g id="${idFor("time-signature", sourceId)}" data-kind="time-signature" data-source-id="${escapeXml(sourceId)}" aria-label="Time signature ${beats}/${beatUnit}" data-bounds="${rectString(bounds)}">${body}</g>`;
}

function glyphGroup(sourceId: string, glyph: string, bounds: Rect, body: string, label: string): string {
  return `<g id="${idFor(glyph, sourceId)}" data-kind="${escapeXml(label)}" data-source-id="${escapeXml(sourceId)}" data-glyph-id="${glyph}" aria-label="${escapeXml(label)}" data-bounds="${rectString(bounds)}">${body}</g>`;
}

function glyphPath(glyph: string, rect: Rect): string {
  const placed = placeSmuflGlyph(glyph, rect);
  return `<path d="${placed.d}" transform="${placed.transform}" fill="currentColor"/>`;
}

function textGlyph(sourceId: string, value: string, x: number, centerY: number, height: number, label: string): string {
  const bounds = { x, y: centerY - height / 2, width: height, height };
  return `<text id="${idFor("text-fallback", sourceId)}" data-kind="${escapeXml(label)}" data-source-id="${escapeXml(sourceId)}" data-glyph-id="text-fallback" x="${formatNumber(x + bounds.width / 2)}" y="${formatNumber(centerY)}" text-anchor="middle" dominant-baseline="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber(height)}" fill="currentColor" aria-label="${escapeXml(label)}">${escapeXml(value)}</text>`;
}

function findStaff(document: ScoreDocument | undefined, staffId: string): Staff | undefined {
  return document?.parts.flatMap((part) => part.staves).find((staff) => staff.id === staffId);
}

function boundsIncludingClefs(geometry: ScoreGeometry, document: ScoreDocument | undefined): Rect {
  let top = geometry.bounds.y;
  let bottom = geometry.bounds.y + geometry.bounds.height;
  for (const staffLayout of geometry.staves) {
    const semanticStaff = findStaff(document, staffLayout.staffId);
    if (semanticStaff === undefined) continue;
    for (const measure of staffLayout.measures) {
      const semanticMeasure = semanticStaff.measures.find((candidate) => candidate.id === measure.sourceId);
      if (semanticMeasure === undefined) continue;
      const clefName = clefGlyphName(semanticMeasure.clef.sign, semanticStaff.tuning?.length);
      if (clefName === undefined) continue;
      const firstLine = measure.staff.lineY[0];
      const secondLine = measure.staff.lineY[1];
      const staffSpace = firstLine !== undefined && secondLine !== undefined ? Math.abs(secondLine - firstLine) : 10;
      const line = semanticMeasure.clef.line ?? 2;
      const referenceY = measure.staff.lineY[line - 1] ?? (measure.staff.top + measure.staff.bottom) / 2;
      const placed = placeSmuflGlyphAtOrigin(clefName, 0, referenceY, staffSpace);
      top = Math.min(top, placed.bounds.y);
      bottom = Math.max(bottom, placed.bounds.y + placed.bounds.height);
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
  const shape: NoteheadShapeName = item.noteheadShape ?? "normal";
  const staffSpace = item.staffSpace;
  const ledgerLines = renderLedgerLines(item, staffSpace);
  const label = `${item.grace ? "grace note" : item.unpitched ? "unpitched note" : "note"} ${item.pitch.step}${item.pitch.octave}`;
  const slash = item.graceSlashGlyph !== undefined && item.graceSlashBounds !== undefined
    ? `<g id="${idFor(item.graceSlashGlyph, item.sourceId)}" data-kind="grace-slash" data-source-id="${escapeXml(item.sourceId)}" data-event-id="${escapeXml(item.eventId)}" data-glyph-id="${item.graceSlashGlyph}" aria-label="grace slash" data-bounds="${rectString(item.graceSlashBounds)}">${glyphPath(item.graceSlashGlyph, item.graceSlashBounds)}</g>`
    : item.graceSlash
      ? primitiveElement(`${item.sourceId}-slash`, "grace-slash", item.bounds, `<path d="M ${formatNumber(item.bounds.x)} ${formatNumber(item.bounds.y + item.bounds.height)} L ${formatNumber(item.bounds.x + item.bounds.width)} ${formatNumber(item.bounds.y)}" stroke="currentColor" stroke-width="${formatNumber(Math.max(0.08, item.bounds.height * 0.12))}"/>`, "grace slash")
      : "";
  if (shape === "none") return `${ledgerLines}${slash}`;
  const glyph = noteheadGlyphName(shape, item.filled, item.whole, item.doubleWhole === true, item.longa === true, item.maxima === true);
  const note = element(item, glyph, glyphPath(glyph, item.bounds), label, item.eventId, `${item.sourceId}-pitch-${item.pitchIndex}`, item.instrumentId);
  return `${ledgerLines}${note}${slash}`;
}

function renderLedgerLines(item: NoteheadGeometry, staffSpace: number): string {
  const positions: number[] = [];
  if (item.staffPosition < 0) {
    for (let position = -2; position >= item.staffPosition; position -= 2) positions.push(position);
  } else if (item.staffPosition > 8) {
    for (let position = 10; position <= item.staffPosition; position += 2) positions.push(position);
  }
  const width = item.bounds.width + 2 * staffSpace * SMUFL_ENGRAVING_DEFAULTS.legerLineExtension;
  const thickness = staffSpace * SMUFL_ENGRAVING_DEFAULTS.legerLineThickness;
  return positions.map((position) => {
    const y = item.center.y + (item.staffPosition - position) * staffSpace / 2;
    const bounds = { x: item.center.x - width / 2, y: y - thickness / 2, width, height: thickness };
    return primitiveElement(`${item.sourceId}-ledger-${position}`, "ledger-line", bounds, `<line x1="${formatNumber(bounds.x)}" y1="${formatNumber(y)}" x2="${formatNumber(bounds.x + bounds.width)}" y2="${formatNumber(y)}" stroke="currentColor" stroke-width="${formatNumber(bounds.height)}"/>`, `ledger line ${position}`);
  }).join("");
}

function renderStem(item: StemGeometry): string {
  return primitiveElement(`${item.sourceId}-stem-${item.pitchIndex}`, "stem", item.bounds, `<line x1="${formatNumber(item.start.x)}" y1="${formatNumber(item.start.y)}" x2="${formatNumber(item.end.x)}" y2="${formatNumber(item.end.y)}" stroke="currentColor" stroke-width="${formatNumber(STEM_THICKNESS)}"/>`, `stem ${item.direction}`, item.eventId);
}

function renderRest(item: RestGeometry): string {
  const value = item.duration.numerator / item.duration.denominator;
  const glyph = restGlyphName(value);
  return element(item, glyph, glyphPath(glyph, item.bounds), "rest", item.eventId);
}

function renderAccidental(item: AccidentalGeometry, diagnostics: Diagnostic[]): string {
  const glyph = accidentalGlyphName(item.alter);
  if (glyph === undefined) {
    const text = item.alter > 0 ? `+${formatNumber(item.alter)}` : formatNumber(item.alter);
    diagnostics.push({ severity: "warning", code: "SVG_MISSING_GLYPH", message: `No SMuFL accidental glyph for alter ${item.alter} on ${item.eventId}` });
    return textElement(item, text, `accidental alter ${item.alter}`);
  }
  return element(item, glyph, glyphPath(glyph, item.bounds), `accidental ${item.alter}`, item.eventId, `${item.sourceId}-accidental-${item.pitchIndex}`);
}

function renderDot(item: DotGeometry): string {
  return element(item, "augmentationDot", glyphPath("augmentationDot", item.bounds), "augmentation dot", item.eventId);
}

function renderFlag(item: FlagGeometry): string {
  const glyph = flagGlyphName(item.count, item.direction);
  return element(item, glyph, glyphPath(glyph, item.bounds), `${item.count}-flag ${item.direction}`, item.eventId);
}

function renderBeam(item: BeamGeometry): string {
  return primitiveElement(item.sourceId, "beam", item.bounds, `<polygon points="${item.polygon.map(pointString).join(" ")}" fill="currentColor"/>`, `beam ${item.direction}`);
}

function renderTaperedLens(
  item: { readonly bounds: Rect; readonly staffSpace: number },
  start: Point,
  control: Point,
  end: Point,
  endpointThickness: number,
  midpointThickness: number,
  sourceId: string,
  primitive: string,
  label: string,
): string {
  const mid = {
    x: 0.25 * start.x + 0.5 * control.x + 0.25 * end.x,
    y: 0.25 * start.y + 0.5 * control.y + 0.25 * end.y,
  };
  const tangent = { x: end.x - start.x, y: end.y - start.y };
  const length = Math.hypot(tangent.x, tangent.y) || 1;
  let normal = { x: -tangent.y / length, y: tangent.x / length };
  const towardControl = { x: control.x - mid.x, y: control.y - mid.y };
  if (normal.x * towardControl.x + normal.y * towardControl.y < 0) normal = { x: -normal.x, y: -normal.y };
  const endpointHalf = (item.staffSpace * endpointThickness) / 2;
  const midpointHalf = (item.staffSpace * midpointThickness) / 2;
  const offset = (point: Point, distance: number): Point => ({ x: point.x + normal.x * distance, y: point.y + normal.y * distance });
  const outerStart = offset(start, endpointHalf);
  const outerEnd = offset(end, endpointHalf);
  const outerControl = offset(control, midpointHalf * 2);
  const innerStart = offset(start, -endpointHalf);
  const innerEnd = offset(end, -endpointHalf);
  const innerControl = offset(control, -midpointHalf * 2);
  const path = `M ${pointString(outerStart)} Q ${pointString(outerControl)} ${pointString(outerEnd)} L ${pointString(innerEnd)} Q ${pointString(innerControl)} ${pointString(innerStart)} Z`;
  return primitiveElement(
    sourceId,
    primitive,
    item.bounds,
    `<path d="${path}" fill="currentColor" data-endpoint-thickness="${formatNumber(item.staffSpace * endpointThickness)}" data-midpoint-thickness="${formatNumber(item.staffSpace * midpointThickness)}"/>`,
    label,
  );
}

function renderTie(item: TieGeometry): string {
  const midX = (item.start.x + item.end.x) / 2;
  const lift = Math.max(0.4, item.bounds.height * 1.8);
  const control = { x: midX, y: (item.start.y + item.end.y) / 2 + lift * 1.5 };
  return renderTaperedLens(
    item,
    item.start,
    control,
    item.end,
    SMUFL_ENGRAVING_DEFAULTS.tieEndpointThickness,
    SMUFL_ENGRAVING_DEFAULTS.tieMidpointThickness,
    `${item.fromEventId} ${item.toEventId}`,
    "tie",
    `tie ${item.fromEventId} to ${item.toEventId}`,
  );
}

function renderSlur(item: SlurGeometry): string {
  return renderTaperedLens(
    item,
    item.start,
    item.control,
    item.end,
    SMUFL_ENGRAVING_DEFAULTS.slurEndpointThickness,
    SMUFL_ENGRAVING_DEFAULTS.slurMidpointThickness,
    `${item.fromEventId} ${item.toEventId}`,
    "slur",
    `slur ${item.fromEventId} to ${item.toEventId}`,
  );
}

function renderMark(item: MarkGeometry): string {
  const event = item.eventId === undefined ? "" : ` data-event-id="${escapeXml(item.eventId)}"`;
  const verse = item.verse === undefined ? "" : ` data-verse="${escapeXml(item.verse)}"`;
  const placement = item.placement === undefined ? "" : ` data-placement="${item.placement}"`;
  if (item.kind === "direction" && (item.value === "segno" || item.value === "coda")) return navigationGlyph(item, item.value, event);
  if (item.kind === "direction" && item.directionKind === "tempo" && item.beatUnit !== undefined) {
    const glyph = metNoteGlyphName(item.beatUnit, item.placement);
    if (glyph !== undefined) return renderMetronome(item, glyph, event, placement);
  }
  if (item.kind === "direction" && item.directionKind === "dynamic") {
    const glyph = dynamicGlyphName(item.value);
    if (glyph !== undefined) return renderDirectionGlyph(item, glyph, event, placement);
  }
  if (item.kind === "direction" && item.directionKind === "pedal") {
    const glyph = pedalGlyphName(item.value);
    if (glyph !== undefined) return renderDirectionGlyph(item, glyph, event, placement);
  }
  if (item.kind === "direction" && item.directionKind === "ottava") {
    const glyph = ottavaGlyphName(item.value, item.placement);
    if (glyph !== undefined) return renderDirectionGlyph(item, glyph, event, placement);
    return renderOttavaText(item, event, placement);
  }
  if (item.kind === "fermata") {
    const glyph = fermataGlyphName(item.value, item.placement);
    if (glyph !== undefined) return renderFermata(item, glyph, event, placement);
  }
  if (item.kind === "ornament") {
    const glyph = ornamentGlyphName(item.value);
    if (glyph !== undefined) return renderOrnament(item, glyph, event);
  }
  if (item.kind === "ending") return renderEnding(item);
  if (item.kind === "pedal-line") return renderPedalLine(item);
  if (item.kind === "wavy-line") return renderWavyLine(item, event);
  if (item.kind === "tremolo") {
    const glyph = tremoloGlyphName(Number(item.value));
    if (glyph !== undefined) return renderTremolo(item, glyph, event);
  }
  if (item.kind === "tuplet") return renderTuplet(item, event);
  if (item.kind === "hairpin") return renderHairpin(item, placement);
  if (item.kind === "technique" && item.value === "snap-pizzicato") return renderSnapPizzicato(item, event, placement);
  if (item.kind === "technique" && item.value === "open-string") return renderOpenString(item, event, placement);
  if (item.kind === "articulation") {
    const glyph = articulationGlyphName(item.value, item.placement);
    if (glyph !== undefined) return renderArticulation(item, glyph, placement);
  }
  const ariaLabel = item.kind === "lyric-hyphen" ? "lyric syllable separator" : item.value;
  return `<text id="${idFor(item.kind, item.sourceId)}" data-kind="${item.kind}" data-source-id="${escapeXml(item.sourceId)}"${event}${verse}${placement} data-glyph-id="text-fallback" x="${formatNumber(item.anchor.x)}" y="${formatNumber(item.anchor.y)}" text-anchor="middle" dominant-baseline="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber(Math.max(6, item.bounds.height * 0.9))}" fill="currentColor" aria-label="${escapeXml(ariaLabel)}">${escapeXml(item.value)}</text>`;
}

function renderSnapPizzicato(item: MarkGeometry, event: string, placement: string): string {
  const glyph = item.placement === "below" ? "pluckedSnapPizzicatoBelow" : "pluckedSnapPizzicatoAbove";
  return `<g id="${idFor("technique", item.sourceId)}" data-kind="technique" data-source-id="${escapeXml(item.sourceId)}"${event}${placement} data-glyph-id="${glyph}" aria-label="snap-pizzicato" data-bounds="${rectString(item.bounds)}">${glyphPath(glyph, item.bounds)}</g>`;
}

function renderOpenString(item: MarkGeometry, event: string, placement: string): string {
  // SMuFL defines no open-string glyph: the open string is drawn as a circle.
  const radius = Math.min(item.bounds.width, item.bounds.height) * 0.32;
  const strokeWidth = Math.max(0.8, radius * 0.28);
  const circle = `<circle cx="${formatNumber(item.anchor.x)}" cy="${formatNumber(item.anchor.y)}" r="${formatNumber(radius)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(strokeWidth)}"/>`;
  return `<g id="${idFor("technique", item.sourceId)}" data-kind="technique" data-source-id="${escapeXml(item.sourceId)}"${event}${placement} data-primitive="open-string" aria-label="open-string" data-bounds="${rectString(item.bounds)}">${circle}</g>`;
}

function renderHairpin(item: MarkGeometry, placement: string): string {
  const glyph = item.value === "crescendo" ? "dynamicCrescendoHairpin" : "dynamicDiminuendoHairpin";
  return `<g id="${idFor("hairpin", item.sourceId)}" data-kind="hairpin" data-source-id="${escapeXml(item.sourceId)}"${placement} data-type="${escapeXml(item.value)}" data-glyph-id="${glyph}" aria-label="${escapeXml(item.value)} hairpin" data-bounds="${rectString(item.bounds)}">${glyphPath(glyph, item.bounds)}</g>`;
}

function renderDirectionGlyph(item: MarkGeometry, glyph: string, event: string, placement: string): string {
  return `<g id="${idFor(glyph, item.sourceId)}" data-kind="direction" data-direction-kind="${item.directionKind ?? "text"}" data-source-id="${escapeXml(item.sourceId)}"${event}${placement} data-glyph-id="${glyph}" aria-label="${escapeXml(item.value)}" data-bounds="${rectString(item.bounds)}">${glyphPath(glyph, item.bounds)}</g>`;
}

function renderEnding(item: MarkGeometry): string {
  const y = item.bounds.y + item.bounds.height * 0.75;
  const thickness = Math.max(0.8, item.bounds.height * 0.06);
  const tick = item.bounds.height * 0.5;
  const left = item.bounds.x;
  const right = item.bounds.x + item.bounds.width;
  const ticks = `${item.endingType === "start" ? `<line data-primitive="ending-start" x1="${formatNumber(left)}" y1="${formatNumber(y)}" x2="${formatNumber(left)}" y2="${formatNumber(y - tick)}" stroke="currentColor" stroke-width="${formatNumber(thickness)}"/>` : ""}${item.endingType === "stop" || item.endingType === "discontinue" ? `<line data-primitive="ending-stop" x1="${formatNumber(right)}" y1="${formatNumber(y)}" x2="${formatNumber(right)}" y2="${formatNumber(y - tick)}" stroke="currentColor" stroke-width="${formatNumber(thickness)}"/>` : ""}`;
  const label = item.endingType === "start" ? `<text x="${formatNumber(left + item.bounds.height * 0.25)}" y="${formatNumber(y - tick * 0.8)}" font-family="M Sharing Text, sans-serif" font-size="${formatNumber(item.bounds.height * 0.75)}" fill="currentColor">${escapeXml(item.value)}.</text>` : "";
  return `<g id="${idFor("ending", item.sourceId)}" data-kind="ending" data-ending-type="${item.endingType ?? "start"}" data-value="${escapeXml(item.value)}" data-source-id="${escapeXml(item.sourceId)}" data-bounds="${rectString(item.bounds)}"><line data-primitive="ending-line" x1="${formatNumber(left)}" y1="${formatNumber(y)}" x2="${formatNumber(right)}" y2="${formatNumber(y)}" stroke="currentColor" stroke-width="${formatNumber(thickness)}"/>${ticks}${label}</g>`;
}

function renderPedalLine(item: MarkGeometry): string {
  const y = item.bounds.y + item.bounds.height / 2;
  return `<line id="${idFor("pedal-line", item.sourceId)}" data-kind="pedal-line" data-source-id="${escapeXml(item.sourceId)}" data-primitive="pedal-line" x1="${formatNumber(item.bounds.x)}" y1="${formatNumber(y)}" x2="${formatNumber(item.bounds.x + item.bounds.width)}" y2="${formatNumber(y)}" stroke="currentColor" stroke-width="${formatNumber(Math.max(0.8, item.bounds.height * 0.18))}" stroke-dasharray="2 2"/>`;
}

function renderWavyLine(item: MarkGeometry, event: string): string {
  const unit = Math.max(item.bounds.height * 1.2, 1);
  const count = Math.max(1, Math.round(item.bounds.width / unit));
  const width = item.bounds.width / count;
  const waves = Array.from({ length: count }, (_, index) => {
    const bounds = { x: item.bounds.x + index * width, y: item.bounds.y, width, height: item.bounds.height };
    return glyphPath("wiggleTrill", bounds);
  }).join("");
  return `<g id="${idFor("wavy-line", item.sourceId)}" data-kind="wavy-line" data-source-id="${escapeXml(item.sourceId)}"${event} data-glyph-id="wiggleTrill" aria-label="trill extension" data-bounds="${rectString(item.bounds)}">${waves}</g>`;
}

function renderTremolo(item: MarkGeometry, glyph: string, event: string): string {
  return `<g id="${idFor("tremolo", item.sourceId)}" data-kind="tremolo" data-source-id="${escapeXml(item.sourceId)}"${event} data-glyph-id="${glyph}" aria-label="tremolo ${escapeXml(item.value)}" data-bounds="${rectString(item.bounds)}">${glyphPath(glyph, item.bounds)}</g>`;
}

function renderTuplet(item: MarkGeometry, event: string): string {
  const lineY = item.bounds.y + item.bounds.height * 0.8;
  const thickness = Math.max(0.8, item.bounds.height * 0.05);
  const tick = item.bounds.height * 0.28;
  const bracket = `<path data-primitive="tuplet-bracket" d="M ${formatNumber(item.bounds.x)} ${formatNumber(lineY)} L ${formatNumber(item.bounds.x + item.bounds.width)} ${formatNumber(lineY)} M ${formatNumber(item.bounds.x)} ${formatNumber(lineY - tick)} L ${formatNumber(item.bounds.x)} ${formatNumber(lineY)} M ${formatNumber(item.bounds.x + item.bounds.width)} ${formatNumber(lineY - tick)} L ${formatNumber(item.bounds.x + item.bounds.width)} ${formatNumber(lineY)}" fill="none" stroke="currentColor" stroke-width="${formatNumber(thickness)}"/>`;
  const digitSize = item.bounds.height * 0.5;
  const digits = String(item.value).split("");
  const totalWidth = digits.length * digitSize * 0.75;
  const startX = item.bounds.x + (item.bounds.width - totalWidth) / 2;
  const number = digits.map((digit, index) => {
    const glyph = tupletDigitGlyphName(Number(digit));
    const bounds = { x: startX + index * digitSize * 0.75, y: item.bounds.y + item.bounds.height * 0.18, width: digitSize * 0.75, height: digitSize };
    const placed = placeSmuflGlyph(glyph, bounds);
    return `<path data-glyph-id="${glyph}" d="${placed.d}" transform="${placed.transform}" fill="currentColor"/>`;
  }).join("");
  return `<g id="${idFor("tuplet", item.sourceId)}" data-kind="tuplet" data-source-id="${escapeXml(item.sourceId)}"${event} data-value="${escapeXml(item.value)}" aria-label="tuplet ${escapeXml(item.value)}" data-bounds="${rectString(item.bounds)}">${bracket}${number}</g>`;
}

function renderOttavaText(item: MarkGeometry, event: string, placement: string): string {
  const suffix = item.placement === "below" ? "mb" : "ma";
  const label = `${item.value}${suffix}`;
  return `<text id="${idFor("direction", item.sourceId)}" data-kind="direction" data-direction-kind="ottava" data-source-id="${escapeXml(item.sourceId)}"${event}${placement} data-glyph-id="text-fallback" x="${formatNumber(item.anchor.x)}" y="${formatNumber(item.anchor.y)}" text-anchor="middle" dominant-baseline="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber(Math.max(6, item.bounds.height * 0.9))}" fill="currentColor" aria-label="ottava ${label}">${escapeXml(label)}</text>`;
}

function renderMetronome(item: MarkGeometry, glyph: string, event: string, placement: string): string {
  const size = item.bounds.height;
  const glyphBounds = { x: item.bounds.x, y: item.bounds.y, width: size * 0.75, height: size };
  const dots = Array.from({ length: item.beatUnitDots ?? 0 }, (_, index) => {
    const dotBounds = { x: glyphBounds.x + glyphBounds.width + size * 0.1 + index * size * 0.3, y: glyphBounds.y + size * 0.45, width: size * 0.25, height: size * 0.25 };
    return glyphPath("augmentationDot", dotBounds);
  }).join("");
  const textX = glyphBounds.x + glyphBounds.width + (item.beatUnitDots ?? 0) * size * 0.3 + size * 0.45;
  const text = `<text x="${formatNumber(textX)}" y="${formatNumber(item.bounds.y + size / 2)}" text-anchor="start" dominant-baseline="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber(size * 0.7)}" fill="currentColor">= ${escapeXml(item.value)}</text>`;
  return `<g id="${idFor("direction", item.sourceId)}" data-kind="direction" data-direction-kind="tempo" data-source-id="${escapeXml(item.sourceId)}"${event}${placement} data-glyph-id="${glyph}" aria-label="tempo ${escapeXml(item.value)}" data-bounds="${rectString(item.bounds)}">${glyphPath(glyph, glyphBounds)}${dots}${text}</g>`;
}

function renderOrnament(item: MarkGeometry, glyph: string, event: string): string {
  return `<g id="${idFor(glyph, item.sourceId)}" data-kind="ornament" data-source-id="${escapeXml(item.sourceId)}"${event} data-glyph-id="${glyph}" aria-label="ornament ${escapeXml(item.value)}" data-bounds="${rectString(item.bounds)}">${glyphPath(glyph, item.bounds)}</g>`;
}

function renderFermata(item: MarkGeometry, glyph: string, event: string, placement: string): string {
  return `<g id="${idFor(glyph, item.sourceId)}" data-kind="fermata" data-source-id="${escapeXml(item.sourceId)}"${event}${placement} data-glyph-id="${glyph}" aria-label="fermata ${escapeXml(item.value)}" data-bounds="${rectString(item.bounds)}">${glyphPath(glyph, item.bounds)}</g>`;
}

function renderArticulation(item: MarkGeometry, glyph: string, placement: string): string {
  return `<g id="${idFor(glyph, item.sourceId)}" data-kind="articulation" data-source-id="${escapeXml(item.sourceId)}"${item.eventId === undefined ? "" : ` data-event-id="${escapeXml(item.eventId)}"`}${placement} data-glyph-id="${glyph}" aria-label="${escapeXml(item.value)}" data-bounds="${rectString(item.bounds)}">${glyphPath(glyph, item.bounds)}</g>`;
}

function navigationGlyph(item: MarkGeometry, glyph: "segno" | "coda", event: string): string {
  return `<g id="${idFor(glyph, item.sourceId)}" data-kind="navigation" data-source-id="${escapeXml(item.sourceId)}"${event} data-glyph-id="${glyph}" aria-label="${glyph}" data-bounds="${rectString(item.bounds)}">${glyphPath(glyph, item.bounds)}</g>`;
}

function element(item: { readonly sourceId: string; readonly bounds: Rect }, glyph: string, body: string, label: string, eventId?: string, identity = item.sourceId, instrumentId?: string): string {
  const event = eventId === undefined ? "" : ` data-event-id="${escapeXml(eventId)}"`;
  const instrument = instrumentId === undefined ? "" : ` data-instrument-id="${escapeXml(instrumentId)}"`;
  return `<g id="${idFor(glyph, identity)}" data-kind="${escapeXml(label)}" data-source-id="${escapeXml(item.sourceId)}"${event}${instrument} data-glyph-id="${glyph}" aria-label="${escapeXml(label)}" data-bounds="${rectString(item.bounds)}">${body}</g>`;
}

function primitiveElement(sourceId: string, primitive: string, bounds: Rect, body: string, label: string, eventId?: string): string {
  const event = eventId === undefined ? "" : ` data-event-id="${escapeXml(eventId)}"`;
  return `<g id="${idFor(primitive, sourceId)}" data-kind="${escapeXml(label)}" data-source-id="${escapeXml(sourceId)}"${event} data-primitive="${primitive}" aria-label="${escapeXml(label)}" data-bounds="${rectString(bounds)}">${body}</g>`;
}

function textElement(item: { readonly sourceId: string; readonly bounds: Rect }, value: string, label: string): string {
  return `<text id="${idFor("text-fallback", item.sourceId)}" data-kind="${escapeXml(label)}" data-source-id="${escapeXml(item.sourceId)}" data-glyph-id="text-fallback" x="${formatNumber(item.bounds.x + item.bounds.width / 2)}" y="${formatNumber(item.bounds.y + item.bounds.height / 2)}" text-anchor="middle" dominant-baseline="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber(Math.max(6, item.bounds.height))}" fill="currentColor" aria-label="${escapeXml(label)}">${escapeXml(value)}</text>`;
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

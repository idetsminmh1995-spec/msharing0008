import type { Diagnostic } from "../diagnostics.js";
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
import { glyphDefinition, glyphIdForAccidental, type GlyphId } from "./glyphs.js";

export interface SvgRenderOptions {
  readonly padding?: number;
  readonly width?: number;
  readonly height?: number;
  readonly title?: string;
  readonly description?: string;
}

export interface SvgRenderResult {
  readonly svg: string;
  readonly diagnostics: readonly Diagnostic[];
}

const DEFAULT_OPTIONS: Required<Pick<SvgRenderOptions, "padding">> = { padding: 8 };

export function renderScoreSvg(geometry: ScoreGeometry, options: SvgRenderOptions = {}): SvgRenderResult {
  const resolved = { ...DEFAULT_OPTIONS, ...options };
  const diagnostics: Diagnostic[] = [];
  const viewBox = paddedBounds(geometry.bounds, resolved.padding);
  const width = options.width ?? viewBox.width;
  const height = options.height ?? viewBox.height;
  const body: string[] = [];
  body.push(`<title>${escapeXml(options.title ?? "M Sharing notation score")}</title>`);
  if (options.description !== undefined) body.push(`<desc>${escapeXml(options.description)}</desc>`);
  body.push(`<g id="score-geometry" data-kind="score" data-source-id="${escapeXml(geometry.kind)}">`);
  for (const staff of geometry.staves) body.push(renderStaff(staff, diagnostics));
  body.push("</g>");
  const attributes = [
    `xmlns="http://www.w3.org/2000/svg"`,
    `version="1.1"`,
    `width="${formatNumber(width)}"`,
    `height="${formatNumber(height)}"`,
    `viewBox="${formatNumber(viewBox.x)} ${formatNumber(viewBox.y)} ${formatNumber(viewBox.width)} ${formatNumber(viewBox.height)}"`,
    `role="img"`,
    `data-renderer="m-sharing-notation-svg"`,
    `data-glyph-catalog="phase-5-v1"`,
  ];
  return { svg: `<svg ${attributes.join(" ")}>${body.join("")}</svg>`, diagnostics };
}

function renderStaff(staff: StaffLayoutGeometry, diagnostics: Diagnostic[]): string {
  const children = staff.measures.map((measure) => renderMeasure(measure, diagnostics)).join("");
  return `<g id="${idFor("staff", staff.staffId)}" data-kind="staff" data-source-id="${escapeXml(staff.staffId)}" aria-label="Staff ${escapeXml(staff.staffId)}">${children}</g>`;
}

function renderMeasure(measure: MeasureGeometry, diagnostics: Diagnostic[]): string {
  const children: string[] = [];
  children.push(`<g id="${idFor("staff-geometry", measure.staff.sourceId)}" data-kind="staff-lines" data-source-id="${escapeXml(measure.staff.sourceId)}">`);
  for (const [index, y] of measure.staff.lineY.entries()) {
    const glyph = glyphDefinition("staff-line");
    children.push(`<line id="${idFor("staff-line", `${measure.staff.sourceId}-${index + 1}`)}" data-glyph-id="${glyph.id}" x1="${formatNumber(measure.staff.bounds.x)}" y1="${formatNumber(y)}" x2="${formatNumber(measure.staff.bounds.x + measure.staff.bounds.width)}" y2="${formatNumber(y)}" stroke="currentColor" stroke-width="${formatNumber(glyph.metrics.height)}" vector-effect="non-scaling-stroke"/>`);
  }
  children.push("</g>");
  for (const voice of measure.voices) children.push(renderVoice(voice, diagnostics));
  for (const tie of measure.ties) children.push(renderTie(tie));
  for (const slur of measure.slurs) children.push(renderSlur(slur));
  for (const mark of measure.marks) children.push(renderMark(mark));
  return `<g id="${idFor("measure", measure.sourceId)}" data-kind="measure" data-source-id="${escapeXml(measure.sourceId)}" aria-label="Measure ${escapeXml(measure.sourceId)}">${children.join("")}</g>`;
}

function renderVoice(voice: VoiceGeometry, diagnostics: Diagnostic[]): string {
  const children: string[] = [];
  for (const notehead of voice.noteheads) children.push(renderNotehead(notehead));
  for (const stem of voice.stems) children.push(renderStem(stem));
  for (const rest of voice.rests) children.push(renderRest(rest));
  for (const accidental of voice.accidentals) children.push(renderAccidental(accidental, diagnostics));
  for (const dot of voice.dots) children.push(renderDot(dot));
  for (const flag of voice.flags) children.push(renderFlag(flag));
  for (const beam of voice.beams) children.push(renderBeam(beam));
  return `<g id="${idFor("voice", voice.voiceId)}" data-kind="voice" data-source-id="${escapeXml(voice.voiceId)}">${children.join("")}</g>`;
}

function renderNotehead(item: NoteheadGeometry): string {
  const glyph: GlyphId = item.filled ? "notehead-filled" : item.bounds.width > item.bounds.height * 1.4 ? "notehead-whole" : "notehead-open";
  const definition = glyphDefinition(glyph);
  return element(item, glyph, `ellipse cx="${formatNumber(item.center.x)}" cy="${formatNumber(item.center.y)}" rx="${formatNumber(item.bounds.width / 2)}" ry="${formatNumber(item.bounds.height / 2)}" transform="rotate(-20 ${formatNumber(item.center.x)} ${formatNumber(item.center.y)})" fill="${item.filled ? "currentColor" : "none"}" stroke="currentColor" stroke-width="${formatNumber(Math.max(0.08, item.bounds.height * 0.12))}"`, `note ${item.pitch.step}${item.pitch.octave}` , definition.id, item.eventId, `${item.sourceId}-pitch-${item.pitchIndex}`);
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
  return `<text id="${idFor(item.kind, item.sourceId)}" data-kind="${item.kind}" data-source-id="${escapeXml(item.sourceId)}"${event} data-glyph-id="text-fallback" x="${formatNumber(item.anchor.x)}" y="${formatNumber(item.anchor.y)}" text-anchor="middle" dominant-baseline="middle" font-family="M Sharing Text, sans-serif" font-size="${formatNumber(Math.max(6, item.bounds.height * 0.9))}" fill="currentColor" aria-label="${escapeXml(item.value)}">${escapeXml(item.value)}</text>`;
}

function element(item: { readonly sourceId: string; readonly bounds: Rect }, glyph: GlyphId, body: string, label: string, catalogGlyph: GlyphId = glyph, eventId?: string, identity = item.sourceId): string {
  const event = eventId === undefined ? "" : ` data-event-id="${escapeXml(eventId)}"`;
  return `<g id="${idFor(glyph, identity)}" data-kind="${escapeXml(label)}" data-source-id="${escapeXml(item.sourceId)}"${event} data-glyph-id="${catalogGlyph}" aria-label="${escapeXml(label)}" data-bounds="${rectString(item.bounds)}">${shapeMarkup(body)}</g>`;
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

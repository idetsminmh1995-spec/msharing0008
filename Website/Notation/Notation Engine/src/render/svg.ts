import type { Glyph, GlyphBBox } from "../smufl/types.js";
import type { LayoutOptions, LayoutResult, PageLayout } from "../layout/types.js";
import { layoutScore } from "../layout/layout.js";
import type { ScoreDocument } from "../model.js";
import { CHORD_FRAME_SPACING, CHORD_MARKER_ROW, chordFrameHeight, chordFrameTop, chordFrameWidth } from "../chord-frame.js";
import { buildPlaybackTimeline } from "../playback/timeline.js";
import { BRAVURA_METADATA } from "../smufl/bravura.js";

const ENGRAVING = BRAVURA_METADATA.engravingDefaults;
const STAFF_LINE_WIDTH = ENGRAVING.staffLineThickness as number;
const LEDGER_LINE_WIDTH = ENGRAVING.legerLineThickness as number;
const HAIRPIN_WIDTH = ENGRAVING.hairpinThickness as number;
const TUPLET_BRACKET_WIDTH = ENGRAVING.tupletBracketThickness as number;
const ENDING_LINE_WIDTH = ENGRAVING.repeatEndingLineThickness as number;
const THIN_BARLINE_WIDTH = ENGRAVING.thinBarlineThickness as number;
const OCTAVE_PEDAL_LINE_WIDTH = ENGRAVING.octaveLineThickness as number;

export interface GlyphProvider {
  glyph(name: string): Glyph;
}

export interface SvgOptions {
  readonly glyphs: GlyphProvider;
  readonly scale?: number;
  readonly background?: string;
  readonly ink?: string;
  readonly title?: string;
  readonly layout?: LayoutOptions;
  readonly measureHitTargets?: boolean;
}

export interface RenderSourceEntry {
  readonly sourceId: string;
  readonly elementId: string;
  readonly kind: "note" | "chord" | "rest";
  readonly pageIndex: number;
  readonly x: number;
  readonly y: number;
  readonly measureNumber: string;
  readonly staffTop: number;
  readonly staffBottom: number;
  readonly partId?: string;
  readonly staffId?: string;
  readonly measureId?: string;
  readonly voiceId?: string;
  readonly staffNumber?: number;
  readonly voiceNumber?: number;
  readonly measureIndex?: number;
  /** Written lane(s) used for the event, e.g. "C5" or "G5 C5". */
  readonly lane?: string;
  /** Drawn notehead glyph name(s), e.g. "noteheadBlack" or "noteheadXBlack noteheadBlack". */
  readonly notehead?: string;
  /** Stem direction chosen by the layout. */
  readonly stem?: "up" | "down";
  /** Playback MIDI note for the event (first tone for a chord). */
  readonly midiNote?: number;
}

export interface RenderResult {
  readonly svg: string;
  readonly layout: LayoutResult;
  readonly sourceMap: readonly RenderSourceEntry[];
  readonly diagnostics: LayoutResult["diagnostics"];
  readonly version: LayoutResult["version"];
}

const DEFAULT_SCALE = 10;
const STAFF_SPACES_PER_EM = 4;

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function number(value: number): string {
  return String(Number(value.toFixed(4)));
}

function bBoxPath(glyph: Glyph, x: number, y: number, ink: string, scale = 1): string {
  const glyphScale = (STAFF_SPACES_PER_EM / glyph.unitsPerEm) * scale;
  return `<path d="${glyph.path}" transform="translate(${number(x)} ${number(y)}) scale(${number(glyphScale)} ${number(-glyphScale)})" fill="${escapeXml(ink)}"/>`;
}

function glyphAt(provider: GlyphProvider, name: string, x: number, y: number, ink: string, scale = 1): string {
  try {
    return bBoxPath(provider.glyph(name), x, y, ink, scale);
  } catch {
    return "";
  }
}

function staffLines(page: LayoutResult, pageIndex: number, ink: string): string {
  const parts: string[] = [];
  for (const staff of page.staves) {
    if (staff.pageIndex !== pageIndex) continue;
    for (let line = 0; line < staff.lines; line += 1) {
      const y = staff.y + line * staff.lineSpacing;
      parts.push(`<line x1="${number(staff.x)}" y1="${number(y)}" x2="${number(staff.x + staff.width)}" y2="${number(y)}" stroke="${escapeXml(ink)}" stroke-width="${number(STAFF_LINE_WIDTH)}"/>`);
    }
  }
  return parts.join("");
}

function line(x1: number, y1: number, x2: number, y2: number, ink: string, width: number): string {
  return `<line x1="${number(x1)}" y1="${number(y1)}" x2="${number(x2)}" y2="${number(y2)}" stroke="${escapeXml(ink)}" stroke-width="${number(width)}"/>`;
}

function measureHitSvg(page: LayoutResult, pageIndex: number): string {
  const parts: string[] = [];
  for (const measure of page.measures) {
    if (measure.pageIndex !== pageIndex || measure.measureId === undefined) continue;
    const attributes = [
      `data-measure-id="${escapeXml(measure.measureId)}"`,
      `data-part-id="${escapeXml(measure.partId)}"`,
      `data-staff-number="${number(measure.staffNumber)}"`,
      `data-measure-number="${escapeXml(measure.number)}"`,
    ].join(" ");
    parts.push(`<rect data-measure-highlight="true" ${attributes} x="${number(measure.x)}" y="${number(measure.y)}" width="${number(measure.width)}" height="${number(measure.height)}" fill="none" pointer-events="none"/>`);
    const pad = measure.height * 0.75;
    const hitHeight = measure.height + pad * 2;
    parts.push(`<rect data-measure-hit="true" ${attributes} data-staff-ratio-top="${number(pad / hitHeight)}" data-staff-ratio-height="${number(measure.height / hitHeight)}" x="${number(measure.x)}" y="${number(measure.y - pad)}" width="${number(measure.width)}" height="${number(hitHeight)}" fill="none" pointer-events="all"/>`);
  }
  return parts.join("");
}

function tabBottomFor(page: LayoutResult, partId: string, staffNumber: number, systemIndex: number): number | undefined {
  let bottom: number | undefined;
  for (const event of page.events) {
    if ((event.tablature !== true && (event.fretTexts?.length ?? 0) === 0) || event.partId !== partId || event.staffNumber !== staffNumber || event.systemIndex !== systemIndex) continue;
    for (const fret of event.fretTexts ?? []) bottom = Math.max(bottom ?? Number.NEGATIVE_INFINITY, fret.y + 0.7);
  }
  return bottom;
}

function measureLines(page: LayoutResult, pageIndex: number, ink: string): string {
  const parts: string[] = [];
  const key = (value: number): number => Math.round(value * 1e6) / 1e6;
  const groupBarlineXs = new Set<number>();
  for (const group of page.partGroups) {
    if (group.barline !== true || group.pageIndex !== pageIndex) continue;
    for (const measure of page.measures) {
      if (measure.systemIndex !== group.systemIndex || group.partIds?.includes(measure.partId) !== true) continue;
      groupBarlineXs.add(key(measure.x + measure.width));
    }
  }
  const systemEdgeXs = new Set<number>();
  for (const staff of page.staves) {
    if (staff.pageIndex !== pageIndex) continue;
    systemEdgeXs.add(key(staff.x));
    systemEdgeXs.add(key(staff.x + staff.width));
  }
  for (const measure of page.measures) {
    if (measure.pageIndex !== pageIndex) continue;
    const right = measure.barlines.find((barline) => barline.location === "right");
    const left = measure.barlines.find((barline) => barline.location === "left");
    const rightRepeat = right?.repeat?.direction === "backward";
    const final = right?.style === "light-heavy" || right?.style === "final";
    const x = measure.x + measure.width;
    const top = measure.y;
    const tabBottom = measure.display === "both" ? tabBottomFor(page, measure.partId, measure.staffNumber, measure.systemIndex) : undefined;
    const bottom = Math.max(measure.y + measure.height, tabBottom ?? Number.NEGATIVE_INFINITY);
    if (rightRepeat || final) {
      parts.push(line(x - 0.3, top, x - 0.3, bottom, ink, THIN_BARLINE_WIDTH));
      parts.push(line(x, top, x, bottom, ink, final ? 0.4 : 0.3));
      if (rightRepeat) {
        parts.push(`<circle cx="${number(x - 0.55)}" cy="${number(top + measure.height * 0.3)}" r="0.09" fill="${escapeXml(ink)}"/>`);
        parts.push(`<circle cx="${number(x - 0.55)}" cy="${number(top + measure.height * 0.7)}" r="0.09" fill="${escapeXml(ink)}"/>`);
      }
    } else if (!groupBarlineXs.has(key(x)) && !systemEdgeXs.has(key(x))) {
      parts.push(line(x, top, x, bottom, ink, THIN_BARLINE_WIDTH));
    }
    if (left?.repeat?.direction === "forward") {
      parts.push(line(measure.x, top, measure.x, bottom, ink, 0.3));
      parts.push(line(measure.x + 0.3, top, measure.x + 0.3, bottom, ink, THIN_BARLINE_WIDTH));
      parts.push(`<circle cx="${number(measure.x + 0.55)}" cy="${number(top + measure.height * 0.3)}" r="0.09" fill="${escapeXml(ink)}"/>`);
      parts.push(`<circle cx="${number(measure.x + 0.55)}" cy="${number(top + measure.height * 0.7)}" r="0.09" fill="${escapeXml(ink)}"/>`);
    }
  }
  const systems = new Map<number, { left: number; right: number; top: number; bottom: number }>();
  for (const staff of page.staves) {
    if (staff.pageIndex !== pageIndex) continue;
    const current = systems.get(staff.systemIndex);
    const top = staff.y;
    const tabBottom = staff.display === "both" ? tabBottomFor(page, staff.partId, staff.staffNumber, staff.systemIndex) : undefined;
    const bottom = Math.max(staff.y + staff.height, tabBottom ?? Number.NEGATIVE_INFINITY);
    const left = staff.x;
    const right = staff.x + staff.width;
    systems.set(staff.systemIndex, current === undefined
      ? { left, right, top, bottom }
      : { left: Math.min(current.left, left), right: Math.max(current.right, right), top: Math.min(current.top, top), bottom: Math.max(current.bottom, bottom) });
  }
  for (const system of systems.values()) {
    if (!groupBarlineXs.has(key(system.left))) {
      parts.push(`<line data-system-edge-barline="start" x1="${number(system.left)}" y1="${number(system.top)}" x2="${number(system.left)}" y2="${number(system.bottom)}" stroke="${escapeXml(ink)}" stroke-width="${number(THIN_BARLINE_WIDTH)}"/>`);
    }
    if (!groupBarlineXs.has(key(system.right))) {
      parts.push(`<line data-system-edge-barline="end" x1="${number(system.right)}" y1="${number(system.top)}" x2="${number(system.right)}" y2="${number(system.bottom)}" stroke="${escapeXml(ink)}" stroke-width="${number(THIN_BARLINE_WIDTH)}"/>`);
    }
  }
  const groupBarlines = new Set<string>();
  for (const group of page.partGroups) {
    if (group.barline !== true || group.pageIndex !== pageIndex) continue;
    for (const measure of page.measures) {
      if (measure.systemIndex !== group.systemIndex || group.partIds?.includes(measure.partId) !== true) continue;
      const key = `${group.systemIndex}:${measure.x + measure.width}`;
      if (groupBarlines.has(key)) continue;
      groupBarlines.add(key);
      parts.push(line(measure.x + measure.width, group.top, measure.x + measure.width, group.bottom, ink, 0.1));
    }
  }
  return parts.join("");
}

function multiMeasureRestSvg(layout: LayoutResult, pageIndex: number, ink: string): string {
  const parts: string[] = [];
  for (const measure of layout.measures) {
    if (measure.pageIndex !== pageIndex || measure.multiMeasureRest === undefined) continue;
    const y = measure.y + measure.height / 2;
    const x1 = measure.x + 1;
    const x2 = measure.x + measure.width - 1;
    const serif = 1;
    parts.push(`<g data-multi-measure-rest="${measure.multiMeasureRest}">`);
    parts.push(line(x1, y, x2, y, ink, 0.5));
    parts.push(line(x1, y - serif / 2, x1, y + serif / 2, ink, 0.12));
    parts.push(line(x2, y - serif / 2, x2, y + serif / 2, ink, 0.12));
    parts.push(`<text x="${number((x1 + x2) / 2)}" y="${number(y - 1.3)}" font-size="1.4" text-anchor="middle" fill="${escapeXml(ink)}">${measure.multiMeasureRest}</text>`);
    parts.push("</g>");
  }
  return parts.join("");
}

function partGroupBraceSvg(provider: GlyphProvider, x: number, top: number, bottom: number, ink: string): { svg: string; width: number } | undefined {
  try {
    const glyph = provider.glyph("brace");
    const width = (glyph.bBox.bBoxNE[0] - glyph.bBox.bBoxSW[0]) * glyph.unitsPerEm / STAFF_SPACES_PER_EM;
    const glyphHeight = (glyph.bBox.bBoxNE[1] - glyph.bBox.bBoxSW[1]) * glyph.unitsPerEm / STAFF_SPACES_PER_EM;
    const sy = (bottom - top) / glyphHeight;
    const renderedWidth = width * sy;
    return {
      svg: `<path data-part-group-brace="true" d="${glyph.path}" transform="translate(${number(x - renderedWidth)} ${number(bottom)}) scale(${number(sy)} ${number(-sy)})" fill="${escapeXml(ink)}"/>`,
      width: renderedWidth,
    };
  } catch {
    return undefined;
  }
}

function partGroupSvg(layout: LayoutResult, pageIndex: number, provider: GlyphProvider, ink: string): string {
  const parts: string[] = [];
  for (const group of layout.partGroups) {
    if (group.pageIndex !== pageIndex) continue;
    parts.push(`<g data-part-group="${escapeXml(group.symbol)}" data-part-group-id="${escapeXml(group.id)}">`);
    const brace = group.symbol === "brace" ? partGroupBraceSvg(provider, group.x, group.top, group.bottom, ink) : undefined;
    if (brace === undefined) {
      parts.push(`<line x1="${number(group.x)}" y1="${number(group.top)}" x2="${number(group.x)}" y2="${number(group.bottom)}" stroke="${escapeXml(ink)}" stroke-width="0.12"/>`);
    } else {
      parts.push(brace.svg);
    }
    if (group.symbol === "bracket") {
      parts.push(`<line x1="${number(group.x)}" y1="${number(group.top)}" x2="${number(group.x + 0.7)}" y2="${number(group.top)}" stroke="${escapeXml(ink)}" stroke-width="0.12"/>`);
      parts.push(`<line x1="${number(group.x)}" y1="${number(group.bottom)}" x2="${number(group.x + 0.7)}" y2="${number(group.bottom)}" stroke="${escapeXml(ink)}" stroke-width="0.12"/>`);
    }
    const nameX = brace === undefined ? group.x - 0.25 : group.x - brace.width - 0.25;
    if (group.name !== undefined) parts.push(`<text x="${number(nameX)}" y="${number((group.top + group.bottom) / 2)}" font-size="1.1" text-anchor="end" fill="${escapeXml(ink)}">${escapeXml(group.name)}</text>`);
    parts.push("</g>");
  }
  return parts.join("");
}

function braceSvg(layout: LayoutResult, pageIndex: number, provider: GlyphProvider, ink: string): string {
  const groups = new Map<string, { top: number; bottom: number; x: number; count: number }>();
  for (const staff of layout.staves) {
    if (staff.pageIndex !== pageIndex) continue;
    const key = `${staff.partId}:${staff.systemIndex}`;
    const current = groups.get(key);
    const top = staff.y;
    const bottom = staff.y + staff.height;
    groups.set(key, current === undefined
      ? { top, bottom, x: staff.x, count: 1 }
      : { top: Math.min(current.top, top), bottom: Math.max(current.bottom, bottom), x: Math.min(current.x, staff.x), count: current.count + 1 });
  }
  const parts: string[] = [];
  for (const group of groups.values()) {
    const height = group.bottom - group.top;
    if (group.count < 2 || height <= 4.1) continue;
    try {
      const glyph = provider.glyph("brace");
      const width = (glyph.bBox.bBoxNE[0] - glyph.bBox.bBoxSW[0]) * glyph.unitsPerEm / STAFF_SPACES_PER_EM;
      const glyphHeight = (glyph.bBox.bBoxNE[1] - glyph.bBox.bBoxSW[1]) * glyph.unitsPerEm / STAFF_SPACES_PER_EM;
      const sy = height / glyphHeight;
      // A brace keeps the font's own proportions; forcing it to a narrow
      // width turns its curls into a nearly straight vertical line.
      const sx = sy;
      const renderedWidth = width * sx;
      parts.push(`<path data-system-brace="true" d="${glyph.path}" transform="translate(${number(group.x - 0.2 - renderedWidth)} ${number(group.bottom)}) scale(${number(sx)} ${number(-sy)})" fill="${escapeXml(ink)}"/>`);
    } catch {
      // A missing brace must not take the whole score down.
    }
  }
  return parts.join("");
}

function arpeggioSvg(provider: GlyphProvider, arpeggio: NonNullable<LayoutResult["events"][number]["arpeggio"]>, ink: string): string {
  try {
    const glyph = provider.glyph(arpeggio.direction === "down" ? "arpeggiatoDown" : "arpeggiatoUp");
    const width = (glyph.bBox.bBoxNE[0] - glyph.bBox.bBoxSW[0]) * glyph.unitsPerEm / STAFF_SPACES_PER_EM;
    const height = (glyph.bBox.bBoxNE[1] - glyph.bBox.bBoxSW[1]) * glyph.unitsPerEm / STAFF_SPACES_PER_EM;
    const sx = 0.9 / Math.max(0.01, width);
    const sy = (arpeggio.y2 - arpeggio.y1) / Math.max(0.01, height);
    return `<path data-arpeggio="${arpeggio.direction}" d="${glyph.path}" transform="translate(${number(arpeggio.x)} ${number(arpeggio.y2)}) scale(${number(sx)} ${number(-sy)})" fill="${escapeXml(ink)}"/>`;
  } catch {
    return "";
  }
}

function nonArpeggiateSvg(nonArpeggiate: NonNullable<LayoutResult["events"][number]["nonArpeggiate"]>, ink: string): string {
  const hook = 0.6;
  return `<path data-non-arpeggiate="${nonArpeggiate.direction}" d="M ${number(nonArpeggiate.x + hook)} ${number(nonArpeggiate.y1)} L ${number(nonArpeggiate.x)} ${number(nonArpeggiate.y1)} L ${number(nonArpeggiate.x)} ${number(nonArpeggiate.y2)} L ${number(nonArpeggiate.x + hook)} ${number(nonArpeggiate.y2)}" fill="none" stroke="${escapeXml(ink)}" stroke-width="0.1"/>`;
}

function eventSvg(layout: LayoutResult, pageIndex: number, provider: GlyphProvider, ink: string): { svg: string; sourceMap: RenderSourceEntry[] } {
  const parts: string[] = [];
  const sourceMap: RenderSourceEntry[] = [];
  const staffByKey = new Map(layout.staves.map((staff) => [`${staff.partId}:${staff.staffNumber}:${staff.systemIndex}`, staff]));
  const measureByKey = new Map(layout.measures.map((measure) => [`${measure.partId}:${measure.staffNumber}:${measure.index}`, measure]));
  const pageEvents = layout.events.filter((event) => event.pageIndex === pageIndex);
  for (const [readingOrder, event] of pageEvents.entries()) {
    const body: string[] = [];
    for (const line of event.ledgerLines) {
      body.push(`<line x1="${number(line.x1)}" y1="${number(line.y)}" x2="${number(line.x2)}" y2="${number(line.y)}" stroke="${escapeXml(ink)}" stroke-width="${number(LEDGER_LINE_WIDTH)}"/>`);
    }
    if (event.tablature !== true) {
      for (const notehead of event.noteheads) {
        if (notehead.text !== undefined) {
          body.push(`<text class="numbered-note" x="${number(notehead.x)}" y="${number(notehead.y + 0.55)}" font-size="${number((notehead.scale ?? 1) * 1.8)}" text-anchor="middle" fill="${escapeXml(ink)}">${escapeXml(notehead.text)}</text>`);
          const dots = Math.abs(notehead.octaveDots ?? 0);
          for (let index = 0; index < dots; index += 1) {
            const cy = (notehead.octaveDots ?? 0) > 0 ? notehead.y - 0.9 - index * 0.32 : notehead.y + 1.0 + index * 0.32;
            body.push(`<circle class="numbered-octave-dot" cx="${number(notehead.x)}" cy="${number(cy)}" r="0.12" fill="${escapeXml(ink)}"/>`);
          }
        } else {
          body.push(glyphAt(provider, notehead.glyphName, notehead.x, notehead.y, ink, notehead.scale ?? 1));
        }
        if (notehead.parentheses === true) {
          const halfWidth = ((notehead.bBox.bBoxNE[0] - notehead.bBox.bBoxSW[0]) / 2) * (notehead.scale ?? 1) + 0.3;
          body.push(`<text class="ghost-parenthesis" x="${number(notehead.x - halfWidth)}" y="${number(notehead.y + 0.45)}" font-size="1.6" text-anchor="middle" fill="${escapeXml(ink)}">(</text>`);
          body.push(`<text class="ghost-parenthesis" x="${number(notehead.x + halfWidth)}" y="${number(notehead.y + 0.45)}" font-size="1.6" text-anchor="middle" fill="${escapeXml(ink)}">)</text>`);
        }
      }
    }
    if (event.graceSlash === true && event.noteheads[0] !== undefined) {
      const head = event.noteheads[0];
      body.push(`<line x1="${number(head.x - 0.35)}" y1="${number(head.y + 0.5)}" x2="${number(head.x + 0.75)}" y2="${number(head.y - 0.5)}" stroke="${escapeXml(ink)}" stroke-width="0.1"/>`);
    }
    if (event.restGlyph !== undefined) body.push(glyphAt(provider, event.restGlyph, event.x, event.y, ink));
    if (event.stem !== undefined) {
      body.push(`<line x1="${number(event.stem.x)}" y1="${number(event.stem.y1)}" x2="${number(event.stem.x)}" y2="${number(event.stem.y2)}" stroke="${escapeXml(ink)}" stroke-width="${number(event.stem.thickness)}"/>`);
    }
    for (const flag of event.flags) body.push(glyphAt(provider, flag.glyphName, flag.x, flag.y, ink, flag.scale ?? 1));
    const fretTexts = event.fretTexts ?? [];
    if (fretTexts.length > 0) {
      const centers = [...new Set(fretTexts.map((fret) => fret.y))].sort((a, b) => a - b);
      const gaps = centers.slice(1).map((center, index) => center - centers[index]!).filter((gap) => gap > 0.05);
      const minGap = gaps.length === 0 ? Number.POSITIVE_INFINITY : Math.min(...gaps);
      const fontSize = Number.isFinite(minGap) ? Math.min(1.6, minGap * 1.2) : 1.6;
      const height = Number.isFinite(minGap) ? Math.min(fontSize * 1.25, minGap) : fontSize * 1.25;
      const baselineOffset = fontSize * 0.35;
      const widthFor = (text: string): number => Math.max(1.2, text.length * fontSize * 0.62);
      for (const fret of fretTexts) {
        const text = fret.tied === true ? `(${fret.text})` : fret.text;
        body.push(`<rect class="tab-fret-bg" x="${number(fret.x - widthFor(text) / 2)}" y="${number(fret.y - height / 2)}" width="${number(widthFor(text))}" height="${number(height)}" fill="#fff"/>`);
      }
      for (const fret of fretTexts) {
        const text = fret.tied === true ? `(${fret.text})` : fret.text;
        body.push(`<text class="tab-fret" data-fret-center="${number(fret.y)}" x="${number(fret.x)}" y="${number(fret.y + baselineOffset)}" font-size="${number(fontSize)}" text-anchor="middle" fill="${escapeXml(ink)}">${escapeXml(text)}</text>`);
      }
    }
    for (const dot of event.dots) body.push(glyphAt(provider, dot.glyphName, dot.x, dot.y, ink));
    if (event.tablature !== true) {
      for (const accidental of event.accidentals ?? (event.accidental === undefined ? [] : [event.accidental])) {
        const marks = [glyphAt(provider, accidental.glyphName, accidental.x, accidental.y, ink)];
        if (accidental.display !== undefined && accidental.display !== "normal") {
          marks.unshift(glyphAt(provider, "accidentalParensLeft", accidental.x - 0.78, accidental.y, ink));
          marks.push(glyphAt(provider, "accidentalParensRight", accidental.x + 0.78, accidental.y, ink));
        }
        body.push(`<g data-accidental="${escapeXml(accidental.glyphName)}"${accidental.sourceId === undefined ? "" : ` data-source-id="${escapeXml(accidental.sourceId)}"`}${accidental.display === undefined ? "" : ` data-accidental-display="${escapeXml(accidental.display)}"`}>${marks.join("")}</g>`);
      }
    }
    if (event.arpeggio !== undefined) body.push(arpeggioSvg(provider, event.arpeggio, ink));
    if (event.nonArpeggiate !== undefined) body.push(nonArpeggiateSvg(event.nonArpeggiate, ink));
    if (event.tremolo?.type === "single") {
      const marks = Math.max(0, Math.min(8, event.tremolo.marks));
      const glyphName = marks === 0 ? "unmeasuredTremolo" : `tremolo${Math.min(5, marks)}`;
      body.push(`<g data-tremolo="${marks}">${glyphAt(provider, glyphName, event.tremolo.x, event.tremolo.y, ink)}</g>`);
    }
    const elementId = `event-${event.sourceId.replace(/[^A-Za-z0-9_.:-]/g, "-")}`;
    const staff = staffByKey.get(`${event.partId}:${event.staffNumber}:${event.systemIndex}`);
    const measure = measureByKey.get(`${event.partId}:${event.staffNumber}:${event.measureIndex}`);
    const pitches = event.noteheads.map((head) => head.pitch).join(" ");
    const description = event.kind === "rest" ? "rest" : `${event.kind}${pitches.length === 0 ? "" : ` ${pitches}`}`;
    const label = `${measure?.number === undefined ? "" : `Measure ${measure.number}, `}staff ${event.staffNumber}, voice ${event.voiceNumber}, ${description}`;
    const displayAttribute = event.display === undefined ? "" : ` data-display="${escapeXml(event.display)}"`;
    parts.push(`<g id="${escapeXml(elementId)}" data-source-id="${escapeXml(event.sourceId)}" data-event-kind="${event.kind}"${displayAttribute} data-reading-order="${readingOrder + 1}" role="group" aria-label="${escapeXml(label)}" aria-posinset="${readingOrder + 1}" aria-setsize="${pageEvents.length}"><title>${escapeXml(label)}</title>${body.join("")}</g>`);
    sourceMap.push({
      sourceId: event.sourceId, elementId, kind: event.kind, pageIndex, x: event.x, y: event.y,
      measureNumber: measure?.number ?? "",
      staffTop: staff?.y ?? event.y - 4,
      staffBottom: staff === undefined ? event.y + 4 : staff.y + Math.max(0, staff.lines - 1) * staff.lineSpacing,
      partId: event.partId,
      staffNumber: event.staffNumber,
      voiceNumber: event.voiceNumber,
      measureIndex: event.measureIndex,
      ...(event.staffId === undefined ? {} : { staffId: event.staffId }),
      ...(event.measureId === undefined ? {} : { measureId: event.measureId }),
      ...(event.voiceId === undefined ? {} : { voiceId: event.voiceId }),
      ...(event.noteheads.length === 0 ? {} : { lane: event.noteheads.map((head) => head.pitch).join(" ") }),
      ...(event.noteheads.length === 0 ? {} : { notehead: event.noteheads.map((head) => head.glyphName).join(" ") }),
      ...(event.stem === undefined ? {} : { stem: event.stem.direction }),
    });
  }
  return { svg: parts.join(""), sourceMap };
}
function symbolSvg(layout: LayoutResult, pageIndex: number, provider: GlyphProvider, ink: string): string {
  const parts: string[] = [];
  for (const symbol of layout.symbols) {
    if (symbol.pageIndex !== pageIndex) continue;
    if (symbol.kind === "chordMarker") continue;
    if (symbol.glyphName !== undefined) parts.push(glyphAt(provider, symbol.glyphName, symbol.x, symbol.y, ink, symbol.scale));
    if (symbol.text !== undefined) {
      const size = symbol.kind === "title" ? 2.2 : symbol.kind === "subtitle" ? 1.55 : symbol.kind === "composer" || symbol.kind === "lyricist" ? 1.15 : symbol.kind === "copyright" ? 1 : symbol.kind === "pageNumber" ? 0.9 : symbol.kind === "tempo" ? 1.9 : 1.5;
      const anchor = symbol.kind === "title" || symbol.kind === "subtitle" || symbol.kind === "copyright" || symbol.kind === "pageNumber" ? "middle" : symbol.kind === "composer" ? "end" : "start";
      const weight = symbol.kind === "title" ? ' font-weight="700"' : "";
      const style = symbol.kind === "subtitle" ? ' font-style="italic"' : "";
      parts.push(`<text x="${number(symbol.textX ?? symbol.x)}" y="${number(symbol.y)}" font-size="${number(size)}" text-anchor="${anchor}"${weight}${style} fill="${escapeXml(ink)}">${escapeXml(symbol.text)}</text>`);
    }
  }
  return parts.join("");
}

function chordFrameSvg(frame: NonNullable<LayoutResult["chordSymbols"][number]["frame"]>, x: number, y: number, ink: string, placement: "above" | "below" | undefined, sourceId: string): string {
  const spacing = CHORD_FRAME_SPACING;
  const width = chordFrameWidth(frame);
  const height = chordFrameHeight(frame);
  const top = chordFrameTop(y, frame, placement);
  const firstFret = frame.firstFret ?? 1;
  const parts = [`<g class="chord-frame" data-chord-frame="${frame.strings}x${frame.frets}" data-source-id="${escapeXml(sourceId)}" fill="${escapeXml(ink)}" stroke="${escapeXml(ink)}">`];
  for (let string = 0; string < frame.strings; string += 1) {
    const stringX = x + string * spacing;
    parts.push(`<line x1="${number(stringX)}" y1="${number(top)}" x2="${number(stringX)}" y2="${number(top + height)}" stroke-width="0.08"/>`);
  }
  for (let fret = 0; fret <= frame.frets; fret += 1) {
    const fretY = top + fret * spacing;
    parts.push(`<line x1="${number(x)}" y1="${number(fretY)}" x2="${number(x + width)}" y2="${number(fretY)}" stroke-width="0.08"/>`);
  }
  if (firstFret > 1) parts.push(`<text x="${number(x - 0.35)}" y="${number(top + spacing * 0.5 + 0.22)}" text-anchor="end" font-size="0.62" font-family="serif" stroke="none">${firstFret}</text>`);
  for (const barre of frame.barres ?? []) {
    const strings = frame.notes.filter((note) => note.fret === barre).map((note) => note.string);
    if (strings.length < 2) continue;
    const row = Math.min(frame.frets, Math.max(1, barre - firstFret + 1));
    const y = top + (row - 0.5) * spacing;
    const left = x + (Math.min(...strings) - 1) * spacing;
    const right = x + (Math.max(...strings) - 1) * spacing;
    parts.push(`<line class="chord-barre" data-chord-barre="${barre}" x1="${number(left)}" y1="${number(y)}" x2="${number(right)}" y2="${number(y)}" stroke-width="0.35" stroke-linecap="butt"/>`);
  }
  for (const note of frame.notes) {
    const noteX = x + (note.string - 1) * spacing;
    if (note.fret === null) {
      parts.push(`<text class="chord-muted" data-chord-muted-string="${number(note.string)}" x="${number(noteX)}" y="${number(top - 0.15)}" text-anchor="middle" font-size="0.7" font-family="serif" stroke="none">x</text>`);
      continue;
    }
    if (note.fret === 0) {
      parts.push(`<text x="${number(noteX)}" y="${number(top - 0.15)}" text-anchor="middle" font-size="0.7" font-family="serif" stroke="none">O</text>`);
      continue;
    }
    const row = Math.min(frame.frets, Math.max(1, note.fret - firstFret + 1));
    const noteY = top + (row - 0.5) * spacing;
    parts.push(`<circle cx="${number(noteX)}" cy="${number(noteY)}" r="0.2" stroke="none"/>`);
    if (note.fingering !== undefined) parts.push(`<text x="${number(noteX)}" y="${number(noteY + 0.28)}" text-anchor="middle" font-size="0.5" font-family="serif" fill="${escapeXml(ink)}" stroke="none">${escapeXml(note.fingering)}</text>`);
  }
  parts.push("</g>");
  return parts.join("");
}

function chordSymbolSvg(layout: LayoutResult, pageIndex: number, ink: string): string {
  const parts: string[] = [];
  for (const chord of layout.chordSymbols) {
    if (chord.pageIndex !== pageIndex) continue;
    parts.push(`<text class="chord-symbol" data-chord-symbol-id="${escapeXml(chord.sourceId)}" data-source-id="${escapeXml(chord.sourceId)}" x="${number(chord.nameX ?? chord.x)}" y="${number(chord.nameY ?? chord.y)}" text-anchor="${chord.frame === undefined ? "start" : "middle"}" font-size="1.5" font-family="serif" fill="${escapeXml(ink)}">${escapeXml(chord.value)}</text>`);
    if (chord.frame !== undefined) parts.push(chordFrameSvg(chord.frame, chord.frameX ?? chord.x + 4, chord.y, ink, chord.placement, chord.sourceId));
  }
  return parts.join("");
}

function figuredBassSvg(layout: LayoutResult, pageIndex: number, ink: string): string {
  const parts: string[] = [];
  for (const figured of layout.figuredBass) {
    if (figured.pageIndex !== pageIndex) continue;
    parts.push(`<text class="figured-bass" data-figured-bass-id="${escapeXml(figured.sourceId)}" data-source-id="${escapeXml(figured.sourceId)}" x="${number(figured.x)}" y="${number(figured.y)}" font-size="1.2" font-family="serif" fill="${escapeXml(ink)}">${escapeXml(figured.value)}</text>`);
  }
  return parts.join("");
}

function navigationSvg(layout: LayoutResult, pageIndex: number, provider: GlyphProvider, ink: string): string {
  const parts: string[] = [];
  for (const navigation of layout.navigations) {
    if (navigation.pageIndex !== pageIndex) continue;
    const body = navigation.glyphName === undefined
      ? `<text x="${number(navigation.x)}" y="${number(navigation.y)}" font-size="1.35" fill="${escapeXml(ink)}">${escapeXml(navigation.text ?? "")}</text>`
      : glyphAt(provider, navigation.glyphName, navigation.x, navigation.y, ink);
    parts.push(`<g data-navigation="${escapeXml(navigation.kind)}" data-source-id="${escapeXml(navigation.sourceId)}">${body}</g>`);
  }
  return parts.join("");
}

function endingSvg(layout: LayoutResult, pageIndex: number, ink: string): string {
  const parts: string[] = [];
  for (const ending of layout.endings) {
    if (ending.pageIndex !== pageIndex) continue;
    const hook = 0.7;
    parts.push(`<g data-ending-number="${escapeXml(ending.number)}"><line x1="${number(ending.x1)}" y1="${number(ending.y)}" x2="${number(ending.x2)}" y2="${number(ending.y)}" stroke="${escapeXml(ink)}" stroke-width="${number(ENDING_LINE_WIDTH)}" stroke-linecap="butt"/>`);
    if (ending.hookStart) parts.push(`<line x1="${number(ending.x1)}" y1="${number(ending.y)}" x2="${number(ending.x1)}" y2="${number(ending.y + hook)}" stroke="${escapeXml(ink)}" stroke-width="${number(ENDING_LINE_WIDTH)}" stroke-linecap="butt"/>`);
    if (ending.hookEnd) parts.push(`<line x1="${number(ending.x2)}" y1="${number(ending.y)}" x2="${number(ending.x2)}" y2="${number(ending.y + hook)}" stroke="${escapeXml(ink)}" stroke-width="${number(ENDING_LINE_WIDTH)}" stroke-linecap="butt"/>`);
    parts.push(`<text x="${number(ending.x1 + 0.2)}" y="${number(ending.y - 0.25)}" font-size="1.05" fill="${escapeXml(ink)}">${escapeXml(ending.number)}</text></g>`);
  }
  return parts.join("");
}

function hairpinSvg(layout: LayoutResult, pageIndex: number, ink: string): string {
  const parts: string[] = [];
  for (const hairpin of layout.hairpins) {
    if (hairpin.pageIndex !== pageIndex) continue;
    const topStart = hairpin.y - hairpin.startSpread;
    const topEnd = hairpin.y - hairpin.endSpread;
    const bottomStart = hairpin.y + hairpin.startSpread;
    const bottomEnd = hairpin.y + hairpin.endSpread;
    parts.push(`<g data-hairpin="${escapeXml(hairpin.kind)}" data-source-id="${escapeXml(hairpin.sourceId)}"><line x1="${number(hairpin.x1)}" y1="${number(topStart)}" x2="${number(hairpin.x2)}" y2="${number(topEnd)}" stroke="${escapeXml(ink)}" stroke-width="${number(HAIRPIN_WIDTH)}" stroke-linecap="butt"/><line x1="${number(hairpin.x1)}" y1="${number(bottomStart)}" x2="${number(hairpin.x2)}" y2="${number(bottomEnd)}" stroke="${escapeXml(ink)}" stroke-width="${number(HAIRPIN_WIDTH)}" stroke-linecap="butt"/></g>`);
  }
  return parts.join("");
}

function beamSvg(layout: LayoutResult, pageIndex: number, ink: string): string {
  const parts: string[] = [];
  for (const beam of layout.beams) {
    if (beam.pageIndex !== undefined && beam.pageIndex !== pageIndex) continue;
    const offset = beam.thickness * 1.8;
    const baseAt = (x: number): number => beam.x2 === beam.x1 ? beam.y1 : beam.y1 + (beam.y2 - beam.y1) * ((x - beam.x1) / (beam.x2 - beam.x1));
    // Secondary beams sit between the primary beam and the noteheads, inside the stem.
    const shifted = (y: number, level: number): number => y + (beam.direction === "down" ? -level * offset : level * offset);
    if (beam.segments !== undefined) {
      for (const segment of beam.segments) {
        const y1 = shifted(segment.y1 ?? baseAt(segment.x1), segment.level);
        const y2 = shifted(segment.y2 ?? baseAt(segment.x2), segment.level);
        parts.push(`<line x1="${number(segment.x1)}" y1="${number(y1)}" x2="${number(segment.x2)}" y2="${number(y2)}" stroke="${escapeXml(ink)}" stroke-width="${number(beam.thickness)}" stroke-linecap="butt"/>`);
      }
      continue;
    }
    const count = beam.beamCount ?? 1;
    for (let index = 0; index < count; index += 1) {
      parts.push(`<line x1="${number(beam.x1)}" y1="${number(shifted(beam.y1, index))}" x2="${number(beam.x2)}" y2="${number(shifted(beam.y2, index))}" stroke="${escapeXml(ink)}" stroke-width="${number(beam.thickness)}" stroke-linecap="butt"/>`);
    }
  }
  return parts.join("");
}

function tupletSvg(layout: LayoutResult, pageIndex: number, provider: GlyphProvider, ink: string): string {
  const parts: string[] = [];
  for (const tuplet of layout.tuplets) {
    if (tuplet.pageIndex !== undefined && tuplet.pageIndex !== pageIndex) continue;
    const hook = 0.7;
    if (tuplet.bracket !== false) {
      const end = tuplet.direction === "up" ? tuplet.y + hook : tuplet.y - hook;
      parts.push(`<line x1="${number(tuplet.x1)}" y1="${number(tuplet.y)}" x2="${number(tuplet.x2)}" y2="${number(tuplet.y)}" stroke="${escapeXml(ink)}" stroke-width="${number(TUPLET_BRACKET_WIDTH)}"/>`);
      parts.push(`<line x1="${number(tuplet.x1)}" y1="${number(tuplet.y)}" x2="${number(tuplet.x1)}" y2="${number(end)}" stroke="${escapeXml(ink)}" stroke-width="${number(TUPLET_BRACKET_WIDTH)}"/>`);
      parts.push(`<line x1="${number(tuplet.x2)}" y1="${number(tuplet.y)}" x2="${number(tuplet.x2)}" y2="${number(end)}" stroke="${escapeXml(ink)}" stroke-width="${number(TUPLET_BRACKET_WIDTH)}"/>`);
    }
    const glyphNames = tuplet.glyphNames ?? [];
    const glyphY = tuplet.direction === "up" ? tuplet.y - 0.2 : tuplet.y + 1.3;
    const widths = glyphNames.map((name) => {
      try { return provider.glyph(name).advanceWidth; } catch { return 0; }
    });
    if (glyphNames.length > 0 && widths.every((width) => width > 0)) {
      let x = (tuplet.x1 + tuplet.x2) / 2 - widths.reduce((total, width) => total + width, 0) / 2;
      const body = glyphNames.map((name, index) => {
        const glyph = glyphAt(provider, name, x, glyphY, ink);
        x += widths[index]!;
        return glyph;
      }).join("");
      parts.push(`<g data-tuplet="${escapeXml(String(tuplet.actual))}">${body}</g>`);
    } else {
      const textY = tuplet.direction === "up" ? tuplet.y - 0.35 : tuplet.y + 1.15;
      parts.push(`<text x="${number((tuplet.x1 + tuplet.x2) / 2)}" y="${number(textY)}" font-size="1.3" text-anchor="middle" fill="${escapeXml(ink)}">${escapeXml(String(tuplet.actual))}</text>`);
    }
  }
  return parts.join("");
}

function wavyLinePath(x1: number, y1: number, x2: number, y2: number): string {
  const width = x2 - x1;
  const cycles = Math.max(1, Math.round(Math.abs(width) / 1.1));
  const steps = Math.max(8, cycles * 8);
  const points: string[] = [];
  for (let index = 0; index <= steps; index += 1) {
    const t = index / steps;
    points.push(`${index === 0 ? "M" : "L"} ${number(x1 + width * t)} ${number(y1 + (y2 - y1) * t + Math.sin(t * cycles * Math.PI * 2) * 0.28)}`);
  }
  return points.join(" ");
}

function spanSvg(layout: LayoutResult, pageIndex: number, ink: string): string {
  const parts: string[] = [];
  for (const span of layout.spans) {
    if (span.pageIndex !== undefined && span.pageIndex !== pageIndex) continue;
    if (span.kind === "ottava") {
      if (span.x2 <= span.x1) continue;
      const hook = 0.7;
      const hookDirection = span.text?.endsWith("b") === true ? -1 : 1;
      parts.push(`<g data-span="ottava"><line x1="${number(span.x1)}" y1="${number(span.y1)}" x2="${number(span.x2)}" y2="${number(span.y2)}" stroke="${escapeXml(ink)}" stroke-width="${number(OCTAVE_PEDAL_LINE_WIDTH)}"/>`);
      parts.push(`<line x1="${number(span.x1)}" y1="${number(span.y1)}" x2="${number(span.x1)}" y2="${number(span.y1 + hook * hookDirection)}" stroke="${escapeXml(ink)}" stroke-width="${number(OCTAVE_PEDAL_LINE_WIDTH)}"/>`);
      parts.push(`<line x1="${number(span.x2)}" y1="${number(span.y2)}" x2="${number(span.x2)}" y2="${number(span.y2 + hook * hookDirection)}" stroke="${escapeXml(ink)}" stroke-width="${number(OCTAVE_PEDAL_LINE_WIDTH)}"/>`);
      parts.push(`<text x="${number((span.x1 + span.x2) / 2)}" y="${number(Math.min(span.y1, span.y2) - 0.35)}" font-size="1.2" text-anchor="middle" fill="${escapeXml(ink)}">${escapeXml(span.text ?? "8va")}</text></g>`);
      continue;
    }
    if (span.kind === "pedal") {
      if (span.x2 <= span.x1) continue;
      parts.push(`<g data-span="pedal"><line x1="${number(span.x1)}" y1="${number(span.y1)}" x2="${number(span.x2)}" y2="${number(span.y2)}" stroke="${escapeXml(ink)}" stroke-width="${number(OCTAVE_PEDAL_LINE_WIDTH)}"/>`);
      parts.push(`<text x="${number(span.x1)}" y="${number(span.y1 - 0.3)}" font-size="1.2" fill="${escapeXml(ink)}">Ped.</text>`);
      parts.push(`<text x="${number(span.x2)}" y="${number(span.y2 - 0.3)}" font-size="1.2" text-anchor="end" fill="${escapeXml(ink)}">*</text></g>`);
      continue;
    }
    if (span.kind === "tremolo") {
      if (span.x2 <= span.x1) continue;
      const marks = Math.max(1, Math.min(8, span.marks ?? 3));
      const dx = span.x2 - span.x1;
      const dy = span.y2 - span.y1;
      const length = Math.hypot(dx, dy);
      if (length <= 0.01) continue;
      const ux = dx / length;
      const uy = dy / length;
      const nx = -uy;
      const ny = ux;
      parts.push(`<line data-span="tremolo" x1="${number(span.x1)}" y1="${number(span.y1)}" x2="${number(span.x2)}" y2="${number(span.y2)}" stroke="${escapeXml(ink)}" stroke-width="0.12"/>`);
      for (let index = 0; index < marks; index += 1) {
        const t = (index + 1) / (marks + 1);
        const cx = span.x1 + dx * t;
        const cy = span.y1 + dy * t;
        parts.push(`<line x1="${number(cx - nx * 0.7)}" y1="${number(cy - ny * 0.7)}" x2="${number(cx + nx * 0.7)}" y2="${number(cy + ny * 0.7)}" stroke="${escapeXml(ink)}" stroke-width="0.12"/>`);
      }
      continue;
    }
    if (span.kind === "wavy" || (span.kind === "glissando" && span.lineType === "wavy")) {
      if (span.x2 <= span.x1) continue;
      parts.push(`<path data-span="${span.kind}" d="${wavyLinePath(span.x1, span.y1, span.x2, span.y2)}" fill="none" stroke="${escapeXml(ink)}" stroke-width="0.08"/>`);
      if (span.text !== undefined) {
        parts.push(`<text x="${number((span.x1 + span.x2) / 2)}" y="${number(Math.min(span.y1, span.y2) - 0.4)}" font-size="1.1" text-anchor="middle" fill="${escapeXml(ink)}">${escapeXml(span.text)}</text>`);
      }
      continue;
    }
    if (span.kind === "slide") {
      if (span.x2 <= span.x1) continue;
      parts.push(`<line data-span="slide" x1="${number(span.x1)}" y1="${number(span.y1)}" x2="${number(span.x2)}" y2="${number(span.y2)}" stroke="${escapeXml(ink)}" stroke-width="0.1"/>`);
      if (span.text !== undefined) parts.push(`<text x="${number(span.labelX ?? (span.x1 + span.x2) / 2)}" y="${number(span.labelY ?? Math.min(span.y1, span.y2) - 0.35)}" font-size="1.1" text-anchor="middle" fill="${escapeXml(ink)}">${escapeXml(span.text)}</text>`);
      continue;
    }
    if (span.kind === "hammer-on" || span.kind === "pull-off" || span.kind === "tap") {
      if (span.x2 <= span.x1) continue;
      const label = span.text ?? (span.kind === "hammer-on" ? "H" : span.kind === "pull-off" ? "P" : "T");
      const mid = (span.x1 + span.x2) / 2;
      const below = span.placement === "below";
      const edgeY = below ? Math.max(span.y1, span.y2) + span.height : Math.min(span.y1, span.y2) - span.height;
      parts.push(`<path data-span="${span.kind}" d="M ${number(span.x1)} ${number(span.y1)} Q ${number(mid)} ${number(edgeY)} ${number(span.x2)} ${number(span.y2)}" fill="none" stroke="${escapeXml(ink)}" stroke-width="0.08"/>`);
      parts.push(`<text x="${number(span.labelX ?? mid)}" y="${number(span.labelY ?? (below ? edgeY + 1.0 : edgeY - 0.55))}" font-size="1.1" text-anchor="middle" fill="${escapeXml(ink)}">${escapeXml(label)}</text>`);
      continue;
    }
    if (span.kind === "palm-mute" || span.kind === "let-ring") {
      if (span.x2 <= span.x1) continue;
      parts.push(`<line data-span="${span.kind}" x1="${number(span.x1)}" y1="${number(span.y1)}" x2="${number(span.x2)}" y2="${number(span.y2)}" stroke="${escapeXml(ink)}" stroke-width="0.08" stroke-dasharray="0.35 0.25"/>`);
      const label = span.text ?? (span.kind === "palm-mute" ? "P.M." : "let ring");
      parts.push(`<text x="${number(span.labelX ?? span.x1)}" y="${number(span.labelY ?? (span.placement === "below" ? span.y1 + 1.0 : span.y1 - 0.3))}" font-size="1.1" fill="${escapeXml(ink)}">${escapeXml(label)}</text>`);
      continue;
    }
    if (span.kind === "vibrato") {
      if (span.x2 <= span.x1) continue;
      parts.push(`<path data-span="vibrato" d="${wavyLinePath(span.x1, span.y1, span.x2, span.y2)}" fill="none" stroke="${escapeXml(ink)}" stroke-width="0.08"/>`);
      continue;
    }
    if (span.kind === "glissando") {
      if (span.x2 <= span.x1) continue;
      parts.push(`<line data-span="glissando" x1="${number(span.x1)}" y1="${number(span.y1)}" x2="${number(span.x2)}" y2="${number(span.y2)}" stroke="${escapeXml(ink)}" stroke-width="0.08"/>`);
      if (span.text !== undefined) {
        parts.push(`<text x="${number((span.x1 + span.x2) / 2)}" y="${number(Math.min(span.y1, span.y2) - 0.4)}" font-size="1.1" text-anchor="middle" fill="${escapeXml(ink)}">${escapeXml(span.text)}</text>`);
      }
      continue;
    }
    const mid = (span.x1 + span.x2) / 2;
    const below = span.placement === "below" || span.height < 0;
    const magnitude = Math.abs(span.height);
    const controlY = below ? Math.max(span.y1, span.y2) + magnitude : Math.min(span.y1, span.y2) - magnitude;
    parts.push(`<path data-span="${span.kind}" d="M ${number(span.x1)} ${number(span.y1)} Q ${number(mid)} ${number(controlY)} ${number(span.x2)} ${number(span.y2)}" fill="none" stroke="${escapeXml(ink)}" stroke-width="0.08"/>`);
  }
  return parts.join("");
}

function markSvg(layout: LayoutResult, pageIndex: number, provider: GlyphProvider, ink: string): string {
  const parts: string[] = [];
  for (const mark of layout.marks) {
    if (mark.pageIndex !== undefined && mark.pageIndex !== pageIndex) continue;
    if (mark.shape !== undefined && mark.x2 !== undefined && mark.y2 !== undefined) {
      const mid = (mark.x + mark.x2) / 2;
      const below = mark.placement === "below";
      const controlY = below ? Math.max(mark.y, mark.y2) + 0.45 : Math.min(mark.y, mark.y2) - 0.45;
      parts.push(`<path data-technique="${mark.shape}" data-bend-type="${mark.bendType ?? mark.shape}" d="M ${number(mark.x)} ${number(mark.y)} Q ${number(mid)} ${number(controlY)} ${number(mark.x2)} ${number(mark.y2)}" fill="none" stroke="${escapeXml(ink)}" stroke-width="0.1"/>`);
      if (mark.bendType === "release" || mark.bendType === "pre-bend-release") {
        parts.push(`<path data-technique="${mark.shape}-release" d="M ${number(mark.x2)} ${number(mark.y2)} Q ${number(mid)} ${number(mark.y2)} ${number(mark.x)} ${number(mark.y)}" fill="none" stroke="${escapeXml(ink)}" stroke-width="0.1"/>`);
      }
      const arrow = mark.y2 <= mark.y ? -1 : 1;
      parts.push(`<path d="M ${number(mark.x2)} ${number(mark.y2)} L ${number(mark.x2 - 0.28)} ${number(mark.y2 + arrow * 0.45)} L ${number(mark.x2 + 0.28)} ${number(mark.y2 + arrow * 0.45)} Z" fill="${escapeXml(ink)}"/>`);
      if (mark.value.length > 0) parts.push(`<text x="${number(mark.labelX ?? mark.x2 + 0.25)}" y="${number(mark.labelY ?? (below ? mark.y2 + 1.0 : mark.y2 + 0.35))}" font-size="1.1" fill="${escapeXml(ink)}">${escapeXml(mark.value)}</text>`);
    } else if (mark.glyphName !== undefined) {
      const glyph = glyphAt(provider, mark.glyphName, mark.x, mark.y, ink, mark.glyphScale ?? 1);
      const marker = mark.kind === "articulation"
        ? ` data-articulation="${escapeXml(mark.value)}"`
        : mark.kind === "ornament" ? ` data-ornament="${escapeXml(mark.value)}"`
          : mark.kind === "technique" ? ` data-mark-kind="${mark.kind}"` : "";
      parts.push(marker.length === 0 ? glyph : `<g${marker}>${glyph}</g>`);
    } else parts.push(`<text data-mark-kind="${mark.kind}" x="${number(mark.x)}" y="${number(mark.y)}" font-size="${mark.kind === "fingering" || mark.kind === "technique" ? "1.1" : "1.3"}" fill="${escapeXml(ink)}">${escapeXml(mark.value)}</text>`);
  }
  for (const lyric of layout.lyrics) {
    if (lyric.pageIndex !== undefined && lyric.pageIndex !== pageIndex) continue;
    const suffix = lyric.syllabic === "begin" || lyric.syllabic === "middle" ? "-" : lyric.extend === "start" || lyric.extend === "continue" ? "_" : "";
    parts.push(`<text x="${number(lyric.x)}" y="${number(lyric.y)}" font-size="1.3" text-anchor="middle" fill="${escapeXml(ink)}">${escapeXml(lyric.text + suffix)}</text>`);
  }
  return parts.join("");
}

function pageBody(layout: LayoutResult, pageIndex: number, options: Required<Pick<SvgOptions, "glyphs" | "ink">> & SvgOptions): { svg: string; sourceMap: RenderSourceEntry[] } {
  const ink = options.ink;
  const provider = options.glyphs;
  const events = eventSvg(layout, pageIndex, provider, ink);
  return {
    svg: [
      staffLines(layout, pageIndex, ink),
      partGroupSvg(layout, pageIndex, provider, ink),
      braceSvg(layout, pageIndex, provider, ink),
      measureLines(layout, pageIndex, ink),
      options.measureHitTargets === true ? measureHitSvg(layout, pageIndex) : "",
      multiMeasureRestSvg(layout, pageIndex, ink),
      endingSvg(layout, pageIndex, ink),
      navigationSvg(layout, pageIndex, provider, ink),
      symbolSvg(layout, pageIndex, provider, ink),
      chordSymbolSvg(layout, pageIndex, ink),
      figuredBassSvg(layout, pageIndex, ink),
      hairpinSvg(layout, pageIndex, ink),
      beamSvg(layout, pageIndex, ink),
      tupletSvg(layout, pageIndex, provider, ink),
      spanSvg(layout, pageIndex, ink),
      events.svg,
      markSvg(layout, pageIndex, provider, ink),
    ].join(""),
    sourceMap: events.sourceMap,
  };
}

function pageOf(layout: LayoutResult, pageIndex: number): PageLayout {
  const page = layout.pages[pageIndex];
  if (page === undefined) throw new RangeError(`No layout page ${pageIndex}`);
  return page;
}

function svgRoot(width: number, height: number, scale: number, content: string, title: string | undefined, extra: string): string {
  const titleElement = title === undefined ? "" : `<title>${escapeXml(title)}</title>`;
  const label = escapeXml(title ?? "Music notation");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${number(width)} ${number(height)}" width="${number(width * scale)}" height="${number(height * scale)}" role="img" aria-roledescription="music score" aria-label="${label}" focusable="false"${extra}>${titleElement}${content}</svg>`;
}

export function renderPageSvg(layout: LayoutResult, pageIndex: number, options: SvgOptions): string {
  const page = pageOf(layout, pageIndex);
  const ink = options.ink ?? "#000";
  const background = options.background === undefined ? "" : `<rect x="0" y="0" width="${number(page.width)}" height="${number(page.height)}" fill="${escapeXml(options.background)}"/>`;
  const body = pageBody(layout, pageIndex, { ...options, glyphs: options.glyphs, ink });
  return svgRoot(page.width, page.height, options.scale ?? DEFAULT_SCALE, `${background}${body.svg}`, options.title, ` data-page="${pageIndex}"`);
}

export function renderLayoutDocument(layout: LayoutResult, options: SvgOptions): RenderResult {
  const ink = options.ink ?? "#000";
  let offset = 0;
  const parts: string[] = [];
  const sourceMap: RenderSourceEntry[] = [];
  for (const page of layout.pages) {
    const background = options.background === undefined ? "" : `<rect x="0" y="0" width="${number(page.width)}" height="${number(page.height)}" fill="${escapeXml(options.background)}"/>`;
    const body = pageBody(layout, page.index, { ...options, glyphs: options.glyphs, ink });
    parts.push(`<g data-page="${page.index}" transform="translate(0 ${number(offset)})">${background}${body.svg}</g>`);
    sourceMap.push(...body.sourceMap);
    offset += page.height;
  }
  return {
    svg: svgRoot(layout.pages[0]?.width ?? 0, offset, options.scale ?? DEFAULT_SCALE, parts.join(""), options.title, ""),
    layout,
    sourceMap,
    diagnostics: layout.diagnostics,
    version: layout.version,
  };
}

export function renderLayoutSvg(layout: LayoutResult, options: SvgOptions): string {
  return renderLayoutDocument(layout, options).svg;
}

export function renderScore(score: ScoreDocument, options: SvgOptions): RenderResult {
  const glyphMetrics = (name: string) => {
    const value = options.glyphs.glyph(name);
    return { bBox: value.bBox, advanceWidth: value.advanceWidth, anchors: value.anchors };
  };
  const layout = layoutScore(score, { ...options.layout, glyphs: glyphMetrics });
  const result = renderLayoutDocument(layout, options);
  const timeline = buildPlaybackTimeline(score);
  const midiBySource = new Map<string, number>();
  for (const note of timeline.notes) {
    const key = note.sourceId.replace(/-tone-\d+$/, "");
    if (!midiBySource.has(key)) midiBySource.set(key, note.midiNote);
  }
  return {
    ...result,
    sourceMap: result.sourceMap.map((entry) => {
      const midiNote = midiBySource.get(entry.sourceId);
      return midiNote === undefined ? entry : { ...entry, midiNote };
    }),
  };
}

export function renderSvg(score: ScoreDocument, options: SvgOptions): string {
  return renderScore(score, options).svg;
}

export function renderScoreSvg(score: ScoreDocument, options: SvgOptions): string {
  return renderSvg(score, options);
}

export type { GlyphBBox };

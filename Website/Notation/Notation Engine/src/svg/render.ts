import type { Diagnostic, ScoreDocument } from "../model.js";
import { buildNotationGeometry, type NotationGeometry } from "../geometry/build.js";
import { layoutScore } from "../layout/layout.js";
import type { LaidOutScore, LayoutOptions, SystemLayout } from "../layout/types.js";

export interface RenderOptions extends LayoutOptions {
  readonly textFontFamily?: string;
  readonly pageGap?: number;
}

export interface SvgResult {
  readonly svg: string;
  readonly layout: LaidOutScore;
  readonly diagnostics: readonly Diagnostic[];
}

function number(value: number): string {
  return String(Math.abs(value) < 1e-9 ? 0 : Number(value.toFixed(4)));
}

function escapeText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeAttribute(value: string): string {
  return escapeText(value).replace(/"/g, "&quot;");
}

function systemGeometry(score: ScoreDocument, layout: LaidOutScore, system: SystemLayout): NotationGeometry {
  const byIndex = new Map(layout.measures.filter((measure) => measure.systemIndex === system.index).map((measure) => [measure.measureIndex, measure]));
  const maxIndex = Math.max(...system.measureIndexes);
  const widths = new Array<number>(maxIndex + 1).fill(0);
  const offsets = new Array<number>(maxIndex + 1).fill(0);
  for (const index of system.measureIndexes) {
    widths[index] = byIndex.get(index)!.width;
    offsets[index] = byIndex.get(index)!.x - system.x;
  }
  const staffOffsets = new Map(system.staffPlacements.map((placement) => [`${placement.partId}:${placement.staffNumber}`, system.y + system.height - placement.centerY]));
  return buildNotationGeometry(score, {
    measureIndexes: system.measureIndexes,
    measureWidths: widths,
    measureOffsets: offsets,
    staffOffset: (partId, staffNumber) => staffOffsets.get(`${partId}:${staffNumber}`) ?? 0,
  });
}

function renderGeometry(geometry: NotationGeometry, system: SystemLayout, textFontFamily: string, lyricsOut: string[], readingOrder: { value: number }): string[] {
  const out: string[] = [];
  for (const clef of geometry.clefs) {
    out.push(`<g data-clef="${escapeAttribute(clef.glyphName)}" data-staff="${clef.staffNumber}" transform="translate(${number(clef.x)} ${number(clef.y)})"><path data-glyph="${escapeAttribute(clef.glyphName)}" d="${clef.path}" fill="black"/></g>`);
  }
  for (const note of geometry.notes) {
    const parts: string[] = [];
    parts.push(`<g data-source-id="${escapeAttribute(note.sourceId)}" data-event-id="${escapeAttribute(note.eventId)}" data-reading-order="${readingOrder.value += 1}" role="group" aria-label="Note ${escapeAttribute(note.sourceId)}">`);
    parts.push(`<title>${escapeText(`Note ${note.sourceId}`)}</title>`);
    parts.push(`<path data-glyph="${escapeAttribute(note.notehead.glyphName)}" d="${note.notehead.path}" transform="translate(${number(note.notehead.x)} ${number(note.notehead.y)})" fill="black"/>`);
    if (note.stem !== undefined) parts.push(`<line data-stem="1" x1="${number(note.stem.x)}" y1="${number(note.stem.y1)}" x2="${number(note.stem.x)}" y2="${number(note.stem.y2)}" stroke="black" stroke-width="${number(note.stem.thickness)}"/>`);
    if (note.flag !== undefined) parts.push(`<path data-glyph="${escapeAttribute(note.flag.glyphName)}" d="${note.flag.path}" transform="translate(${number(note.flag.x)} ${number(note.flag.y)})" fill="black"/>`);
    for (const dot of note.dots) parts.push(`<path data-glyph="${escapeAttribute(dot.glyphName)}" d="${dot.path}" transform="translate(${number(dot.x)} ${number(dot.y)})" fill="black"/>`);
    if (note.accidental !== undefined) parts.push(`<path data-glyph="${escapeAttribute(note.accidental.glyphName)}" d="${note.accidental.path}" transform="translate(${number(note.accidental.x)} ${number(note.accidental.y)})" fill="black"/>`);
    for (const ledger of note.ledgerLines) parts.push(`<line data-ledger="1" x1="${number(ledger.x1)}" y1="${number(ledger.y)}" x2="${number(ledger.x2)}" y2="${number(ledger.y)}" stroke="black" stroke-width="${number(ledger.thickness)}"/>`);
    parts.push("</g>");
    out.push(parts.join(""));
  }
  for (const rest of geometry.rests) {
    out.push(`<g data-source-id="${escapeAttribute(rest.sourceId)}" data-event-id="${escapeAttribute(rest.eventId)}" data-reading-order="${readingOrder.value += 1}" role="group" aria-label="Rest ${escapeAttribute(rest.sourceId)}"><title>${escapeText(`Rest ${rest.sourceId}`)}</title><path data-glyph="${escapeAttribute(rest.glyphName)}" d="${rest.path}" transform="translate(${number(rest.x)} ${number(rest.y)})" fill="black"/></g>`);
  }
  for (const beam of geometry.beams) {
    out.push(`<line data-beam="${beam.beamIndex}" x1="${number(beam.x1)}" y1="${number(beam.y1)}" x2="${number(beam.x2)}" y2="${number(beam.y2)}" stroke="black" stroke-width="${number(beam.thickness)}"/>`);
  }
  for (const tie of geometry.ties) {
    out.push(`<path data-curve="${tie.kind}" d="M${number(tie.x1)} ${number(tie.y1)} Q${number(tie.controlX)} ${number(tie.controlY)} ${number(tie.x2)} ${number(tie.y2)}" fill="none" stroke="black" stroke-width="${number(tie.thickness)}"/>`);
  }
  for (const mark of geometry.marks) {
    out.push(`<g data-mark="${escapeAttribute(mark.glyphName)}" transform="translate(${number(mark.x)} ${number(mark.y)})"><path data-glyph="${escapeAttribute(mark.glyphName)}" d="${mark.path}" fill="black"/></g>`);
  }
  for (const lyric of geometry.lyrics) {
    const pageX = system.x + lyric.x;
    const pageY = system.y + system.height - lyric.baselineY;
    lyricsOut.push(`<text x="${number(pageX)}" y="${number(pageY)}" font-family="${escapeAttribute(textFontFamily)}" font-size="2" data-text-fallback="true" data-verse="${lyric.verse}">${escapeText(lyric.text)}</text>`);
  }
  return out;
}

export function renderSvg(score: ScoreDocument, options?: RenderOptions): SvgResult {
  const layout = layoutScore(score, options);
  const diagnostics: Diagnostic[] = [...layout.diagnostics];
  const pageGap = options?.pageGap ?? 8;
  const textFontFamily = options?.textFontFamily ?? "serif";
  const totalHeight = layout.pages.length === 0 ? 0 : layout.pages.length * (layout.pages[0]!.height + pageGap) - pageGap;
  const body: string[] = [];
  const readingOrder = { value: 0 };
  for (const page of layout.pages) {
    const pageOffset = page.index * (page.height + pageGap);
    body.push(`<g data-page="${page.index + 1}" transform="translate(0 ${number(pageOffset)})">`);
    body.push(`<rect data-page-frame="1" x="0" y="0" width="${number(page.width)}" height="${number(page.height)}" fill="white" stroke="black" stroke-width="0.1"/>`);
    for (const system of page.systems) {
      const geometry = systemGeometry(score, layout, system);
      diagnostics.push(...geometry.diagnostics);
      const lyrics: string[] = [];
      const content = renderGeometry(geometry, system, textFontFamily, lyrics, readingOrder);
      body.push(`<g data-system="${system.index + 1}" transform="translate(${number(system.x)} ${number(system.y + system.height)}) scale(1,-1)">`);
      for (const placement of system.staffPlacements) {
        const center = system.y + system.height - placement.centerY;
        for (const line of [2, 1, 0, -1, -2]) {
          body.push(`<line data-staff="${placement.staffNumber}" x1="0" y1="${number(center + line)}" x2="${number(system.width)}" y2="${number(center + line)}" stroke="black" stroke-width="0.13"/>`);
        }
      }
      body.push(...content);
      body.push("</g>");
      body.push(...lyrics);
    }
    body.push("</g>");
  }
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${number(layout.pages[0]?.width ?? 0)} ${number(totalHeight)}" width="${number(layout.pages[0]?.width ?? 0)}" height="${number(totalHeight)}" role="img" aria-label="${escapeAttribute(score.title ?? score.id)}" focusable="false">`,
    `<title>${escapeText(score.title ?? score.id)}</title>`,
    `<desc>${escapeText(`Notation score with ${layout.pages.length} page(s) and ${layout.systems.length} system(s).`)}</desc>`,
    ...body,
    "</svg>",
  ].join("");
  return { svg, layout, diagnostics };
}

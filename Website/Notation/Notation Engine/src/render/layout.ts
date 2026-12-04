import type { Diagnostic } from "../diagnostics.js";
import type { MeasureGeometry, ScoreGeometry } from "../geometry/engraver.js";
import type { Rect } from "../geometry/primitives.js";
import type { LayoutMeasure, LayoutMode, ScoreLayout } from "../layout/layout.js";
import type { SlurGeometry, TieGeometry } from "../geometry/marks.js";
import type { SvgRenderOptions } from "./svg.js";
import { renderScoreSvg } from "./svg.js";

export interface ScoreLayoutSvgPage {
  readonly pageIndex: number;
  readonly width: number;
  readonly height: number;
  readonly svg: string;
}

export interface ScoreLayoutSvgResult {
  readonly mode: LayoutMode;
  readonly pages: readonly ScoreLayoutSvgPage[];
  readonly diagnostics: readonly Diagnostic[];
}

interface MeasurePlacement extends LayoutMeasure {
  readonly pageIndex: number;
  readonly systemIndex: number;
  readonly dx: number;
  readonly dy: number;
}

/**
 * Render the geometry at the positions assigned by layoutScore. Page mode
 * returns one page-sized SVG per layout page; continuous mode returns the
 * continuous layout as one SVG.
 */
export function renderScoreLayoutSvg(
  geometry: ScoreGeometry,
  layout: ScoreLayout,
  options: SvgRenderOptions = {},
): ScoreLayoutSvgResult {
  const placements = collectPlacements(geometry, layout);
  const eventPlacements = collectEventPlacements(geometry, placements);
  const diagnostics: Diagnostic[] = [];
  const reportedSpans = new Set<string>();
  const pages: ScoreLayoutSvgPage[] = [];

  for (const page of layout.pages) {
    const pagePlacements = new Map<string, MeasurePlacement>();
    for (const system of page.systems) {
      for (const staff of system.staves) {
        for (const measure of staff.measures) {
          const placement = placements.get(placementKey(measure.staffId, measure.sourceId));
          if (placement !== undefined) pagePlacements.set(placementKey(measure.staffId, measure.sourceId), placement);
        }
      }
    }

    const staves = geometry.staves.map((staff) => {
      const measures = staff.measures.flatMap((measure) => {
        const placement = pagePlacements.get(placementKey(staff.staffId, measure.sourceId));
        if (placement === undefined) return [];

        const moved = translateCoordinates(measure, placement.dx, placement.dy);
        const ties = relocateSpans(measure.ties, placement, eventPlacements, diagnostics, reportedSpans);
        const slurs = relocateSpans(measure.slurs, placement, eventPlacements, diagnostics, reportedSpans);
        return [{ ...moved, ties, slurs }];
      });
      return {
        ...staff,
        measures,
        bounds: measures.length > 0 ? unionBounds(measures.map((measure) => measure.bounds)) : { x: 0, y: 0, width: 0, height: 0 },
      };
    });

    const pageGeometry: ScoreGeometry = {
      kind: "score-geometry",
      bounds: { x: 0, y: 0, width: page.width, height: page.height },
      staves,
    };
    const pageTitle = layout.mode === "page" ? `${options.title ?? "M Sharing notation score"}, page ${page.pageIndex + 1}` : options.title;
    const rendered = renderScoreSvg(pageGeometry, {
      ...options,
      ...(pageTitle === undefined ? {} : { title: pageTitle }),
      width: page.width,
      height: page.height,
      padding: options.padding ?? 0,
    });
    diagnostics.push(...rendered.diagnostics);
    pages.push({ pageIndex: page.pageIndex, width: page.width, height: page.height, svg: rendered.svg });
  }

  return { mode: layout.mode, pages, diagnostics };
}

function collectPlacements(geometry: ScoreGeometry, layout: ScoreLayout): Map<string, MeasurePlacement> {
  const sourceMeasures = new Map<string, MeasureGeometry>();
  for (const staff of geometry.staves) {
    for (const measure of staff.measures) sourceMeasures.set(placementKey(staff.staffId, measure.sourceId), measure);
  }

  const placements = new Map<string, MeasurePlacement>();
  for (const system of layout.systems) {
    for (const staff of system.staves) {
      for (const measure of staff.measures) {
        const source = sourceMeasures.get(placementKey(staff.staffId, measure.sourceId));
        if (source === undefined) continue;
        placements.set(placementKey(staff.staffId, measure.sourceId), {
          ...measure,
          pageIndex: system.pageIndex,
          systemIndex: system.systemIndex,
          dx: measure.bounds.x - source.bounds.x,
          dy: measure.bounds.y - source.bounds.y,
        });
      }
    }
  }
  return placements;
}

function collectEventPlacements(
  geometry: ScoreGeometry,
  placements: ReadonlyMap<string, MeasurePlacement>,
): Map<string, MeasurePlacement> {
  const result = new Map<string, MeasurePlacement>();
  for (const staff of geometry.staves) {
    for (const measure of staff.measures) {
      const placement = placements.get(placementKey(staff.staffId, measure.sourceId));
      if (placement === undefined) continue;
      for (const voice of measure.voices) {
        for (const anchor of voice.anchors) result.set(anchor.eventId, placement);
      }
    }
  }
  return result;
}

function relocateSpans<T extends TieGeometry | SlurGeometry>(
  spans: readonly T[],
  fallback: MeasurePlacement,
  eventPlacements: ReadonlyMap<string, MeasurePlacement>,
  diagnostics: Diagnostic[],
  reportedSpans: Set<string>,
): T[] {
  const result: T[] = [];
  for (const span of spans) {
    const from = eventPlacements.get(span.fromEventId);
    const to = eventPlacements.get(span.toEventId);
    if (from !== undefined && to !== undefined && (from.pageIndex !== to.pageIndex || from.systemIndex !== to.systemIndex)) {
      const key = `${span.kind}:${span.sourceId}`;
      if (!reportedSpans.has(key)) {
        reportedSpans.add(key);
        diagnostics.push({
          severity: "warning",
          code: "LAYOUT_SPAN_CROSSES_SYSTEM",
          message: `${span.kind} ${span.sourceId} crosses a system or page break and was omitted from this layout render`,
        });
      }
      continue;
    }
    result.push(translateSpan(span, fallback, from ?? fallback, to ?? fallback));
  }
  return result;
}

function translateSpan<T extends TieGeometry | SlurGeometry>(
  span: T,
  fallback: MeasurePlacement,
  from: MeasurePlacement,
  to: MeasurePlacement,
): T {
  const moved = translateCoordinates(span, fallback.dx, fallback.dy);
  const fromDx = from.dx - fallback.dx;
  const fromDy = from.dy - fallback.dy;
  const toDx = to.dx - fallback.dx;
  const toDy = to.dy - fallback.dy;
  const midDx = (fromDx + toDx) / 2;
  const midDy = (fromDy + toDy) / 2;
  const deltas = "control" in span
    ? [{ dx: 0, dy: 0 }, { dx: fromDx, dy: fromDy }, { dx: midDx, dy: midDy }, { dx: toDx, dy: toDy }]
    : [{ dx: 0, dy: 0 }, { dx: fromDx, dy: fromDy }, { dx: toDx, dy: toDy }];
  const minDx = Math.min(...deltas.map(({ dx }) => dx));
  const maxDx = Math.max(...deltas.map(({ dx }) => dx));
  const minDy = Math.min(...deltas.map(({ dy }) => dy));
  const maxDy = Math.max(...deltas.map(({ dy }) => dy));
  const bounds = {
    ...moved.bounds,
    x: moved.bounds.x + minDx,
    y: moved.bounds.y + minDy,
    width: moved.bounds.width + maxDx - minDx,
    height: moved.bounds.height + maxDy - minDy,
  };
  const start = translatePoint(moved.start, fromDx, fromDy);
  const end = translatePoint(moved.end, toDx, toDy);
  if ("control" in span) {
    const movedSlur = moved as SlurGeometry;
    return { ...movedSlur, start, control: translatePoint(movedSlur.control, midDx, midDy), end, bounds } as T;
  }
  return { ...moved, start, end, bounds } as T;
}

function translateCoordinates<T>(value: T, dx: number, dy: number, parentKey = ""): T {
  if (Array.isArray(value)) {
    return value.map((item) => translateCoordinates(item, dx, dy, parentKey)) as T;
  }
  if (value === null || typeof value !== "object") {
    if (typeof value === "number" && parentKey === "lineY") return (value + dy) as T;
    return value;
  }

  const result: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    if (key === "x" && typeof child === "number") result[key] = child + dx;
    else if ((key === "y" || key === "top" || key === "bottom") && typeof child === "number") result[key] = child + dy;
    else result[key] = translateCoordinates(child, dx, dy, key);
  }
  return result as T;
}

function translatePoint(point: { readonly x: number; readonly y: number }, dx: number, dy: number): { readonly x: number; readonly y: number } {
  return { x: point.x + dx, y: point.y + dy };
}

function placementKey(staffId: string, sourceId: string): string {
  return `${staffId}\u0000${sourceId}`;
}

function unionBounds(rects: readonly Rect[]): Rect {
  if (rects.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  const left = Math.min(...rects.map((rect) => rect.x));
  const top = Math.min(...rects.map((rect) => rect.y));
  const right = Math.max(...rects.map((rect) => rect.x + rect.width));
  const bottom = Math.max(...rects.map((rect) => rect.y + rect.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

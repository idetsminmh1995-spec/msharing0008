import type { Diagnostic } from "../diagnostics.js";
import type { ScoreGeometry, StaffLayoutGeometry } from "../geometry/engraver.js";
import type { Rect } from "../geometry/primitives.js";

export type LayoutMode = "continuous" | "page";

export interface LayoutOptions {
  readonly mode?: LayoutMode;
  readonly justify?: boolean;
  readonly systemWidth?: number;
  readonly pageWidth?: number;
  readonly pageHeight?: number;
  readonly marginX?: number;
  readonly marginY?: number;
  readonly staffGap?: number;
  readonly systemGap?: number;
  readonly measureGap?: number;
}

export interface LayoutMeasure {
  readonly sourceId: string;
  readonly staffId: string;
  readonly measureIndex: number;
  readonly bounds: Rect;
}

export interface LayoutStaff {
  readonly staffId: string;
  readonly measures: readonly LayoutMeasure[];
  readonly bounds: Rect;
}

export interface LayoutSystem {
  readonly systemIndex: number;
  readonly pageIndex: number;
  readonly measureStart: number;
  readonly measureEnd: number;
  readonly bounds: Rect;
  readonly staves: readonly LayoutStaff[];
}

export interface LayoutPage {
  readonly pageIndex: number;
  readonly width: number;
  readonly height: number;
  readonly bounds: Rect;
  readonly systems: readonly LayoutSystem[];
}

export interface ScoreLayout {
  readonly kind: "score-layout";
  readonly mode: LayoutMode;
  readonly bounds: Rect;
  readonly systems: readonly LayoutSystem[];
  readonly pages: readonly LayoutPage[];
}

export interface ScoreLayoutResult {
  readonly layout: ScoreLayout;
  readonly diagnostics: readonly Diagnostic[];
}

const DEFAULT_OPTIONS: Required<LayoutOptions> = {
  mode: "continuous",
  justify: false,
  systemWidth: 720,
  pageWidth: 800,
  pageHeight: 1000,
  marginX: 40,
  marginY: 40,
  staffGap: 42,
  systemGap: 64,
  measureGap: 8,
};

export function layoutScore(geometry: ScoreGeometry, options: LayoutOptions = {}): ScoreLayoutResult {
  const resolved = { ...DEFAULT_OPTIONS, ...options };
  const diagnostics: Diagnostic[] = [];
  const measureCount = Math.max(0, ...geometry.staves.map((staff) => staff.measures.length));
  const expectedCount = geometry.staves[0]?.measures.length ?? 0;

  for (const staff of geometry.staves) {
    if (staff.measures.length !== expectedCount) {
      diagnostics.push({
        severity: "warning",
        code: "LAYOUT_MEASURE_COUNT_MISMATCH",
        message: `Staff ${staff.staffId} has ${staff.measures.length} measures; expected ${expectedCount}`,
      });
    }
  }

  const columnWidths = measureColumns(geometry.staves, measureCount, resolved.measureGap);
  const systems: LayoutSystem[] = [];
  let measureStart = 0;
  let systemIndex = 0;
  while (measureStart < measureCount) {
    const measureEnd = chooseSystemEnd(columnWidths, measureStart, resolved.systemWidth);
    const system = makeSystem(
      geometry.staves,
      columnWidths,
      measureStart,
      measureEnd,
      systemIndex,
      0,
      resolved,
    );
    systems.push(system);
    if (measureEnd <= measureStart) break;
    measureStart = measureEnd;
    systemIndex += 1;
  }

  const paged = paginateSystems(systems, resolved, diagnostics);
  const pages = paged.pages;
  const positionedSystems = paged.systems;
  const bounds = pages.length > 0
    ? unionBounds(pages.map((page) => page.bounds))
    : { x: 0, y: 0, width: 0, height: 0 };

  return {
    layout: {
      kind: "score-layout",
      mode: resolved.mode,
      bounds,
      systems: positionedSystems,
      pages,
    },
    diagnostics,
  };
}

function measureColumns(staves: readonly StaffLayoutGeometry[], count: number, gap: number): number[] {
  return Array.from({ length: count }, (_, index) => {
    const width = Math.max(1, ...staves.map((staff) => staff.measures[index]?.bounds.width ?? 1));
    return width + (index === count - 1 ? 0 : gap);
  });
}

function chooseSystemEnd(columns: readonly number[], start: number, availableWidth: number): number {
  let width = 0;
  let end = start;
  while (end < columns.length) {
    const next = columns[end] ?? 0;
    if (end > start && width + next > availableWidth) break;
    width += next;
    end += 1;
  }
  return end;
}

function makeSystem(
  staves: readonly StaffLayoutGeometry[],
  columns: readonly number[],
  start: number,
  end: number,
  systemIndex: number,
  pageIndex: number,
  options: Required<LayoutOptions>,
): LayoutSystem {
  const contentWidth = columns.slice(start, end).reduce((sum, value) => sum + value, 0) - (end > start ? options.measureGap : 0);
  const width = Math.max(0, contentWidth);
  const staffHeight = Math.max(1, ...staves.map((staff) => staff.bounds.height));
  const height = staffHeight * Math.max(1, staves.length) + options.staffGap * Math.max(0, staves.length - 1);
  const originX = options.marginX;
  const originY = options.marginY;
  const layoutStaves = staves.map((staff, staffIndex) => {
    let x = originX;
    const y = originY + staffIndex * (staffHeight + options.staffGap);
    const measures = staff.measures.slice(start, end).map((measure, offset) => {
      const columnWidth = columns[start + offset] ?? measure.bounds.width;
      const bounds = { x, y, width: columnWidth - (offset === end - start - 1 ? 0 : options.measureGap), height: measure.bounds.height };
      x += columnWidth;
      return { sourceId: measure.sourceId, staffId: staff.staffId, measureIndex: start + offset, bounds };
    });
    return { staffId: staff.staffId, measures, bounds: { x: originX, y, width, height: staff.bounds.height } };
  });
  return {
    systemIndex,
    pageIndex,
    measureStart: start,
    measureEnd: end,
    bounds: { x: originX, y: originY, width, height },
    staves: layoutStaves,
  };
}

function paginateSystems(
  systems: readonly LayoutSystem[],
  options: Required<LayoutOptions>,
  diagnostics: Diagnostic[],
): { readonly systems: readonly LayoutSystem[]; readonly pages: readonly LayoutPage[] } {
  if (systems.length === 0) return { systems: [], pages: [] };
  const usableHeight = Math.max(1, options.pageHeight - options.marginY * 2);
  const usableWidth = Math.max(1, options.pageWidth - options.marginX * 2);
  const positioned: LayoutSystem[] = [];
  const pageBuckets: LayoutSystem[][] = [];
  let pageIndex = 0;
  let pageY = options.marginY;
  let pageSystems: LayoutSystem[] = [];

  if (options.systemGap < 0) {
    diagnostics.push({
      severity: "warning",
      code: "LAYOUT_SYSTEM_COLLISION",
      message: "Negative system gap can make adjacent systems overlap",
    });
  }

  for (const system of systems) {
    if (options.mode === "page" && system.bounds.width > usableWidth) {
      diagnostics.push({
        severity: "warning",
        code: "LAYOUT_SYSTEM_EXCEEDS_PAGE_WIDTH",
        message: `System ${system.systemIndex} is wider than the page's usable width`,
      });
    }
    const systemHeight = system.bounds.height;
    const needsBreak = options.mode === "page" && pageSystems.length > 0 && pageY + systemHeight > options.pageHeight - options.marginY;
    if (needsBreak) {
      pageBuckets.push(pageSystems);
      pageIndex += 1;
      pageY = options.marginY;
      pageSystems = [];
    }
    if (options.mode === "page" && systemHeight > usableHeight) {
      diagnostics.push({
        severity: "warning",
        code: "LAYOUT_SYSTEM_EXCEEDS_PAGE",
        message: `System ${system.systemIndex} is taller than the page's usable height`,
      });
    }
    const translated = translateSystem(system, pageIndex, pageY);
    positioned.push(translated);
    pageSystems.push(translated);
    pageY += systemHeight + options.systemGap;
  }
  if (pageSystems.length > 0) pageBuckets.push(pageSystems);

  if (options.mode === "continuous") {
    const all = positioned;
    const bounds = unionBounds(all.map((system) => system.bounds));
    return {
      systems: all,
      pages: [{ pageIndex: 0, width: Math.max(options.pageWidth, bounds.width + options.marginX * 2), height: bounds.height + options.marginY * 2, bounds, systems: all }],
    };
  }

  const pages = pageBuckets.map((pageSystems, index) => {
    const pageSystemsWithJustification = options.justify
      ? pageSystems.map((system) => justifySystem(system, options.marginX, usableWidth))
      : pageSystems;
    const content = unionBounds(pageSystemsWithJustification.map((system) => system.bounds));
    const bounds = { x: 0, y: 0, width: options.pageWidth, height: options.pageHeight };
    return { pageIndex: index, width: options.pageWidth, height: options.pageHeight, bounds, systems: pageSystemsWithJustification, content };
  }).map(({ content: _content, ...page }) => page);
  return { systems: pages.flatMap((page) => page.systems), pages };
}

function translateSystem(system: LayoutSystem, pageIndex: number, y: number): LayoutSystem {
  const dy = y - system.bounds.y;
  const translateRect = (rect: Rect): Rect => ({ ...rect, y: rect.y + dy });
  return {
    ...system,
    pageIndex,
    bounds: translateRect(system.bounds),
    staves: system.staves.map((staff) => ({
      ...staff,
      bounds: translateRect(staff.bounds),
      measures: staff.measures.map((measure) => ({ ...measure, bounds: translateRect(measure.bounds) })),
    })),
  };
}

function justifySystem(system: LayoutSystem, originX: number, targetWidth: number): LayoutSystem {
  if (system.bounds.width <= 0 || Math.abs(system.bounds.width - targetWidth) < 0.000001) return system;
  const scale = targetWidth / system.bounds.width;
  const scaleRect = (rect: Rect): Rect => ({
    ...rect,
    x: originX + (rect.x - system.bounds.x) * scale,
    width: rect.width * scale,
  });
  return {
    ...system,
    bounds: { ...system.bounds, x: originX, width: targetWidth },
    staves: system.staves.map((staff) => ({
      ...staff,
      bounds: scaleRect(staff.bounds),
      measures: staff.measures.map((measure) => ({ ...measure, bounds: scaleRect(measure.bounds) })),
    })),
  };
}

function unionBounds(rects: readonly Rect[]): Rect {
  if (rects.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  const left = Math.min(...rects.map((rect) => rect.x));
  const top = Math.min(...rects.map((rect) => rect.y));
  const right = Math.max(...rects.map((rect) => rect.x + rect.width));
  const bottom = Math.max(...rects.map((rect) => rect.y + rect.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

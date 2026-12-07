import type { Diagnostic, Measure, ScoreDocument, ScoreEvent } from "../model.js";
import { fractionToNumber } from "../fraction.js";
import type {
  LaidOutScore,
  LayoutOptions,
  MeasureLayout,
  PageLayout,
  StaffPlacement,
  SystemLayout,
} from "./types.js";

const DEFAULTS = {
  pageWidth: 80,
  pageHeight: 110,
  margin: 5,
  staffHeight: 4,
  staffGap: 6,
  systemGap: 8,
  measureGap: 2,
  minMeasureWidth: 6,
  justify: true,
} as const;

function eventWidth(event: ScoreEvent): number {
  const duration = fractionToNumber(event.duration) * 4;
  const marks = event.kind === "rest" ? 0 : (event.articulations?.length ?? 0) + (event.ornaments?.length ?? 0);
  return 1.5 + duration * 1.2 + marks * 0.5;
}

function measureWidth(measure: Measure, minimum: number): number {
  const voiceWidths = measure.voices.map((voice) => voice.events.reduce((sum, event) => sum + eventWidth(event), 0) + 2);
  const directionWidth = (measure.directions?.length ?? 0) * 2;
  return Math.max(minimum, ...voiceWidths, 4 + directionWidth);
}

interface PendingSystem {
  readonly measureIndexes: number[];
  readonly widths: number[];
}

function staffCount(score: ScoreDocument): number {
  return score.parts.reduce((sum, part) => sum + part.staves.length, 0);
}

export function layoutScore(score: ScoreDocument, options?: LayoutOptions): LaidOutScore {
  const pageWidth = options?.pageWidth ?? DEFAULTS.pageWidth;
  const pageHeight = options?.pageHeight ?? DEFAULTS.pageHeight;
  const margin = options?.margin ?? DEFAULTS.margin;
  const staffHeight = options?.staffHeight ?? DEFAULTS.staffHeight;
  const staffGap = options?.staffGap ?? DEFAULTS.staffGap;
  const systemGap = options?.systemGap ?? DEFAULTS.systemGap;
  const measureGap = options?.measureGap ?? DEFAULTS.measureGap;
  const minimum = options?.minMeasureWidth ?? DEFAULTS.minMeasureWidth;
  const justify = options?.justify ?? DEFAULTS.justify;
  const diagnostics: Diagnostic[] = [];
  const reference = score.parts[0]?.staves[0];
  const measureCount = reference?.measures.length ?? 0;
  if (measureCount === 0) {
    return { score, pages: [], systems: [], measures: [], diagnostics: [{ code: "EMPTY_SCORE", severity: "warning", message: "The score has no measures to lay out", path: "score" }] };
  }
  for (const part of score.parts) {
    for (const staff of part.staves) {
      if (staff.measures.length !== measureCount) {
        diagnostics.push({ code: "MEASURE_COUNT_MISMATCH", severity: "warning", message: `Staff ${staff.id} has ${staff.measures.length} measures, expected ${measureCount}`, path: staff.id });
      }
    }
  }
  const availableWidth = pageWidth - margin * 2;
  const availableHeight = pageHeight - margin * 2;
  const systemsRaw: PendingSystem[] = [];
  let current: PendingSystem = { measureIndexes: [], widths: [] };
  for (let measureIndex = 0; measureIndex < measureCount; measureIndex += 1) {
    const measure = reference!.measures[measureIndex]!;
    let width = measureWidth(measure, minimum);
    if (width > availableWidth) {
      diagnostics.push({ code: "MEASURE_OVERFLOW", severity: "warning", message: `Measure ${measureIndex + 1} is wider than the usable page`, path: measure.id });
      width = availableWidth;
    }
    const currentWidth = current.widths.reduce((sum, value) => sum + value, 0) + Math.max(0, current.widths.length - 1) * measureGap;
    if (current.widths.length > 0 && currentWidth + measureGap + width > availableWidth) {
      systemsRaw.push(current);
      current = { measureIndexes: [], widths: [] };
    }
    current.measureIndexes.push(measureIndex);
    current.widths.push(width);
  }
  if (current.measureIndexes.length > 0) systemsRaw.push(current);

  const count = staffCount(score);
  const systemHeight = count * staffHeight + Math.max(0, count - 1) * staffGap;
  const systems: SystemLayout[] = [];
  const pages: PageLayout[] = [];
  const measureLayouts: MeasureLayout[] = [];
  let pageSystems: SystemLayout[] = [];
  let usedHeight = 0;
  let pageIndex = 0;

  const finishPage = (): void => {
    if (pageSystems.length === 0) return;
    pages.push({ index: pageIndex, width: pageWidth, height: pageHeight, margin, systems: pageSystems });
    pageSystems = [];
    usedHeight = 0;
    pageIndex += 1;
  };

  for (let systemIndex = 0; systemIndex < systemsRaw.length; systemIndex += 1) {
    const raw = systemsRaw[systemIndex]!;
    if (systemHeight > availableHeight) diagnostics.push({ code: "SYSTEM_OVERFLOW", severity: "warning", message: `System ${systemIndex + 1} is taller than the usable page`, path: `system[${systemIndex}]` });
    if (pageSystems.length > 0 && usedHeight + systemGap + systemHeight > availableHeight) finishPage();
    const systemY = margin + usedHeight + (pageSystems.length > 0 ? systemGap : 0);
    const totalWidth = raw.widths.reduce((sum, value) => sum + value, 0) + Math.max(0, raw.widths.length - 1) * measureGap;
    const widths = [...raw.widths];
    const gaps = new Array<number>(Math.max(0, widths.length - 1)).fill(measureGap);
    if (justify) {
      if (widths.length === 1) widths[0] = availableWidth;
      else {
        const extra = availableWidth - totalWidth;
        if (extra > 0) gaps.fill(measureGap + extra / gaps.length);
      }
    }
    const measureOffsets: number[] = [];
    let x = margin;
    for (let index = 0; index < widths.length; index += 1) {
      measureOffsets.push(x);
      x += widths[index]! + (gaps[index] ?? 0);
    }
    const placements: StaffPlacement[] = [];
    let staffIndex = 0;
    for (const part of score.parts) {
      for (const staff of part.staves) {
        placements.push({ partId: part.id, staffNumber: staff.number, centerY: systemY + staffHeight / 2 + staffIndex * (staffHeight + staffGap) });
        staffIndex += 1;
      }
    }
    const system: SystemLayout = {
      index: systemIndex,
      pageIndex,
      measureIndexes: raw.measureIndexes,
      x: margin,
      y: systemY,
      width: justify ? availableWidth : totalWidth,
      height: systemHeight,
      staffPlacements: placements,
    };
    systems.push(system);
    pageSystems.push(system);
    usedHeight += (pageSystems.length > 1 ? systemGap : 0) + systemHeight;
    if (systemY + systemHeight > pageHeight - margin) diagnostics.push({ code: "PAGE_OVERFLOW", severity: "warning", message: `System ${systemIndex + 1} extends past the page margin`, path: `system[${systemIndex}]` });
    // Attach measure coordinates after the system is known.
    for (let index = 0; index < raw.measureIndexes.length; index += 1) {
      const measureIndex = raw.measureIndexes[index]!;
      const measureLayout: MeasureLayout = {
        measureIndex,
        pageIndex,
        systemIndex,
        x: measureOffsets[index]!,
        y: systemY,
        width: widths[index]!,
        height: systemHeight,
      };
      measureLayouts.push(measureLayout);
    }
  }
  finishPage();
  return { score, pages, systems, measures: measureLayouts, diagnostics };
}


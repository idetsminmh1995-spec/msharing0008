import type { Diagnostic } from "../diagnostics.js";
import type { Measure, Part, ScoreDocument } from "../document/model.js";

export interface NavigationTraversalOptions {
  readonly maxSteps?: number;
  readonly startAt?: "beginning" | "segno";
}

export interface NavigationVisit {
  readonly measureId: string;
  readonly measureNumber: number;
  readonly iteration: number;
}

export interface NavigationTarget {
  readonly kind: "segno" | "coda";
  readonly directionId: string;
  readonly measureId: string;
  readonly measureNumber: number;
}

export interface PartNavigationTraversal {
  readonly partId: string;
  readonly staffId: string;
  readonly visits: readonly NavigationVisit[];
  readonly targets: readonly NavigationTarget[];
  readonly diagnostics: readonly Diagnostic[];
}

export interface NavigationTraversalResult {
  readonly parts: readonly PartNavigationTraversal[];
  readonly diagnostics: readonly Diagnostic[];
}

/**
 * Resolve the bounded, deterministic navigation subset owned by the engine.
 * Repeat/ending traversal is modeled; segno/coda are resolved as named targets.
 * MusicXML playback controls such as dalsegno/tocoda/fine remain outside this API.
 */
export function traverseScore(document: ScoreDocument, options: NavigationTraversalOptions = {}): NavigationTraversalResult {
  const parts = document.parts.map((part) => traversePart(part, options));
  return { parts, diagnostics: parts.flatMap(({ diagnostics }) => diagnostics) };
}

function traversePart(part: Part, options: NavigationTraversalOptions): PartNavigationTraversal {
  const staff = part.staves[0];
  if (staff === undefined) {
    const diagnostic = { severity: "error" as const, code: "NAVIGATION_PART_WITHOUT_STAFF", message: `Part ${part.id} has no staff for navigation traversal` };
    return { partId: part.id, staffId: "", visits: [], targets: [], diagnostics: [diagnostic] };
  }
  const measures = staff.measures;
  const targets = measures.flatMap((measure) => (measure.directions ?? [])
    .filter((direction): direction is typeof direction & { kind: "navigation"; value: "segno" | "coda" } => direction.kind === "navigation" && (direction.value === "segno" || direction.value === "coda"))
    .map((direction) => ({ kind: direction.value, directionId: direction.id, measureId: measure.id, measureNumber: measure.number })));
  const diagnostics: Diagnostic[] = [];
  if (measures.length === 0) return { partId: part.id, staffId: staff.id, visits: [], targets, diagnostics };

  let index = 0;
  if (options.startAt === "segno") {
    const segno = targets.find(({ kind }) => kind === "segno");
    if (segno === undefined) diagnostics.push({ severity: "warning", code: "NAVIGATION_SEGNO_TARGET_NOT_FOUND", message: `Part ${part.id} requested segno start but has no segno target` });
    else index = measures.findIndex(({ id }) => id === segno.measureId);
  }

  const visits: NavigationVisit[] = [];
  const repeatStart = new Map<number, number>();
  let iteration = 1;
  let steps = 0;
  const maxSteps = options.maxSteps ?? Math.max(32, measures.length * 8);
  while (index >= 0 && index < measures.length && steps < maxSteps) {
    const measure = measures[index];
    if (measure === undefined) break;
    const ending = endingAt(measure, "start");
    if (ending !== undefined && iteration > endingNumber(ending.number)) {
      const closingIndex = findEndingClose(measures, index, ending.number);
      if (closingIndex >= index) {
        index = closingIndex + 1;
        continue;
      }
      diagnostics.push({ severity: "error", code: "NAVIGATION_ENDING_TARGET_NOT_FOUND", message: `Part ${part.id} ending ${ending.number} has no closing boundary` });
      break;
    }

    visits.push({ measureId: measure.id, measureNumber: measure.number, iteration });
    steps += 1;
    const backward = (measure.barlines ?? []).find(({ repeat }) => repeat?.direction === "backward")?.repeat;
    if (backward !== undefined) {
      const startIndex = findRepeatStart(measures, index);
      if (startIndex < 0) {
        diagnostics.push({ severity: "error", code: "NAVIGATION_REPEAT_WITHOUT_START", message: `Part ${part.id} has a backward repeat without a forward repeat start` });
        break;
      }
      const times = backward.times ?? 2;
      const completed = repeatStart.get(startIndex) ?? 1;
      if (completed < times) {
        const nextIteration = completed + 1;
        repeatStart.set(startIndex, nextIteration);
        iteration = nextIteration;
        index = startIndex;
        continue;
      }
    }
    index += 1;
  }
  if (steps >= maxSteps && index < measures.length) diagnostics.push({ severity: "error", code: "NAVIGATION_STEP_LIMIT", message: `Part ${part.id} navigation exceeded the bounded step limit of ${maxSteps}` });
  return { partId: part.id, staffId: staff.id, visits, targets, diagnostics };
}

function endingAt(measure: Measure, type: "start" | "stop" | "discontinue"): { readonly number: string } | undefined {
  return (measure.barlines ?? []).find((barline) => barline.ending?.type === type)?.ending;
}

function endingNumber(value: string): number {
  const parsed = Number.parseInt(value.split(/[,\s]+/u)[0] ?? "", 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

function findEndingClose(measures: readonly Measure[], start: number, number: string): number {
  for (let index = start; index < measures.length; index += 1) {
    const measure = measures[index];
    if (measure === undefined) continue;
    const ending = endingAt(measure, "stop") ?? endingAt(measure, "discontinue");
    if (ending?.number === number) return index;
  }
  return -1;
}

function findRepeatStart(measures: readonly Measure[], end: number): number {
  for (let index = end; index >= 0; index -= 1) {
    const measure = measures[index];
    if (measure !== undefined && (measure.barlines ?? []).some(({ repeat }) => repeat?.direction === "forward")) return index;
  }
  return -1;
}

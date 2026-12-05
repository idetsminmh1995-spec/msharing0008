import type { Diagnostic } from "../diagnostics.js";
import type { Measure, NavigationControl, Part, ScoreDocument } from "../document/model.js";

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
  readonly targetId?: string;
  readonly directionId: string;
  readonly measureId: string;
  readonly measureNumber: number;
}

export interface StaffNavigationTraversal {
  readonly staffId: string;
  readonly visits: readonly NavigationVisit[];
  readonly targets: readonly NavigationTarget[];
  readonly diagnostics: readonly Diagnostic[];
}

export interface PartNavigationTraversal {
  readonly partId: string;
  readonly staffId: string;
  readonly visits: readonly NavigationVisit[];
  readonly targets: readonly NavigationTarget[];
  readonly diagnostics: readonly Diagnostic[];
  readonly staffTraversals?: readonly StaffNavigationTraversal[];
}

export interface NavigationTraversalResult {
  readonly parts: readonly PartNavigationTraversal[];
  readonly diagnostics: readonly Diagnostic[];
}

export interface PlaybackVisit extends NavigationVisit {
  readonly sequence: number;
  readonly partId: string;
  readonly staffId: string;
}

export interface StaffPlaybackPlan {
  readonly staffId: string;
  readonly visits: readonly PlaybackVisit[];
  readonly reconciled: boolean;
  readonly diagnostics: readonly Diagnostic[];
}

export interface PartPlaybackPlan {
  readonly partId: string;
  readonly visits: readonly PlaybackVisit[];
  readonly staffPlans: readonly StaffPlaybackPlan[];
  readonly diagnostics: readonly Diagnostic[];
}

export interface PlaybackPlanResult {
  readonly parts: readonly PartPlaybackPlan[];
  readonly diagnostics: readonly Diagnostic[];
}

/** Resolve bounded, deterministic repeat, ending, and playback-navigation semantics per part. */
export function traverseScore(document: ScoreDocument, options: NavigationTraversalOptions = {}): NavigationTraversalResult {
  const parts = document.parts.map((part) => traversePart(part, options));
  const diagnostics = parts.flatMap(({ diagnostics }) => diagnostics);
  const reference = parts[0]?.visits.map(({ measureNumber, iteration }) => `${measureNumber}:${iteration}`).join(",");
  if (reference !== undefined && parts.slice(1).some(({ visits }) => visits.map(({ measureNumber, iteration }) => `${measureNumber}:${iteration}`).join(",") !== reference)) {
    diagnostics.push({ severity: "warning", code: "NAVIGATION_PARTS_OUT_OF_SYNC", message: "Parts produce different measure/iteration traversal sequences; synchronized playback requires matching navigation structure" });
  }
  return { parts, diagnostics };
}

/**
 * Build a deterministic navigation plan for a host playback scheduler.
 *
 * The engine does not schedule audio. The first staff of each part remains the
 * canonical path; secondary staves are projected onto that path so a multi-
 * staff part cannot play different visits on different staves.
 */
export function buildPlaybackPlan(document: ScoreDocument, options: NavigationTraversalOptions = {}): PlaybackPlanResult {
  const traversal = traverseScore(document, options);
  const parts = document.parts.map((part, partIndex) => {
    const source = traversal.parts[partIndex];
    if (source === undefined) return { partId: part.id, visits: [], staffPlans: [], diagnostics: [] };
    const canonicalVisits = source.visits.map((visit, sequence) => ({ ...visit, sequence, partId: part.id, staffId: source.staffId }));
    const staffTraversals = source.staffTraversals ?? [{ staffId: source.staffId, visits: source.visits, targets: source.targets, diagnostics: [] }];
    const staffPlans = part.staves.map((staff, staffIndex) => {
      const staffTraversal = staffTraversals[staffIndex] ?? staffTraversals[0];
      if (staffTraversal === undefined) return { staffId: staff.id, visits: [], reconciled: false, diagnostics: [] };
      const samePath = visitSignature(staffTraversal.visits) === visitSignature(source.visits);
      const reconciliation = samePath
        ? { visits: staffTraversal.visits.map((visit, sequence) => ({ ...visit, sequence, partId: part.id, staffId: staff.id })), diagnostics: [] as Diagnostic[] }
        : reconcileStaffVisits(part.id, staff, canonicalVisits, staffTraversal.visits);
      return { staffId: staff.id, visits: reconciliation.visits, reconciled: !samePath, diagnostics: reconciliation.diagnostics };
    });
    const diagnostics = source.diagnostics.concat(staffPlans.flatMap(({ diagnostics: staffDiagnostics }) => staffDiagnostics)).concat(staffPlans.some(({ reconciled }) => reconciled) ? [{
      severity: "warning" as const,
      code: "NAVIGATION_STAVES_RECONCILED",
      message: `Part ${part.id} secondary staff navigation was reconciled to the canonical primary-staff path`,
    }] : []);
    return { partId: part.id, visits: canonicalVisits, staffPlans, diagnostics };
  });
  return { parts, diagnostics: parts.flatMap(({ diagnostics }) => diagnostics) };
}

function reconcileStaffVisits(
  partId: string,
  staff: Part["staves"][number],
  canonicalVisits: readonly PlaybackVisit[],
  staffVisits: readonly NavigationVisit[],
): { readonly visits: readonly PlaybackVisit[]; readonly diagnostics: readonly Diagnostic[] } {
  const occurrences = new Map<number, number>();
  const sourceByNumber = new Map<number, NavigationVisit[]>();
  const diagnostics: Diagnostic[] = [];
  for (const visit of staffVisits) {
    const values = sourceByNumber.get(visit.measureNumber) ?? [];
    values.push(visit);
    sourceByNumber.set(visit.measureNumber, values);
  }
  const visits = canonicalVisits.map((canonical, sequence) => {
    const occurrence = occurrences.get(canonical.measureNumber) ?? 0;
    occurrences.set(canonical.measureNumber, occurrence + 1);
    const matching = sourceByNumber.get(canonical.measureNumber)?.[occurrence];
    const fallback = staff.measures[canonical.measureNumber - 1];
    if (matching === undefined && fallback === undefined) diagnostics.push({
      severity: "error",
      code: "NAVIGATION_STAFF_MEASURE_NOT_FOUND",
      message: `Part ${partId} staff ${staff.id} cannot reconcile canonical measure ${canonical.measureNumber}`,
    });
    return {
      ...canonical,
      sequence,
      staffId: staff.id,
      measureId: matching?.measureId ?? fallback?.id ?? canonical.measureId,
    };
  });
  return { visits, diagnostics };
}

function traversePart(part: Part, options: NavigationTraversalOptions): PartNavigationTraversal {
  const staff = part.staves[0];
  if (staff === undefined) {
    const diagnostic = { severity: "error" as const, code: "NAVIGATION_PART_WITHOUT_STAFF", message: `Part ${part.id} has no staff for navigation traversal` };
    return { partId: part.id, staffId: "", visits: [], targets: [], diagnostics: [diagnostic] };
  }
  const staffTraversals = part.staves.map((candidate) => traverseStaff(part, candidate, options));
  const primary = staffTraversals[0]!;
  const diagnostics = [...new Map(staffTraversals.flatMap(({ diagnostics: staffDiagnostics }) => staffDiagnostics).map((diagnostic) => [
    `${diagnostic.severity}:${diagnostic.code}:${diagnostic.message}`,
    diagnostic,
  ])).values()];
  const primarySignature = visitSignature(primary.visits);
  for (const other of staffTraversals.slice(1)) {
    if (visitSignature(other.visits) !== primarySignature) diagnostics.push({
      severity: "warning",
      code: "NAVIGATION_STAVES_OUT_OF_SYNC",
      message: `Part ${part.id} staves ${primary.staffId} and ${other.staffId} produce different measure/iteration traversal sequences`,
    });
  }
  return {
    partId: part.id,
    staffId: primary.staffId,
    visits: primary.visits,
    targets: primary.targets,
    diagnostics,
    ...(staffTraversals.length > 1 ? { staffTraversals } : {}),
  };
}

function traverseStaff(part: Part, staff: Part["staves"][number], options: NavigationTraversalOptions): StaffNavigationTraversal {
  const measures = staff.measures;
  const targets = measures.flatMap((measure) => (measure.directions ?? [])
    .filter((direction): direction is typeof direction & { kind: "navigation"; value: "segno" | "coda" } => direction.kind === "navigation" && (direction.value === "segno" || direction.value === "coda"))
    .map((direction) => ({ kind: direction.value, ...(direction.targetId === undefined ? {} : { targetId: direction.targetId }), directionId: direction.id, measureId: measure.id, measureNumber: measure.number })));
  const diagnostics: Diagnostic[] = [];
  if (measures.length === 0) return { staffId: staff.id, visits: [], targets, diagnostics };

  let index = 0;
  if (options.startAt === "segno") {
    const segno = targets.find(({ kind }) => kind === "segno");
    if (segno === undefined) diagnostics.push({ severity: "warning", code: "NAVIGATION_SEGNO_TARGET_NOT_FOUND", message: `Part ${part.id} requested segno start but has no segno target` });
    else index = measures.findIndex(({ id }) => id === segno.measureId);
  }

  const visits: NavigationVisit[] = [];
  const repeatStart = new Map<number, number>();
  const usedJumpControls = new Set<string>();
  let iteration = 1;
  let steps = 0;
  let navigationJumped = false;
  let codaTaken = false;
  let stoppedAtFine = false;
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
    const controls = measure.navigationControls ?? [];

    if (navigationJumped && controls.some(({ kind }) => kind === "fine")) {
      stoppedAtFine = true;
      break;
    }

    if (navigationJumped && !codaTaken) {
      const toCoda = controls.find(({ kind }) => kind === "to-coda");
      if (toCoda !== undefined) {
        const target = resolveTarget(targets, "coda", toCoda.targetId);
        if (target === undefined) diagnostics.push({ severity: "warning", code: "NAVIGATION_CODA_TARGET_NOT_FOUND", message: `Part ${part.id} requested coda target ${toCoda.targetId ?? "(first)"} but none matched` });
        else {
          index = measures.findIndex(({ id }) => id === target.measureId);
          codaTaken = true;
          continue;
        }
      }
    }

    const jumpControls = controls.filter(({ kind }) => kind === "da-capo" || kind === "dal-segno");
    if (jumpControls.length > 1) diagnostics.push({ severity: "warning", code: "MULTIPLE_NAVIGATION_JUMPS", message: `Part ${part.id} has multiple D.C./D.S. controls in measure ${measure.number}; only the first is used` });
    const control = jumpControls.find((candidate) => !usedJumpControls.has(controlKey(index, candidate)));
    if (control !== undefined) {
      usedJumpControls.add(controlKey(index, control));
      let destination = 0;
      let validTarget = true;
      if (control.kind === "dal-segno") {
        const target = resolveTarget(targets, "segno", control.targetId);
        if (target === undefined) {
          diagnostics.push({ severity: "warning", code: "NAVIGATION_SEGNO_TARGET_NOT_FOUND", message: `Part ${part.id} requested segno target ${control.targetId ?? "(first)"} but none matched` });
          validTarget = false;
        } else destination = measures.findIndex(({ id }) => id === target.measureId);
      }
      if (validTarget) {
        navigationJumped = true;
        codaTaken = false;
        repeatStart.clear();
        iteration = 1;
        index = destination;
        continue;
      }
    }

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
  if (steps >= maxSteps && index < measures.length && !stoppedAtFine) diagnostics.push({ severity: "error", code: "NAVIGATION_STEP_LIMIT", message: `Part ${part.id} navigation exceeded the bounded step limit of ${maxSteps}` });
  return { staffId: staff.id, visits, targets, diagnostics };
}

function visitSignature(visits: readonly NavigationVisit[]): string {
  return visits.map(({ measureNumber, iteration }) => `${measureNumber}:${iteration}`).join(",");
}

function resolveTarget(targets: readonly NavigationTarget[], kind: NavigationTarget["kind"], targetId: string | undefined): NavigationTarget | undefined {
  return targets.find((target) => target.kind === kind && (targetId === undefined || target.targetId === targetId));
}

function controlKey(index: number, control: NavigationControl): string {
  return `${index}:${control.kind}:${control.targetId ?? ""}`;
}

function endingAt(measure: Measure, type: "start" | "stop" | "discontinue"): { readonly number: string } | undefined {
  return (measure.barlines ?? []).find((barline) => barline.ending?.type === type)?.ending;
}

function endingNumber(value: string): number {
  const parsed = Number.parseInt(value.split(/[ ,]+/u)[0] ?? "", 10);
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

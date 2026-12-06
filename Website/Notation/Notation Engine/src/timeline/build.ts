import {
  addFractions,
  compareFractions,
  fraction,
  fractionToNumber,
  subtractFractions,
  ZERO,
  type Fraction,
} from "../fraction.js";
import type {
  Barline,
  ChordEvent,
  Diagnostic,
  Direction,
  DynamicMark,
  GraceNote,
  Measure,
  NavigationControl,
  NoteEvent,
  Part,
  ScoreDocument,
  Staff,
  Tempo,
  Tie,
  TimeSignature,
  UnpitchedEvent,
  Voice,
} from "../model.js";
import type { Pitch } from "../pitch.js";
import { validateScore } from "../validate.js";
import {
  TIMELINE_VERSION,
  type BuildTimelineOptions,
  type PlaybackTimeline,
  type TempoMapPoint,
  type TimelineEvent,
  type TimelineMarks,
} from "./types.js";

interface MeasureInfo {
  readonly index: number;
  readonly number: string;
  readonly length: Fraction;
  readonly startPosition: Fraction;
  readonly tempoAtStart?: Tempo;
  readonly tempoDirections: readonly Direction[];
  readonly navigation: readonly NavigationControl[];
  readonly repeatForward?: { readonly location: Barline["location"]; readonly times: number };
  readonly repeatBackward?: { readonly location: Barline["location"]; readonly times: number };
  readonly endings: readonly { readonly number: string; readonly type: "start" | "stop" | "discontinue"; readonly location: Barline["location"] }[];
}

interface RepeatRange {
  readonly start: number;
  readonly end: number;
  readonly times: number;
}

interface Segment {
  readonly sourceId: string;
  readonly eventId: string;
  readonly partId: string;
  readonly staffNumber: number;
  readonly voiceNumber: number;
  readonly offset: Fraction;
  readonly duration: Fraction;
  readonly pitch?: Pitch;
  readonly soundingPitch?: Pitch;
  readonly instrumentId?: string;
  readonly tie?: Tie;
  readonly grace?: boolean;
  readonly graceDuration?: Fraction;
  readonly marks: TimelineMarks;
}

interface Point {
  readonly offset: Fraction;
  readonly kind: "tempo" | "event";
  readonly order: number;
  readonly direction?: Direction;
  readonly segment?: Segment;
}

interface PendingTie {
  readonly event: TimelineEvent;
  readonly index: number;
}

const BEAT_UNITS = new Set([1, 2, 4, 8, 16, 32, 64, 128]);
const DEFAULT_MAX_MEASURE_VISITS = 10_000;
const DEFAULT_MAX_JUMPS = 1_000;

function diagnostic(code: string, message: string, path?: string, severity: Diagnostic["severity"] = "error"): Diagnostic {
  return { code, severity, message, ...(path === undefined ? {} : { path }) };
}

function roundSeconds(value: number): number {
  return Math.round(value * 1e9) / 1e9;
}

function tempoSecondsPerWhole(tempo: Tempo): number {
  const dots = tempo.dots ?? 0;
  const dotFactor = 2 - 1 / 2 ** dots;
  return (tempo.beatUnit / dotFactor) * (60 / tempo.beatsPerMinute);
}

function sameTempo(left: Tempo | undefined, right: Tempo | undefined): boolean {
  if (left === undefined || right === undefined) return left === right;
  return left.beatsPerMinute === right.beatsPerMinute && left.beatUnit === right.beatUnit && (left.dots ?? 0) === (right.dots ?? 0);
}

function tempoFromDirection(direction: Direction): Tempo | undefined {
  const beatsPerMinute = Number(direction.value);
  if (!Number.isFinite(beatsPerMinute) || beatsPerMinute <= 0) return undefined;
  const beatUnit = direction.beatUnit ?? 4;
  if (!BEAT_UNITS.has(beatUnit)) return undefined;
  return { beatsPerMinute, beatUnit, ...(direction.beatUnitDots === undefined ? {} : { dots: direction.beatUnitDots }) };
}

function marksOf(event: NoteEvent | ChordEvent | UnpitchedEvent): TimelineMarks {
  return {
    dynamics: event.dynamics ?? [],
    articulations: event.articulations ?? [],
    ornaments: event.ornaments ?? [],
  };
}

function graceDurationOf(grace: GraceNote | undefined): Fraction {
  const candidate = grace?.makeTime ?? grace?.stealTimePrevious ?? grace?.stealTimeFollowing;
  if (candidate !== undefined && candidate.numerator > 0 && candidate.denominator > 0) return candidate;
  return fraction(1, 16);
}

function endingNumbers(value: string): readonly string[] {
  return value.split(",").map((part) => part.trim()).filter((part) => part.length > 0);
}

class TimelineBuilder {
  private readonly score: ScoreDocument;
  private readonly maxMeasureVisits: number;
  private readonly maxJumps: number;
  private readonly defaultTempo: Tempo;
  private readonly diagnostics: Diagnostic[] = [];
  private readonly events: TimelineEvent[] = [];
  private readonly tempoMap: TempoMapPoint[] = [];
  private readonly pendingTies = new Map<string, PendingTie>();
  private readonly missingMeasureWarned = new Set<string>();
  private measureInfos: MeasureInfo[] = [];
  private repeatRanges: RepeatRange[] = [];
  private readonly repeatByEnd = new Map<number, RepeatRange>();
  private readonly endingByMeasure = new Map<number, string>();
  private readonly endingEndByNumber = new Map<string, number>();
  private readonly segnoByTarget = new Map<string, number>();
  private readonly codaByTarget = new Map<string, number>();
  private dacapo: number | undefined;
  private dalsegno: { readonly index: number; readonly targetId?: string } | undefined;
  private tocoda: { readonly index: number; readonly targetId?: string } | undefined;
  private fine: number | undefined;
  private currentTime = 0;
  private currentTempo: Tempo;
  private currentSecondsPerWhole: number;
  private repeatPasses = new Map<number, number>();
  private completedPass = 1;

  constructor(score: ScoreDocument, options: BuildTimelineOptions | undefined) {
    this.score = score;
    this.maxMeasureVisits = options?.maxMeasureVisits ?? DEFAULT_MAX_MEASURE_VISITS;
    this.maxJumps = options?.maxJumps ?? DEFAULT_MAX_JUMPS;
    const requestedTempo = options?.defaultTempo;
    if (requestedTempo !== undefined && Number.isFinite(requestedTempo.beatsPerMinute) && requestedTempo.beatsPerMinute > 0 && BEAT_UNITS.has(requestedTempo.beatUnit)) {
      this.defaultTempo = requestedTempo;
    } else {
      this.defaultTempo = { beatsPerMinute: 120, beatUnit: 4 };
      if (requestedTempo !== undefined) this.diagnostics.push(diagnostic("INVALID_DEFAULT_TEMPO", "The default tempo is invalid; 120 quarter-note BPM is used", undefined, "warning"));
    }
    this.currentTempo = this.defaultTempo;
    this.currentSecondsPerWhole = tempoSecondsPerWhole(this.defaultTempo);
  }

  build(): PlaybackTimeline {
    const validation = validateScore(this.score);
    this.diagnostics.push(...validation);
    if (validation.some((entry) => entry.severity === "error")) {
      return { timelineVersion: TIMELINE_VERSION, events: [], tempoMap: [], totalDuration: 0, diagnostics: this.diagnostics };
    }
    this.measureInfos = this.buildMeasureInfos();
    if (this.measureInfos.length === 0) {
      this.diagnostics.push(diagnostic("EMPTY_SCORE", "The score has no measures to play"));
      return { timelineVersion: TIMELINE_VERSION, events: [], tempoMap: [], totalDuration: 0, diagnostics: this.diagnostics };
    }
    this.buildRepeats();
    this.buildEndings();
    this.buildNavigation();
    const hasExplicitTempo = this.measureInfos.some((info) => info.tempoAtStart !== undefined || info.tempoDirections.length > 0);
    const initialTempo = this.measureInfos[0]?.tempoAtStart ?? this.defaultTempo;
    this.currentTempo = initialTempo;
    this.currentSecondsPerWhole = tempoSecondsPerWhole(initialTempo);
    this.tempoMap.push({ scorePosition: ZERO, time: 0, beatsPerMinute: initialTempo.beatsPerMinute, beatUnit: initialTempo.beatUnit, ...(initialTempo.dots === undefined ? {} : { dots: initialTempo.dots }) });
    if (!hasExplicitTempo) this.diagnostics.push(diagnostic("DEFAULT_TEMPO", "No tempo is written; 120 quarter-note BPM is used", undefined, "warning"));
    this.traverse();
    return {
      timelineVersion: TIMELINE_VERSION,
      events: this.events,
      tempoMap: this.tempoMap,
      totalDuration: roundSeconds(this.currentTime),
      diagnostics: this.diagnostics,
    };
  }

  private buildMeasureInfos(): MeasureInfo[] {
    const firstPart = this.score.parts[0];
    const firstStaff = firstPart?.staves[0];
    if (firstPart === undefined || firstStaff === undefined || firstStaff.measures.length === 0) return [];
    let currentTime: TimeSignature = { beats: 4, beatUnit: 4 };
    let currentTempo: Tempo | undefined;
    let position = ZERO;
    const infos: MeasureInfo[] = [];
    for (const [index, measure] of firstStaff.measures.entries()) {
      if (measure.attributes?.time !== undefined) currentTime = measure.attributes.time;
      if (measure.attributes?.tempo !== undefined) currentTempo = measure.attributes.tempo;
      let length = measure.length;
      if (length === undefined || length.numerator <= 0 || length.denominator <= 0) length = fraction(currentTime.beats, currentTime.beatUnit);
      const barlines = measure.barlines ?? [];
      const repeatForwardBarline = barlines.find((barline) => barline.repeat?.direction === "forward");
      const repeatBackwardBarline = barlines.find((barline) => barline.repeat?.direction === "backward");
      const endings = barlines.flatMap((barline) => barline.ending === undefined ? [] : [{ number: barline.ending.number, type: barline.ending.type, location: barline.location }]);
      infos.push({
        index,
        number: measure.number,
        length,
        startPosition: position,
        ...(currentTempo === undefined ? {} : { tempoAtStart: currentTempo }),
        tempoDirections: (measure.directions ?? []).filter((direction) => direction.kind === "tempo"),
        navigation: measure.navigation ?? [],
        ...(repeatForwardBarline === undefined ? {} : { repeatForward: { location: repeatForwardBarline.location, times: Math.max(1, repeatForwardBarline.repeat?.times ?? 2) } }),
        ...(repeatBackwardBarline === undefined ? {} : { repeatBackward: { location: repeatBackwardBarline.location, times: Math.max(1, repeatBackwardBarline.repeat?.times ?? 2) } }),
        endings,
      });
      position = addFractions(position, length);
    }
    return infos;
  }

  private buildRepeats(): void {
    let pendingForward: { readonly start: number; readonly times: number } | undefined;
    for (const info of this.measureInfos) {
      if (info.repeatForward !== undefined) {
        const start = info.repeatForward.location === "right" ? info.index + 1 : info.index;
        if (pendingForward !== undefined) this.diagnostics.push(diagnostic("NESTED_REPEAT_NOT_SUPPORTED", "Nested repeats are not represented; the outer repeat is used", `measures[${info.index}]`, "warning"));
        else pendingForward = { start, times: info.repeatForward.times };
      }
      if (info.repeatBackward !== undefined) {
        const end = info.repeatBackward.location === "left" ? info.index - 1 : info.index;
        if (pendingForward === undefined) {
          this.diagnostics.push(diagnostic("REPEAT_WITHOUT_START", "A backward repeat has no forward repeat", `measures[${info.index}]`));
        } else if (end < pendingForward.start) {
          this.diagnostics.push(diagnostic("INVALID_REPEAT_RANGE", "A repeat end is before its start", `measures[${info.index}]`));
        } else {
          const range: RepeatRange = { start: pendingForward.start, end, times: pendingForward.times };
          this.repeatRanges.push(range);
          if (this.repeatByEnd.has(end)) this.diagnostics.push(diagnostic("DUPLICATE_REPEAT_END", "Two repeats end at the same measure", `measures[${end}]`, "warning"));
          else this.repeatByEnd.set(end, range);
        }
        pendingForward = undefined;
      }
    }
    if (pendingForward !== undefined) this.diagnostics.push(diagnostic("REPEAT_WITHOUT_END", "A forward repeat has no backward repeat"));
    this.repeatRanges.sort((left, right) => left.start - right.start);
  }

  private buildEndings(): void {
    const starts = new Map<string, number>();
    const ends = new Map<string, number>();
    for (const info of this.measureInfos) {
      for (const ending of info.endings) {
        if (ending.type === "start") {
          const start = ending.location === "right" ? info.index + 1 : info.index;
          if (starts.has(ending.number)) this.diagnostics.push(diagnostic("ENDING_START_DUPLICATE", `Ending ${ending.number} starts twice`, `measures[${info.index}]`, "warning"));
          else starts.set(ending.number, start);
        } else {
          const end = ending.location === "left" ? info.index - 1 : info.index;
          if (ends.has(ending.number)) this.diagnostics.push(diagnostic("ENDING_STOP_DUPLICATE", `Ending ${ending.number} stops twice`, `measures[${info.index}]`, "warning"));
          else ends.set(ending.number, end);
        }
      }
    }
    for (const [number, start] of starts) {
      const end = ends.get(number);
      if (end === undefined) {
        this.diagnostics.push(diagnostic("ENDING_WITHOUT_STOP", `Ending ${number} has no stop`));
        continue;
      }
      if (end < start) {
        this.diagnostics.push(diagnostic("INVALID_ENDING_RANGE", `Ending ${number} ends before it starts`));
        continue;
      }
      this.endingEndByNumber.set(number, end);
      for (let index = start; index <= end; index += 1) {
        const existing = this.endingByMeasure.get(index);
        if (existing !== undefined && existing !== number) this.diagnostics.push(diagnostic("ENDING_OVERLAP", `Endings ${existing} and ${number} overlap at measure ${index}`, `measures[${index}]`, "warning"));
        else this.endingByMeasure.set(index, number);
      }
    }
    for (const number of ends.keys()) {
      if (!starts.has(number)) this.diagnostics.push(diagnostic("ENDING_WITHOUT_START", `Ending ${number} has no start`));
    }
  }

  private buildNavigation(): void {
    for (const info of this.measureInfos) {
      for (const direction of info.navigation.length === 0 ? [] : []) void direction;
      for (const direction of (this.score.parts[0]?.staves[0]?.measures[info.index]?.directions ?? [])) {
        if (direction.kind !== "navigation") continue;
        const target = direction.targetId ?? "default";
        if (direction.value === "segno") {
          if (this.segnoByTarget.has(target)) this.diagnostics.push(diagnostic("DUPLICATE_NAVIGATION_TARGET", `Segno target ${target} is declared twice`, `measures[${info.index}]`, "warning"));
          else this.segnoByTarget.set(target, info.index);
        } else if (direction.value === "coda") {
          if (this.codaByTarget.has(target)) this.diagnostics.push(diagnostic("DUPLICATE_NAVIGATION_TARGET", `Coda target ${target} is declared twice`, `measures[${info.index}]`, "warning"));
          else this.codaByTarget.set(target, info.index);
        }
      }
      for (const control of info.navigation) {
        if (control.kind === "da-capo") {
          if (this.dacapo === undefined) this.dacapo = info.index;
          else this.diagnostics.push(diagnostic("DUPLICATE_NAVIGATION_CONTROL", "D.C. is declared more than once", `measures[${info.index}]`, "warning"));
        } else if (control.kind === "dal-segno") {
          if (this.dalsegno === undefined) this.dalsegno = { index: info.index, ...(control.targetId === undefined ? {} : { targetId: control.targetId }) };
          else this.diagnostics.push(diagnostic("DUPLICATE_NAVIGATION_CONTROL", "D.S. is declared more than once", `measures[${info.index}]`, "warning"));
        } else if (control.kind === "to-coda") {
          if (this.tocoda === undefined) this.tocoda = { index: info.index, ...(control.targetId === undefined ? {} : { targetId: control.targetId }) };
          else this.diagnostics.push(diagnostic("DUPLICATE_NAVIGATION_CONTROL", "To Coda is declared more than once", `measures[${info.index}]`, "warning"));
        } else if (control.kind === "fine") {
          if (this.fine === undefined) this.fine = info.index;
          else this.diagnostics.push(diagnostic("DUPLICATE_NAVIGATION_CONTROL", "Fine is declared more than once", `measures[${info.index}]`, "warning"));
        }
      }
    }
  }

  private findTarget(map: Map<string, number>, targetId: string | undefined): number | undefined {
    if (targetId !== undefined) return map.get(targetId);
    return map.get("default") ?? [...map.values()][0];
  }

  private passForMeasure(index: number): number {
    const ranges = this.repeatRanges.filter((range) => index >= range.start && index <= range.end).sort((left, right) => right.start - left.start);
    const range = ranges[0];
    return range === undefined ? this.completedPass : this.repeatPasses.get(range.start) ?? 1;
  }

  private traverse(): void {
    let index = 0;
    let visited = 0;
    let jumps = 0;
    let navigationIteration = 1;
    let jumpedToSegno = false;
    let jumpedToCapo = false;
    let jumpedToCoda = false;
    let fineWarned = false;
    let codaWarned = false;
    let repeatedWarned = false;
    let stopped = false;
    while (index < this.measureInfos.length && !stopped) {
      visited += 1;
      if (visited > this.maxMeasureVisits) {
        this.diagnostics.push(diagnostic("NAVIGATION_LIMIT_EXCEEDED", `Traversal exceeded ${this.maxMeasureVisits} measure visits`));
        break;
      }
      const info = this.measureInfos[index]!;
      const pass = this.passForMeasure(index);
      const ending = this.endingByMeasure.get(index);
      if (ending !== undefined && !endingNumbers(ending).includes(String(pass))) {
        const end = this.endingEndByNumber.get(ending) ?? index;
        this.completeRepeatsInRange(index, end);
        this.clearPendingTies("ending skip");
        index = end + 1;
        continue;
      }
      const iteration = navigationIteration === 1 ? pass : navigationIteration + pass - 1;
      this.renderMeasure(info, index, iteration);
      const repeat = this.repeatByEnd.get(index);
      if (repeat !== undefined) {
        const repeatPass = this.repeatPasses.get(repeat.start) ?? 1;
        if (repeatPass < repeat.times) {
          if (jumps >= this.maxJumps) {
            this.diagnostics.push(diagnostic("NAVIGATION_LIMIT_EXCEEDED", `Traversal exceeded ${this.maxJumps} jumps`));
            break;
          }
          jumps += 1;
          this.repeatPasses.set(repeat.start, repeatPass + 1);
          this.clearPendingTies("repeat");
          index = repeat.start;
          continue;
        }
        this.completedPass = repeat.times;
        this.repeatPasses.delete(repeat.start);
      }
      const tocoda = info.navigation.find((control) => control.kind === "to-coda");
      if (tocoda !== undefined) {
        if ((jumpedToSegno || jumpedToCapo) && !jumpedToCoda) {
          const target = this.findTarget(this.codaByTarget, tocoda.targetId);
          if (target === undefined) {
            this.diagnostics.push(diagnostic("MISSING_NAVIGATION_TARGET", `Coda target ${tocoda.targetId ?? "default"} is not declared`, `measures[${index}]`));
          } else {
            if (jumps >= this.maxJumps) {
              this.diagnostics.push(diagnostic("NAVIGATION_LIMIT_EXCEEDED", `Traversal exceeded ${this.maxJumps} jumps`));
              break;
            }
            jumps += 1;
            jumpedToCoda = true;
            navigationIteration += 1;
            this.clearPendingTies("coda jump");
            index = target;
            continue;
          }
        } else if (!jumpedToSegno && !jumpedToCapo && !codaWarned) {
          this.diagnostics.push(diagnostic("TO_CODA_BEFORE_NAVIGATION", "To Coda is ignored before D.C. or D.S.", `measures[${index}]`, "warning"));
          codaWarned = true;
        }
      }
      const dalsegno = info.navigation.find((control) => control.kind === "dal-segno");
      if (dalsegno !== undefined) {
        if (!jumpedToSegno) {
          const target = this.findTarget(this.segnoByTarget, dalsegno.targetId);
          if (target === undefined) {
            this.diagnostics.push(diagnostic("MISSING_NAVIGATION_TARGET", `Segno target ${dalsegno.targetId ?? "default"} is not declared`, `measures[${index}]`));
          } else {
            if (jumps >= this.maxJumps) {
              this.diagnostics.push(diagnostic("NAVIGATION_LIMIT_EXCEEDED", `Traversal exceeded ${this.maxJumps} jumps`));
              break;
            }
            jumps += 1;
            jumpedToSegno = true;
            navigationIteration += 1;
            this.clearPendingTies("segno jump");
            index = target;
            continue;
          }
        } else {
          if (!repeatedWarned) {
            this.diagnostics.push(diagnostic("NAVIGATION_REPEATED", "D.S. is reached again; the jump limit will bound the traversal", `measures[${index}]`, "warning"));
            repeatedWarned = true;
          }
          const target = this.findTarget(this.segnoByTarget, dalsegno.targetId);
          if (target === undefined) {
            this.diagnostics.push(diagnostic("MISSING_NAVIGATION_TARGET", `Segno target ${dalsegno.targetId ?? "default"} is not declared`, `measures[${index}]`));
            break;
          }
          if (jumps >= this.maxJumps) {
            this.diagnostics.push(diagnostic("NAVIGATION_LIMIT_EXCEEDED", `Traversal exceeded ${this.maxJumps} jumps`));
            break;
          }
          jumps += 1;
          navigationIteration += 1;
          this.clearPendingTies("segno jump");
          index = target;
          continue;
        }
      }
      const dacapo = info.navigation.find((control) => control.kind === "da-capo");
      if (dacapo !== undefined) {
        if (!jumpedToCapo) {
          if (jumps >= this.maxJumps) {
            this.diagnostics.push(diagnostic("NAVIGATION_LIMIT_EXCEEDED", `Traversal exceeded ${this.maxJumps} jumps`));
            break;
          }
          jumps += 1;
          jumpedToCapo = true;
          navigationIteration += 1;
          this.clearPendingTies("da capo jump");
          index = 0;
          continue;
        }
        if (!repeatedWarned) {
          this.diagnostics.push(diagnostic("NAVIGATION_REPEATED", "D.C. is reached again; the jump limit will bound the traversal", `measures[${index}]`, "warning"));
          repeatedWarned = true;
        }
        if (jumps >= this.maxJumps) {
          this.diagnostics.push(diagnostic("NAVIGATION_LIMIT_EXCEEDED", `Traversal exceeded ${this.maxJumps} jumps`));
          break;
        }
        jumps += 1;
        navigationIteration += 1;
        this.clearPendingTies("da capo jump");
        index = 0;
        continue;
      }
      const fine = info.navigation.find((control) => control.kind === "fine");
      if (fine !== undefined) {
        if (jumpedToSegno || jumpedToCapo) {
          stopped = true;
          break;
        }
        if (!fineWarned) {
          this.diagnostics.push(diagnostic("FINE_BEFORE_NAVIGATION", "Fine is ignored before D.C. or D.S.", `measures[${index}]`, "warning"));
          fineWarned = true;
        }
      }
      index += 1;
    }
  }

  private completeRepeatsInRange(start: number, end: number): void {
    for (const repeat of this.repeatRanges) {
      if (repeat.end < start || repeat.end > end) continue;
      const pass = this.repeatPasses.get(repeat.start) ?? 1;
      if (pass >= repeat.times) {
        this.completedPass = repeat.times;
        this.repeatPasses.delete(repeat.start);
      }
    }
  }

  private clearPendingTies(reason: string): void {
    if (this.pendingTies.size === 0) return;
    for (const pending of this.pendingTies.values()) {
      this.diagnostics.push(diagnostic("TIE_ACROSS_NAVIGATION", `Tie from ${pending.event.sourceId} crosses ${reason} and was not merged`, pending.event.sourceId, "warning"));
    }
    this.pendingTies.clear();
  }

  private renderMeasure(info: MeasureInfo, measureIndex: number, iteration: number): void {
    const measureStartTime = this.currentTime;
    let secondsPerWhole = this.currentSecondsPerWhole;
    if (info.tempoAtStart !== undefined && !sameTempo(info.tempoAtStart, this.currentTempo)) {
      this.currentTempo = info.tempoAtStart;
      secondsPerWhole = tempoSecondsPerWhole(info.tempoAtStart);
      this.tempoMap.push({
        scorePosition: info.startPosition,
        time: roundSeconds(measureStartTime),
        beatsPerMinute: info.tempoAtStart.beatsPerMinute,
        beatUnit: info.tempoAtStart.beatUnit,
        ...(info.tempoAtStart.dots === undefined ? {} : { dots: info.tempoAtStart.dots }),
      });
    }
    const points: Point[] = [];
    for (const direction of info.tempoDirections) points.push({ offset: direction.position, kind: "tempo", order: 0, direction });
    const segments = this.collectSegments(measureIndex);
    for (const [order, segment] of segments.entries()) points.push({ offset: segment.offset, kind: "event", order, segment });
    points.sort((left, right) => {
      const byOffset = compareFractions(left.offset, right.offset);
      if (byOffset !== 0) return byOffset;
      if (left.kind !== right.kind) return left.kind === "tempo" ? -1 : 1;
      return left.order - right.order;
    });
    let lastOffset = ZERO;
    let time = measureStartTime;
    for (const point of points) {
      time += fractionToNumber(subtractFractions(point.offset, lastOffset)) * secondsPerWhole;
      lastOffset = point.offset;
      if (point.kind === "tempo") {
        const tempo = point.direction === undefined ? undefined : tempoFromDirection(point.direction);
        if (tempo === undefined) {
          this.diagnostics.push(diagnostic("INVALID_TEMPO", "A tempo direction has an invalid value", `measures[${measureIndex}]`, "warning"));
          continue;
        }
        if (sameTempo(tempo, this.currentTempo)) continue;
        this.currentTempo = tempo;
        secondsPerWhole = tempoSecondsPerWhole(tempo);
        this.tempoMap.push({
          scorePosition: addFractions(info.startPosition, point.offset),
          time: roundSeconds(time),
          beatsPerMinute: tempo.beatsPerMinute,
          beatUnit: tempo.beatUnit,
          ...(tempo.dots === undefined ? {} : { dots: tempo.dots }),
        });
        continue;
      }
      const segment = point.segment;
      if (segment === undefined) continue;
      const durationWhole = segment.grace === true ? segment.graceDuration ?? fraction(1, 16) : segment.duration;
      const duration = roundSeconds(fractionToNumber(durationWhole) * secondsPerWhole);
      const event = this.makeEvent(segment, info, measureIndex, iteration, roundSeconds(time), duration);
      this.mergeOrEmit(event, segment.tie, this.tieKey(segment));
    }
    time += fractionToNumber(subtractFractions(info.length, lastOffset)) * secondsPerWhole;
    this.currentTime = time;
    this.currentSecondsPerWhole = secondsPerWhole;
  }

  private collectSegments(measureIndex: number): Segment[] {
    const segments: Segment[] = [];
    for (const part of this.score.parts) {
      for (const staff of part.staves) {
        const measure = staff.measures[measureIndex];
        if (measure === undefined) {
          const key = `${part.id}:${staff.id}`;
          if (!this.missingMeasureWarned.has(key)) {
            this.missingMeasureWarned.add(key);
            this.diagnostics.push(diagnostic("MEASURE_COUNT_MISMATCH", `Part ${part.id} staff ${staff.number} has no measure at index ${measureIndex}`, `parts[${part.id}]`, "warning"));
          }
          continue;
        }
        for (const voice of measure.voices) {
          for (const event of voice.events) {
            if (event.kind === "rest") continue;
            if (event.kind === "note") {
              segments.push({
                sourceId: event.id,
                eventId: event.id,
                partId: part.id,
                staffNumber: staff.number,
                voiceNumber: voice.number,
                offset: event.position,
                duration: event.duration,
                pitch: event.pitch,
                ...(event.soundingPitch === undefined ? {} : { soundingPitch: event.soundingPitch }),
                ...(event.tie === undefined ? {} : { tie: event.tie }),
                ...(event.grace === undefined ? {} : { grace: true, graceDuration: graceDurationOf(event.grace) }),
                marks: marksOf(event),
              });
            } else if (event.kind === "chord") {
              for (const tone of event.tones) {
                segments.push({
                  sourceId: tone.id,
                  eventId: event.id,
                  partId: part.id,
                  staffNumber: staff.number,
                  voiceNumber: voice.number,
                  offset: event.position,
                  duration: event.duration,
                  pitch: tone.pitch,
                  ...(tone.soundingPitch === undefined ? {} : { soundingPitch: tone.soundingPitch }),
                  ...(tone.tie === undefined ? {} : { tie: tone.tie }),
                  marks: marksOf(event),
                });
              }
            } else {
              segments.push({
                sourceId: event.id,
                eventId: event.id,
                partId: part.id,
                staffNumber: staff.number,
                voiceNumber: voice.number,
                offset: event.position,
                duration: event.duration,
                instrumentId: event.instrumentId,
                ...(event.tie === undefined ? {} : { tie: event.tie }),
                marks: marksOf(event),
              });
            }
          }
        }
      }
    }
    return segments;
  }

  private makeEvent(segment: Segment, info: MeasureInfo, measureIndex: number, iteration: number, time: number, duration: number): TimelineEvent {
    return {
      sourceId: segment.sourceId,
      sourceIds: [segment.sourceId],
      eventId: segment.eventId,
      measureIndex,
      measureNumber: info.number,
      offset: segment.offset,
      scorePosition: addFractions(info.startPosition, segment.offset),
      time,
      duration,
      partId: segment.partId,
      staffNumber: segment.staffNumber,
      voiceNumber: segment.voiceNumber,
      iteration,
      marks: segment.marks,
      ...(segment.pitch === undefined ? {} : { writtenPitch: segment.pitch }),
      ...(segment.soundingPitch === undefined ? {} : { soundingPitch: segment.soundingPitch }),
      ...(segment.instrumentId === undefined ? {} : { percussionIdentity: segment.instrumentId }),
    };
  }

  private tieKey(segment: Segment): string {
    const identity = segment.pitch === undefined ? `i:${segment.instrumentId ?? ""}` : `${segment.pitch.step}${segment.pitch.alter}${segment.pitch.octave}`;
    return `${segment.partId}:${segment.staffNumber}:${segment.voiceNumber}:${identity}`;
  }

  private mergeOrEmit(event: TimelineEvent, tie: Tie | undefined, key: string): void {
    if (tie?.stop === true) {
      const pending = this.pendingTies.get(key);
      if (pending !== undefined) {
        const merged: TimelineEvent = {
          ...pending.event,
          duration: roundSeconds(pending.event.duration + event.duration),
          sourceIds: [...pending.event.sourceIds, event.sourceId],
        };
        this.events[pending.index] = merged;
        if (tie.start === true) this.pendingTies.set(key, { event: merged, index: pending.index });
        else this.pendingTies.delete(key);
        return;
      }
      this.diagnostics.push(diagnostic("UNMATCHED_TIE_STOP_TIMELINE", `Tie stop ${event.sourceId} has no open tie`, event.sourceId, "warning"));
    }
    if (tie?.start === true) {
      if (this.pendingTies.has(key)) this.diagnostics.push(diagnostic("TIE_ALREADY_OPEN", `Tie start ${event.sourceId} replaces an open tie`, event.sourceId, "warning"));
      this.events.push(event);
      this.pendingTies.set(key, { event, index: this.events.length - 1 });
      return;
    }
    this.events.push(event);
  }
}

export function buildPlaybackTimeline(score: ScoreDocument, options?: BuildTimelineOptions): PlaybackTimeline {
  return new TimelineBuilder(score, options).build();
}

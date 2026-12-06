import type { ChordEvent, Measure, NoteEvent, ScoreEvent } from "../document/model.js";
import { accidentalGlyphName, noteheadGlyphName, restGlyphName, smuflGlyphMetrics } from "../glyphs/smufl.js";
import { dotCount } from "./marks.js";
import type { Meter } from "../music/primitives.js";
import type { PercussionInstrumentMapping } from "../music/percussion.js";

export interface MeasureSpacingOptions {
  readonly originX: number;
  readonly width: number;
  readonly staffSpace: number;
  readonly meter: Meter;
  readonly percussionInstruments?: ReadonlyMap<string, PercussionInstrumentMapping>;
}

const MINIMUM_GAP = 0.35;
const SPACING_POWER = 0.6;

function onsetOf(event: ScoreEvent): number {
  return event.onsetPosition === undefined
    ? (event.onset ?? 0)
    : event.onsetPosition.numerator / event.onsetPosition.denominator;
}

function noteheadWidth(event: NoteEvent | ChordEvent): number {
  const value = event.duration.numerator / event.duration.denominator;
  const maxima = value >= 8;
  const longa = value >= 4 && !maxima;
  const doubleWhole = value >= 2 && !longa && !maxima;
  const whole = value >= 1 && !doubleWhole && !longa && !maxima;
  const fill = event.noteheadFill;
  const filled = fill === "void" ? false : fill === "solid" ? true : !whole && value < 1 / 2;
  const glyph = noteheadGlyphName(event.notehead ?? "normal", filled, whole, doubleWhole, longa, maxima);
  const head = smuflGlyphMetrics(glyph === "noteheadNull" ? "noteheadBlack" : glyph).width;
  const dot = dotCount(event) * (smuflGlyphMetrics("augmentationDot").width + 0.18);
  const pitches = event.kind === "note" ? [event.pitch] : event.pitches;
  const accidentals = pitches.reduce((sum, pitch) => {
    if (pitch.alter === 0) return sum;
    const accidental = accidentalGlyphName(pitch.alter);
    return sum + (accidental === undefined ? 0 : smuflGlyphMetrics(accidental).width + 0.18);
  }, 0);
  return head + dot + accidentals;
}

function eventWidth(event: ScoreEvent, percussionInstruments: ReadonlyMap<string, PercussionInstrumentMapping> | undefined): number {
  if (event.kind === "rest") {
    const dot = dotCount(event) * (smuflGlyphMetrics("augmentationDot").width + 0.18);
    return smuflGlyphMetrics(restGlyphName(event.duration.numerator / event.duration.denominator)).width + dot;
  }
  if (event.kind === "unpitched") {
    const value = event.duration.numerator / event.duration.denominator;
    const maxima = value >= 8;
    const longa = value >= 4 && !maxima;
    const doubleWhole = value >= 2 && !longa && !maxima;
    const whole = value >= 1 && !doubleWhole && !longa && !maxima;
    const fill = event.noteheadFill;
    const filled = fill === "void" ? false : fill === "solid" ? true : !whole && value < 1 / 2;
    const mapping = event.instrumentId === undefined ? undefined : percussionInstruments?.get(event.instrumentId);
    const glyph = noteheadGlyphName(event.notehead ?? mapping?.notehead ?? "normal", filled, whole, doubleWhole, longa, maxima);
    const dot = dotCount(event) * (smuflGlyphMetrics("augmentationDot").width + 0.18);
    return smuflGlyphMetrics(glyph === "noteheadNull" ? "noteheadBlack" : glyph).width + dot;
  }
  return noteheadWidth(event);
}

/**
 * Reserves each onset's glyph width before distributing the remaining measure
 * width by onset. A measure that packs short rests therefore spaces them by
 * their real Bravura ink instead of by an even onset fraction.
 */
export function measureSpacingForMeasures(measures: readonly Measure[], options: MeasureSpacingOptions): (onset: number) => number {
  const { originX, width, staffSpace, meter, percussionInstruments } = options;
  const measureWholeNotes = meter.beats / meter.beatUnit;
  const left = originX + staffSpace * 2;
  const available = Math.max(0, width - staffSpace * 4);
  const minimumByOnset = new Map<number, number>();
  for (const measure of measures) {
    for (const voice of measure.voices) {
      for (const event of voice.events) {
        const onset = onsetOf(event);
        const minimum = eventWidth(event, percussionInstruments) + MINIMUM_GAP;
        minimumByOnset.set(onset, Math.max(minimumByOnset.get(onset) ?? 0, minimum));
      }
    }
  }
  const entries = [...minimumByOnset.entries()].sort((a, b) => a[0] - b[0]);
  const totalMinimum = entries.reduce((sum, [, minimum]) => sum + minimum, 0) * staffSpace;
  const scale = totalMinimum > available && totalMinimum > 0 ? available / totalMinimum : 1;
  const remaining = Math.max(0, available - totalMinimum * scale);
  let cumulative = 0;
  const cumulativeBefore = entries.map(([onset, minimum]) => {
    const item = { onset, before: cumulative };
    cumulative += minimum * staffSpace * scale;
    return item;
  });
  return (onset) => {
    const normalized = Math.max(0, Math.min(1, onset / measureWholeNotes)) ** SPACING_POWER;
    let before = 0;
    for (const item of cumulativeBefore) {
      if (item.onset <= onset + 1e-9) before = item.before;
      else break;
    }
    return left + before + remaining * normalized;
  };
}

export function measureSpacing(measure: Measure, options: MeasureSpacingOptions): (onset: number) => number {
  return measureSpacingForMeasures([measure], options);
}

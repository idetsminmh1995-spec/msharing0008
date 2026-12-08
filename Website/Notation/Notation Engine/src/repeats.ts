import type { Measure } from "./model.js";

export interface EndingSpan {
  readonly start: number;
  readonly end: number;
  readonly numbers: readonly number[];
}

export function parseEndingNumbers(text: string | undefined): readonly number[] {
  const values = (text ?? "").split(/[,\s]+/).map((value) => Number(value)).filter((value) => Number.isInteger(value) && value > 0);
  return values.length === 0 ? [1] : values;
}

export function endingSpans(measures: readonly Measure[]): EndingSpan[] {
  const spans: EndingSpan[] = [];
  const active: { start: number; numbers: readonly number[] }[] = [];
  for (const [index, measure] of measures.entries()) {
    for (const barline of measure.barlines ?? []) {
      for (const ending of barline.endings ?? []) {
        if (ending.type === "start") {
          active.push({ start: barline.location === "right" ? index + 1 : index, numbers: parseEndingNumbers(ending.number) });
          continue;
        }
        const end = barline.location === "right" ? index : index - 1;
        for (const span of active.splice(0)) {
          spans.push({ start: span.start, end: Math.max(span.start, end), numbers: span.numbers });
        }
      }
    }
  }
  for (const span of active) {
    spans.push({ start: span.start, end: Math.max(span.start, measures.length - 1), numbers: span.numbers });
  }
  return spans.filter((span) => span.start >= 0 && span.start < measures.length);
}

export function endingPasses(measures: readonly Measure[]): Map<number, readonly number[]> {
  const passes = new Map<number, number[]>();
  for (const span of endingSpans(measures)) {
    for (let index = span.start; index <= span.end && index < measures.length; index += 1) {
      const current = passes.get(index) ?? [];
      for (const number of span.numbers) if (!current.includes(number)) current.push(number);
      passes.set(index, current);
    }
  }
  return passes;
}

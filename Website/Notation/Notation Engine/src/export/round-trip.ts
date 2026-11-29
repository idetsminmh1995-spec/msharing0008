import type { Diagnostic } from '../parser/musicxml/diagnostic.js';
import type { ParseResult } from '../parser/musicxml/parse.js';
import { parseMusicXml, type ParseMusicXmlOptions } from '../parser/musicxml/parse.js';
import { writeMusicXml, type WriteMusicXmlOptions } from '../parser/musicxml/write.js';

/**
 * Part P: what a file loses on the way out.
 *
 * The honest measure of export fidelity is not a list of features the
 * writer believes it supports -- it is the difference between the score
 * that went in and the score that comes back from what it wrote. This
 * module computes exactly that, by field path, so a gap shows up as
 * `parts[0].measures[3].voices[0].events[0].ornaments` rather than as a
 * missing mark nobody notices until print.
 */

/** One place the score changed across a write. */
export interface ScoreDifference {
  /** Dotted path into the score, e.g. `parts[0].measures[2].voices[0].events[1].staff`. */
  readonly path: string;
  readonly before: unknown;
  readonly after: unknown;
}

export interface RoundTripOptions extends ParseMusicXmlOptions, WriteMusicXmlOptions {}

export interface RoundTripReport {
  /** What the writer produced. */
  readonly xml: string;
  /** The score read back from `xml`. */
  readonly reparsed: ParseResult;
  /** Every field that differs between the two scores. Empty means lossless. */
  readonly differences: readonly ScoreDifference[];
  /** `differences.length === 0`. */
  readonly identical: boolean;
  /**
   * Diagnostics the second parse raised that the first did not. A writer
   * that drops a mark usually drops its complaint too, so a new one here
   * is a second signal pointing at the same field.
   */
  readonly newDiagnostics: readonly Diagnostic[];
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** Keys present on either side, with `undefined` treated as absent. */
function keysOf(a: Record<string, unknown>, b: Record<string, unknown>): string[] {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].filter((key) => a[key] !== undefined || b[key] !== undefined).sort();
}

function walk(before: unknown, after: unknown, path: string, out: ScoreDifference[]): void {
  if (Object.is(before, after)) return;
  if (isObject(before) && isObject(after)) {
    const beforeIsArray = Array.isArray(before);
    const afterIsArray = Array.isArray(after);
    if (beforeIsArray !== afterIsArray) {
      out.push({ path: path === '' ? '<root>' : path, before, after });
      return;
    }
    if (beforeIsArray && afterIsArray) {
      const length = Math.max(before.length, after.length);
      for (let index = 0; index < length; index += 1) {
        walk(before[index], after[index], `${path}[${index}]`, out);
      }
      return;
    }
    for (const key of keysOf(before, after)) {
      walk(before[key], after[key], path === '' ? key : `${path}.${key}`, out);
    }
    return;
  }
  out.push({ path: path === '' ? '<root>' : path, before, after });
}

/**
 * Every field path at which two values differ. `undefined` and an absent
 * key are the same thing; `null` is a value, and differs from both.
 */
export function diffScores(before: unknown, after: unknown): readonly ScoreDifference[] {
  const out: ScoreDifference[] = [];
  walk(before, after, '', out);
  return out;
}

/**
 * Writes `parsed` and reads it straight back, then reports every field
 * that did not survive. `options.domParser` is required wherever the host
 * has no global `DOMParser` (Node), exactly as `parseMusicXml` requires it.
 */
export function roundTripMusicXml(
  parsed: ParseResult,
  options: RoundTripOptions = {},
): RoundTripReport {
  const xml = writeMusicXml(parsed, options);
  const reparsed = parseMusicXml(xml, options);
  const differences = diffScores(parsed.score, reparsed.score);
  const before = new Set(parsed.diagnostics.map((d) => d.code));
  const newDiagnostics = reparsed.diagnostics.filter((d) => !before.has(d.code));
  return { xml, reparsed, differences, identical: differences.length === 0, newDiagnostics };
}

/**
 * Whether a second write of the re-read score produces the same bytes.
 * A writer that is lossless is also stable; one that is not will keep
 * changing its own output.
 */
export function isWriteStable(parsed: ParseResult, options: RoundTripOptions = {}): boolean {
  const first = writeMusicXml(parsed, options);
  const second = writeMusicXml(parseMusicXml(first, options), options);
  return first === second;
}

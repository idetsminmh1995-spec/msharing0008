import type { ParseResult } from '../parser/musicxml/parse.js';
import { notationEventId } from '../playback/event-stream.js';

/**
 * PLAN.md U.1: what a host needs to connect a drawing to the score it came
 * from -- for selection, for playback sync, for an accessible outline.
 *
 * The engine already stamped every event group with `data-id` from the same
 * helper the playback stream uses for `noteId`; this module makes that
 * mapping a documented, testable contract instead of an implementation
 * detail, and adds the two directions a host actually needs: read the ids
 * back out of a rendered SVG, and build a label without inventing one.
 */

/** The attributes the renderer writes, so a host never has to guess a name. */
export const SEMANTIC_ATTRIBUTES = {
  /** On the `<g>` that wraps one event's own drawing. */
  event: 'data-id',
  /** On the `<g>` that wraps one page. */
  page: 'data-page',
} as const;

/** One drawn event, named the way both the SVG and the playback stream name it. */
export interface NotationEventRef {
  /** `P1#m3#v1#e2` -- stable for the same score, and stable across renders. */
  readonly id: string;
  readonly partId: string;
  readonly measureNumber: number;
  readonly voice: number;
  readonly eventIndex: number;
}

/** The id for one event. The single source both the SVG and playback use. */
export function eventRefId(
  partId: string,
  measureNumber: number,
  voice: number,
  eventIndex: number,
): string {
  return notationEventId(partId, measureNumber, voice, eventIndex);
}

/**
 * Read an id back. `undefined` for anything that is not one of ours -- a
 * host may put its own ids in the same document, and this must not throw on
 * them. A chord member's id (`...#n1`) resolves to its event's ref, because
 * a member is not independently selectable: the event is.
 */
export function notationEventRef(id: string): NotationEventRef | undefined {
  const match = /^(.*)#m(\d+)#v(\d+)#e(\d+)(?:#n\d+)?$/.exec(id);
  const partId = match?.[1];
  if (match === null || partId === undefined) return undefined;
  return {
    id,
    partId,
    measureNumber: Number(match[2]),
    voice: Number(match[3]),
    eventIndex: Number(match[4]),
  };
}

/**
 * Every event id in a rendered SVG, in document order, plus any id that
 * appears more than once. A duplicate is a layout bug worth seeing: a host
 * cannot map two drawings to one event and expect selection to work.
 */
export function collectEventIds(svg: string): {
  readonly refs: readonly NotationEventRef[];
  readonly duplicates: readonly string[];
} {
  const seen = new Map<string, number>();
  const refs: NotationEventRef[] = [];
  const pattern = new RegExp(`\\s${SEMANTIC_ATTRIBUTES.event}="([^"]+)"`, 'g');
  for (const match of svg.matchAll(pattern)) {
    const value = match[1];
    if (value === undefined) continue;
    const ref = notationEventRef(value);
    if (ref === undefined) continue;
    refs.push(ref);
    seen.set(ref.id, (seen.get(ref.id) ?? 0) + 1);
  }
  const duplicates = [...seen.entries()].filter(([, count]) => count > 1).map(([id]) => id);
  return { refs, duplicates };
}

/**
 * The facts a label is built from, kept as data so a host can localize it.
 * `title` is the score's own title, not a translation of one.
 */
export interface ScoreLabelFacts {
  readonly title?: string;
  readonly parts: number;
  readonly measures: number;
  readonly staves: number;
}

export function scoreLabelFacts(parsed: ParseResult): ScoreLabelFacts {
  const parts = parsed.score.parts;
  const measures = parts.reduce((most, part) => Math.max(most, part.measures.length), 0);
  const staves = parsed.attributes.reduce(
    (most, attribute) => Math.max(most, attribute.staves ?? 1),
    1,
  );
  return {
    ...(parsed.score.title !== undefined ? { title: parsed.score.title } : {}),
    parts: parts.length,
    measures,
    staves,
  };
}

/**
 * A convenience label in English, for a host that has no localization yet.
 * The structure above is the contract; this string is not.
 */
export function scoreAccessibilityLabel(parsed: ParseResult): string {
  const facts = scoreLabelFacts(parsed);
  const title = facts.title ?? 'Untitled score';
  const partWord = facts.parts === 1 ? 'part' : 'parts';
  const measureWord = facts.measures === 1 ? 'measure' : 'measures';
  return `${title}: ${facts.parts} ${partWord}, ${facts.measures} ${measureWord}`;
}

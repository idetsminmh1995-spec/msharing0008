/**
 * Where a marking that runs left to right begins and ends -- the shape
 * every horizontal span in this engine shares.
 *
 * A tie, a slur, a hairpin, a tuplet bracket, a pedal line, a lyric
 * extender and a slide are seven different marks on the page and the same
 * two numbers on the paper: where the span starts and where it stops.
 * Each used to declare its own `startX`/`endX` pair, which is how one of
 * them came to be checked for emptiness in a way the others were not.
 *
 * Two fields and no `y`, because a slide runs between two different
 * heights: its two ends have their own y, so it has the ends but not a
 * single height. Everything that does run at one height takes
 * `HorizontalSpan` instead.
 *
 * The type is deliberately structural rather than a base class: a shape
 * that needs more than these two (a hairpin's `spread`, a tuplet's
 * `hookLength`) extends it and adds its own fields, so a function that
 * only needs the span can take any of them.
 */
export interface SpanEnds {
  readonly startX: number;
  readonly endX: number;
}

/** A span that also runs at one height: a tie, a slur, a pedal line. */
export interface HorizontalSpan extends SpanEnds {
  /** The y the span runs at. Y is down, so "above" is the smaller number. */
  readonly y: number;
}

/** How much horizontal room a span covers. Negative when it runs backwards. */
export function spanWidth(span: SpanEnds): number {
  return span.endX - span.startX;
}

/**
 * Whether a span has any ink to draw.
 *
 * A zero-width span is not a short marking, it is no marking: the outgoing
 * half of a tie that starts exactly at a system's right edge, or a pedal
 * line whose Ped. and star land on the same x. Every renderer has to skip
 * those, and skipping them was written four different ways -- `endX <=
 * startX` here, `!(toX > fromX)` there -- so this is the one question in
 * one place. A backwards span is treated as empty rather than as a
 * backwards line.
 */
export function spanHasWidth(span: SpanEnds): boolean {
  return span.endX > span.startX;
}

/** One system's piece of a span that crosses a system break. */
export interface SystemSpanSegment {
  readonly fromX: number;
  readonly fromY: number;
  readonly toX: number;
  readonly toY: number;
  readonly systemIndex: number;
}

/** Where a system's own left and right edges are. */
export interface SystemEdges {
  readonly left: number;
  readonly right: number;
}

/**
 * The pieces of a marking that runs off one system and continues on
 * another: an outgoing piece ending at the start system's right edge, a
 * whole-system piece on every system the span fully crosses, and an
 * incoming piece beginning at the stop system's left edge.
 *
 * A marking that stays on ONE system yields a single piece, so a caller
 * can route every case through here without a special path. `yFor` gives
 * each system's own absolute y (systems share one staff layout, so a
 * fixed offset such as "above the top staff" is the same relative height
 * on each), and `edgesOf` looks a system's edges up.
 *
 * This was a closure inside the renderer, and a slide crossing a system
 * break then hand-rolled the same three pieces beside it -- which is
 * exactly how one of the two can be fixed and the other left wrong.
 */
export function splitSpanAcrossSystems(
  startSystem: number,
  stopSystem: number,
  startX: number,
  endX: number,
  yFor: (systemIndex: number) => number,
  edgesOf: (systemIndex: number) => SystemEdges | undefined,
): readonly SystemSpanSegment[] {
  const start = edgesOf(startSystem);
  const stop = edgesOf(stopSystem);
  if (start === undefined || stop === undefined) return [];

  const one = (systemIndex: number, fromX: number, toX: number): SystemSpanSegment => ({
    fromX,
    fromY: yFor(systemIndex),
    toX,
    toY: yFor(systemIndex),
    systemIndex,
  });

  if (startSystem === stopSystem) return [one(startSystem, startX, endX)];

  const segments: SystemSpanSegment[] = [one(startSystem, startX, start.right)];
  for (let s = startSystem + 1; s < stopSystem; s += 1) {
    const between = edgesOf(s);
    if (between === undefined) continue;
    segments.push(one(s, between.left, between.right));
  }
  segments.push(one(stopSystem, stop.left, endX));
  return segments;
}

/**
 * `splitSpanAcrossSystems` for a marking whose pieces are all drawn the
 * same way: `draw` returns the markup for one piece, or an empty string
 * when that piece has no width. Empty pieces are dropped rather than
 * emitted as blank lines.
 */
export function drawSpanAcrossSystems(
  startSystem: number,
  stopSystem: number,
  startX: number,
  endX: number,
  yFor: (systemIndex: number) => number,
  edgesOf: (systemIndex: number) => SystemEdges | undefined,
  draw: (segment: SystemSpanSegment) => string,
): string[] {
  const parts: string[] = [];
  for (const segment of splitSpanAcrossSystems(
    startSystem,
    stopSystem,
    startX,
    endX,
    yFor,
    edgesOf,
  )) {
    const markup = draw(segment);
    if (markup !== '') parts.push(markup);
  }
  return parts;
}

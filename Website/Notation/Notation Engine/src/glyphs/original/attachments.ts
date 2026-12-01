/**
 * W.4: attachment metadata for fitted notation spans.
 *
 * These are not stamped glyph anchors. The layout/renderer owns the actual
 * endpoint coordinates because they depend on notes, measures, staff spans,
 * and collision resolution. This table records the contract and prevents a
 * future glyph entry from pretending that a span has fixed ink coordinates.
 */
export type SpanAttachmentOwner = 'layout' | 'renderer';

export interface SpanAttachmentRequirement {
  readonly id: string;
  readonly start: readonly ['note' | 'measure' | 'direction', string];
  readonly end: readonly ['note' | 'measure' | 'direction', string];
  readonly owner: SpanAttachmentOwner;
  readonly status: 'fitted' | 'planned';
  readonly reason: string;
}

export const ORIGINAL_SPAN_ATTACHMENT_REQUIREMENTS: readonly SpanAttachmentRequirement[] = [
  {
    id: 'slur',
    start: ['note', 'slur-start'],
    end: ['note', 'slur-stop'],
    owner: 'renderer',
    status: 'fitted',
    reason: 'Curve endpoints follow notehead/stem side and collision clearance.',
  },
  {
    id: 'tie',
    start: ['note', 'tie-start'],
    end: ['note', 'tie-stop'],
    owner: 'renderer',
    status: 'fitted',
    reason: 'Endpoints follow the tied pitch and notehead side across measures.',
  },
  {
    id: 'tuplet',
    start: ['note', 'tuplet-start'],
    end: ['note', 'tuplet-stop'],
    owner: 'layout',
    status: 'fitted',
    reason: 'Bracket/number extents follow the rhythmic group and beam/stem clearance.',
  },
  {
    id: 'hairpin',
    start: ['direction', 'wedge-start'],
    end: ['direction', 'wedge-stop'],
    owner: 'layout',
    status: 'fitted',
    reason: 'Opening/closing points follow direction anchors and staff clearance.',
  },
  {
    id: 'pedal',
    start: ['direction', 'pedal-start'],
    end: ['direction', 'pedal-stop'],
    owner: 'layout',
    status: 'planned',
    reason: 'Pedal line/bracket extent is score-position dependent, not glyph fixed.',
  },
  {
    id: 'octave-shift',
    start: ['direction', 'octave-shift-start'],
    end: ['direction', 'octave-shift-stop'],
    owner: 'layout',
    status: 'planned',
    reason: 'Bracket and termination depend on direction spans and system breaks.',
  },
  {
    id: 'glissando',
    start: ['note', 'glissando-start'],
    end: ['note', 'glissando-stop'],
    owner: 'renderer',
    status: 'planned',
    reason: 'Line endpoints depend on notehead geometry and cross-staff routing.',
  },
] as const;

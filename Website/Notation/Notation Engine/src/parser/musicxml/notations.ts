import type {
  ArpeggioDirection,
  ArticulationType,
  BeamHint,
  ExtensionMark,
  FermataPlacement,
  FermataShape,
  LyricSyllable,
  OrnamentAccidental,
  OrnamentType,
  TremoloType,
} from '../../core/note.js';
import {
  isKnownAccidentalGlyphName,
  musicXmlAccidentalGlyphName,
} from '../../geometry/accidental.js';
import { isDrawableMarkGlyphName } from '../../geometry/ornament.js';
import { diagnostic, type Diagnostic, type DiagnosticLocation } from './diagnostic.js';
import { articulationFromOtherArticulation, ornamentFromOtherOrnament } from './other-notation.js';
import {
  attrOf,
  childElements,
  childrenNamed,
  firstChildNamed,
  numberedAttr,
  textOf,
} from './dom-helpers.js';

/**
 * Phase 35 Tier 2/§10.4 -- every v2 element that hangs off a single
 * `<note>`: its `<notations>` subtree (slurs, tuplets, articulations,
 * ornaments, fermata), its `<beam>` hints, and its `<lyric>` syllables.
 * Grouped in one file because they share exactly one property that
 * matters here: each is read from a `<note>` element and attaches to the
 * `Note` that element produces. Measure-level v2 elements
 * (`<direction>`, `<harmony>`, `<print>`) live in their own files, since
 * they attach to no note at all.
 *
 * Per §10.7, nothing here ever throws and nothing is silently dropped: a
 * recognized element becomes data, an unrecognized one becomes an `info`
 * diagnostic naming it.
 */

/**
 * MusicXML's own element names for §9.19's articulations. Note
 * `strong-accent` -> `marcato` and `soft-accent` -> `sforzato`: those are
 * the same marks under two names (MusicXML calls the wedge "strong-accent"
 * and the soft wedge "soft-accent", engraving convention calls them
 * "marcato" and "sforzato"), which is exactly why this is a table and not
 * a cast.
 *
 * `detached-legato`, `stress` and `unstress` are direct renames; the four
 * brass gestures (`scoop`, `plop`, `doit`, `falloff`) and the two
 * phrase marks (`breath-mark`, `caesura`) are the rest of MusicXML 4.0's
 * set. Only `other-articulation`, which by definition has no fixed
 * meaning, falls through to the diagnostic.
 */
const ARTICULATION_BY_ELEMENT: Readonly<Record<string, ArticulationType>> = {
  accent: 'accent',
  'strong-accent': 'marcato',
  staccato: 'staccato',
  tenuto: 'tenuto',
  staccatissimo: 'staccatissimo',
  'soft-accent': 'sforzato',
  'detached-legato': 'detachedLegato',
  stress: 'stress',
  unstress: 'unstress',
  'breath-mark': 'breathMark',
  caesura: 'caesura',
  scoop: 'scoop',
  plop: 'plop',
  doit: 'doit',
  falloff: 'falloff',
};

/**
 * MusicXML's own element names for §9.20's ornaments.
 *
 * `inverted-mordent` maps to `ornamentShortTrill`, which is SMuFL's own
 * name for the upper mordent -- the short wave without the vertical
 * stroke. Mapping it to the plain `mordent` glyph would draw the lower
 * mordent, a different ornament; the font's own name for the right mark
 * is what makes this exact. `delayed-turn` shares the turn glyph and is
 * drawn after the note (see `ornamentXOffset`).
 *
 * `<wavy-line>` and `<trill-mark>`'s own extension/acceleration elements
 * are SPANS, not marks, and are still out of scope -- they fall through to
 * the diagnostic below, which PLAN.md's open list records.
 */
const ORNAMENT_BY_ELEMENT: Readonly<Record<string, OrnamentType>> = {
  'trill-mark': 'trill',
  mordent: 'mordent',
  'inverted-mordent': 'invertedMordent',
  turn: 'turn',
  'inverted-turn': 'turnInverted',
  'delayed-turn': 'delayedTurn',
  'vertical-turn': 'verticalTurn',
  shake: 'shake',
  schleifer: 'schleifer',
  haydn: 'haydn',
};

/**
 * §9.19's `<other-articulation>` and §9.20's `<other-ornament>`, which are
 * MusicXML's escape hatch for a mark the fixed enumerations have no element
 * for. Two different things arrive through them, and both are read:
 *
 *   - a `smufl` attribute naming a glyph this font has and that is a
 *     note-attached mark becomes an `ExtensionMark` on the stated side;
 *   - otherwise the element's TEXT is compared against the fixed mark names
 *     (`other-notation.ts`). A text that names one is drawn as that mark,
 *     which is a rename rather than an interpretation.
 *
 * Anything left -- no `smufl`, no recognised name, a glyph from a family that
 * is not a mark -- has nothing drawable behind it, so it reports
 * `UNSUPPORTED_OTHER_ARTICULATION`/`UNSUPPORTED_OTHER_ORNAMENT` with the text
 * the file wrote, and the parser keeps going per §10.7. An unknown ELEMENT
 * name is a different case and keeps the older code.
 */
function readOtherMark(
  el: Element,
  kind: ExtensionMark['kind'],
  diagnostics: Diagnostic[],
  extensionMarks: ExtensionMark[],
  articulations: ArticulationType[],
  ornaments: OrnamentType[],
  location: DiagnosticLocation,
): void {
  const placement = attrOf(el, 'placement') === 'below' ? 'below' : 'above';
  const glyphName = attrOf(el, 'smufl');
  if (glyphName !== undefined && isDrawableMarkGlyphName(glyphName)) {
    extensionMarks.push({ glyphName, placement, kind });
    return;
  }

  const described = textOf(el)?.trim() ?? '';
  const named =
    kind === 'articulation'
      ? articulationFromOtherArticulation(described)
      : ornamentFromOtherOrnament(described);
  if (named !== undefined) {
    if (kind === 'articulation') articulations.push(named as ArticulationType);
    else ornaments.push(named as OrnamentType);
    diagnostics.push(
      diagnostic(
        'info',
        kind === 'articulation' ? 'OTHER_ARTICULATION_MAPPED' : 'OTHER_ORNAMENT_MAPPED',
        `Drew <${el.tagName}>"${described}"</${el.tagName}> as the ${named} ${kind}: the text names that mark.`,
        location,
      ),
    );
    return;
  }

  const what = described === '' ? '' : ` ("${described}")`;
  diagnostics.push(
    diagnostic(
      'info',
      kind === 'articulation' ? 'UNSUPPORTED_OTHER_ARTICULATION' : 'UNSUPPORTED_OTHER_ORNAMENT',
      glyphName === undefined
        ? `Ignored <${el.tagName}>${what}; it names no smufl glyph and no mark this engine can draw, so there is nothing to set.`
        : `Ignored <${el.tagName} smufl="${glyphName}">${what}; that glyph is not a note-attached mark this font can draw.`,
      location,
    ),
  );
}

const BEAM_VALUES: ReadonlySet<string> = new Set([
  'begin',
  'continue',
  'end',
  'forward hook',
  'backward hook',
]);

const SYLLABIC_VALUES: ReadonlySet<string> = new Set(['single', 'begin', 'middle', 'end']);

/**
 * Phase 56/§9.24: the most strokes a tremolo can be drawn with.
 *
 * MusicXML allows 0-8, and a file really does use 4 for a measured
 * sixteenth roll. Bravura ships `tremolo1`-`tremolo3` and nothing above,
 * so a 4-or-more stroke tremolo is drawn with 3 and says so, rather than
 * silently drawing something a reader would count wrong.
 */
export const MAX_TREMOLO_STROKES = 3;

export interface ParsedNotations {
  readonly articulations: readonly ArticulationType[];
  readonly ornaments: readonly OrnamentType[];
  /** §9.19/§9.20's `<other-*>` marks that named a drawable SMuFL glyph -- see `ExtensionMark`. */
  readonly extensionMarks: readonly ExtensionMark[];
  /** §9.20's `<accidental-mark>`s, in document order. */
  readonly ornamentAccidentals: readonly OrnamentAccidental[];
  /** §9.20's `<wavy-line>` span endpoints, by number. */
  readonly wavyLineStarts: readonly number[];
  readonly wavyLineStops: readonly number[];
  readonly hasFermata: boolean;
  /** Phase 56/§9.24: `<tremolo>` stroke count, 1-3, when the note has one. */
  readonly tremoloStrokes?: number;
  /** Phase 56/§9.24: `<tremolo type>`; omitted means `single`. */
  readonly tremoloType?: TremoloType;
  /** Phase 56/§9.26: `<harmonic>` present -- the note is drawn with a diamond head. */
  readonly isHarmonic: boolean;
  /** Phase 56/§9.25: `<arpeggiate direction>`, when the note's chord is rolled. */
  readonly arpeggiate?: ArpeggioDirection;
  /** Phase 56/§9.25: `<non-arpeggiate>` present -- the chord is bracketed as not rolled. */
  readonly nonArpeggiate: boolean;
  readonly fermataPlacement?: FermataPlacement;
  readonly fermataShape?: FermataShape;
  /** `<slur type="start">` numbers beginning at this note. A slur with no `number` attribute is number 1, per MusicXML's own default. */
  readonly slurStarts: readonly number[];
  readonly slurStops: readonly number[];
  readonly tupletStart: boolean;
  readonly tupletStop: boolean;
}

const EMPTY_NOTATIONS: ParsedNotations = {
  articulations: [],
  ornaments: [],
  extensionMarks: [],
  ornamentAccidentals: [],
  wavyLineStarts: [],
  wavyLineStops: [],
  hasFermata: false,
  isHarmonic: false,
  nonArpeggiate: false,
  slurStarts: [],
  slurStops: [],
  tupletStart: false,
  tupletStop: false,
};

/**
 * Parses one `<note>`'s `<notations>` child, if it has one. `<tied>` and
 * `<technical>` are deliberately NOT read here -- `parseNoteElement`
 * already owns both (ties since §10.8's tie/tied divergence work,
 * string/fret since Integration C), and reading them twice in two places
 * is how the two copies eventually disagree.
 */
export function parseNotations(
  noteEl: Element,
  location: DiagnosticLocation,
): { notations: ParsedNotations; diagnostics: readonly Diagnostic[] } {
  const notationsEl = firstChildNamed(noteEl, 'notations');
  if (notationsEl === undefined) {
    return { notations: EMPTY_NOTATIONS, diagnostics: [] };
  }

  const diagnostics: Diagnostic[] = [];
  const articulations: ArticulationType[] = [];
  const ornaments: OrnamentType[] = [];
  const extensionMarks: ExtensionMark[] = [];
  const ornamentAccidentals: OrnamentAccidental[] = [];
  const wavyLineStarts: number[] = [];
  const wavyLineStops: number[] = [];
  const slurStarts: number[] = [];
  const slurStops: number[] = [];
  let hasFermata = false;
  let fermataPlacement: FermataPlacement | undefined;
  let fermataShape: FermataShape | undefined;
  let tremoloStrokes: number | undefined;
  let tremoloType: TremoloType | undefined;
  let isHarmonic = false;
  let arpeggiate: ArpeggioDirection | undefined;
  let nonArpeggiate = false;
  let tupletStart = false;
  let tupletStop = false;

  for (const el of childElements(notationsEl)) {
    switch (el.tagName) {
      case 'slur': {
        const type = attrOf(el, 'type');
        if (type === 'start') slurStarts.push(numberedAttr(el));
        else if (type === 'stop') slurStops.push(numberedAttr(el));
        // 'continue' needs no record: the span is defined by its start and
        // stop, and §9.16 draws only those two endpoints anyway.
        break;
      }
      case 'tuplet': {
        const type = attrOf(el, 'type');
        if (type === 'start') tupletStart = true;
        else if (type === 'stop') tupletStop = true;
        break;
      }
      case 'fermata': {
        hasFermata = true;
        const type = attrOf(el, 'type');
        const placement = attrOf(el, 'placement');
        // MusicXML's own division of labour: `placement` says which SIDE of
        // the note the mark sits on, `type` says which way the SHAPE faces.
        // Reading `type` alone therefore silently flipped every
        // `<fermata placement="below"/>` -- the spec-conformant spelling of
        // "this fermata hangs under the note" -- to above, because a
        // placement-only fermata has no `type` and defaulted to upright.
        if (placement === 'below') fermataPlacement = 'below';
        else if (placement === 'above') fermataPlacement = 'above';
        else if (type === 'inverted') fermataPlacement = 'below';
        else fermataPlacement = 'above';
        if (type !== undefined && type !== 'upright' && type !== 'inverted') {
          diagnostics.push(
            diagnostic(
              'info',
              'UNSUPPORTED_FERMATA_TYPE',
              `Unsupported fermata type "${type}"; using the MusicXML default upright orientation.`,
              location,
            ),
          );
        }
        if (placement !== undefined && placement !== 'above' && placement !== 'below') {
          diagnostics.push(
            diagnostic(
              'info',
              'UNSUPPORTED_FERMATA_PLACEMENT',
              `Unsupported fermata placement "${placement}"; the mark's orientation came from its type instead.`,
              location,
            ),
          );
        }
        const shape = textOf(el)?.trim();
        if (shape === 'normal') fermataShape = 'normal';
        else if (shape !== undefined && shape !== '') {
          diagnostics.push(
            diagnostic(
              'info',
              'UNSUPPORTED_FERMATA_SHAPE',
              `Unsupported fermata shape "${shape}"; using the normal fermata glyph.`,
              location,
            ),
          );
        }
        break;
      }
      case 'articulations':
        for (const child of childElements(el)) {
          const mapped = ARTICULATION_BY_ELEMENT[child.tagName];
          if (mapped !== undefined) {
            articulations.push(mapped);
          } else if (child.tagName === 'other-articulation') {
            readOtherMark(
              child,
              'articulation',
              diagnostics,
              extensionMarks,
              articulations,
              ornaments,
              location,
            );
          } else {
            diagnostics.push(
              diagnostic(
                'info',
                'UNSUPPORTED_ARTICULATION',
                `Ignored <${child.tagName}>; §9.19 supports every fixed articulation MusicXML 4.0 names (accent, strong-accent, staccato, tenuto, staccatissimo, soft-accent, detached-legato, stress, unstress, breath-mark, caesura, scoop, plop, doit, falloff).`,
                location,
              ),
            );
          }
        }
        break;
      case 'ornaments':
        for (const child of childElements(el)) {
          const mapped = ORNAMENT_BY_ELEMENT[child.tagName];
          if (mapped !== undefined) {
            ornaments.push(mapped);
          } else if (child.tagName === 'wavy-line') {
            // §9.20: the trill's own extension. A `<wavy-line>` says
            // START or STOP (or CONTINUE, which draws nothing on its own
            // -- the span it belongs to is already open), and its number
            // is 1 when absent, MusicXML's default for every span.
            const type = attrOf(child, 'type');
            const rawNumber = Number.parseInt(attrOf(child, 'number') ?? '', 10);
            const number = Number.isNaN(rawNumber) ? 1 : rawNumber;
            const location2 = location;
            if (type === 'start') wavyLineStarts.push(number);
            else if (type === 'stop') wavyLineStops.push(number);
            else if (type !== 'continue' && type !== undefined) {
              diagnostics.push(
                diagnostic(
                  'info',
                  'UNSUPPORTED_WAVY_LINE_TYPE',
                  `A <wavy-line> with type="${type}" draws nothing; only start and stop mark a span.`,
                  location2,
                ),
              );
            }
          } else if (child.tagName === 'accidental-mark') {
            // §9.20's accidental for the ornament: a trill played with a
            // sharp, a turn with a natural. The file may name the accidental
            // in MusicXML's own vocabulary or hand over an SMuFL glyph
            // directly; both resolve to the one drawable name here.
            const smufl = attrOf(child, 'smufl');
            const value = textOf(child)?.trim();
            const glyphName =
              smufl !== undefined && isKnownAccidentalGlyphName(smufl)
                ? smufl
                : value !== undefined
                  ? musicXmlAccidentalGlyphName(value)
                  : undefined;
            if (glyphName === undefined) {
              diagnostics.push(
                diagnostic(
                  'info',
                  'UNSUPPORTED_ORNAMENT_ACCIDENTAL',
                  `Ignored an <accidental-mark> of "${smufl ?? value ?? ''}"; it names no accidental this engine can draw.`,
                  location,
                ),
              );
            } else {
              ornamentAccidentals.push({
                glyphName,
                placement: attrOf(child, 'placement') === 'below' ? 'below' : 'above',
              });
            }
          } else if (child.tagName === 'other-ornament') {
            readOtherMark(
              child,
              'ornament',
              diagnostics,
              extensionMarks,
              articulations,
              ornaments,
              location,
            );
          } else {
            diagnostics.push(
              diagnostic(
                'info',
                'UNSUPPORTED_ORNAMENT',
                `Ignored <${child.tagName}>; §9.20 supports the fixed ornaments trill-mark, mordent, inverted-mordent, turn, inverted-turn, delayed-turn, vertical-turn, shake, schleifer and haydn.`,
                location,
              ),
            );
          }
        }
        break;
      case 'tremolo': {
        // §9.24: the ELEMENT's text is the stroke count, not its attribute.
        // MusicXML's own default when the text is missing is 3.
        const raw = Number.parseInt(textOf(el)?.trim() ?? '', 10);
        const requested = Number.isNaN(raw) ? MAX_TREMOLO_STROKES : raw;
        const type = attrOf(el, 'type');
        tremoloType =
          type === 'start' || type === 'stop' ? type : type === 'single' ? 'single' : 'single';
        if (requested > MAX_TREMOLO_STROKES) {
          diagnostics.push(
            diagnostic(
              'info',
              'TREMOLO_STROKES_CLAMPED',
              `A <tremolo> with ${requested} strokes is drawn with ${MAX_TREMOLO_STROKES}; ` +
                'the bundled font has no glyph above three.',
              location,
            ),
          );
        }
        // A zero-stroke tremolo is not a mark at all.
        const clamped = Math.min(Math.max(requested, 1), MAX_TREMOLO_STROKES);
        if (requested > 0) tremoloStrokes = clamped;
        break;
      }
      case 'harmonic':
        // §9.26: any of <natural>, <artificial> or <base-pitch> means the
        // same thing to a reader -- a diamond head. The difference between
        // them is how the note is PRODUCED, which a fretboard shows by the
        // head alone.
        isHarmonic = true;
        break;
      case 'arpeggiate': {
        const direction = attrOf(el, 'direction');
        arpeggiate = direction === 'down' ? 'down' : 'up';
        break;
      }
      case 'non-arpeggiate':
        nonArpeggiate = true;
        break;
      case 'slide':
      case 'glissando':
        // Owned by parseNoteElement so the source kind is preserved.
        break;
      case 'tied':
      case 'technical':
        // Owned by parseNoteElement -- see this function's own doc comment.
        break;
      default:
        diagnostics.push(
          diagnostic(
            'info',
            'UNKNOWN_ELEMENT',
            `Ignored <notations><${el.tagName}> (not handled by the v2 parser).`,
            location,
          ),
        );
    }
  }

  return {
    notations: {
      articulations,
      ornaments,
      extensionMarks,
      ornamentAccidentals,
      wavyLineStarts,
      wavyLineStops,
      hasFermata,
      ...(tremoloStrokes !== undefined ? { tremoloStrokes } : {}),
      ...(tremoloType !== undefined ? { tremoloType } : {}),
      isHarmonic,
      ...(arpeggiate !== undefined ? { arpeggiate } : {}),
      nonArpeggiate,
      ...(fermataPlacement !== undefined ? { fermataPlacement } : {}),
      ...(fermataShape !== undefined ? { fermataShape } : {}),
      slurStarts,
      slurStops,
      tupletStart,
      tupletStop,
    },
    diagnostics,
  };
}

/**
 * Parses a `<note>`'s own `<beam>` hints (§10.4/§10.8). An unrecognized
 * value is dropped WITH a diagnostic rather than guessed at -- a wrong
 * beam hint silently changes how the music is grouped, which is a
 * musical error, not a cosmetic one.
 */
export function parseBeamHints(
  noteEl: Element,
  location: DiagnosticLocation,
): { beams: readonly BeamHint[]; diagnostics: readonly Diagnostic[] } {
  const els = childrenNamed(noteEl, 'beam');
  if (els.length === 0) return { beams: [], diagnostics: [] };

  const diagnostics: Diagnostic[] = [];
  const beams: BeamHint[] = [];
  for (const el of els) {
    const value = textOf(el);
    if (value !== undefined && BEAM_VALUES.has(value)) {
      beams.push({ number: numberedAttr(el), value: value as BeamHint['value'] });
    } else {
      diagnostics.push(
        diagnostic(
          'info',
          'UNSUPPORTED_BEAM_VALUE',
          `Ignored <beam>${value ?? ''}</beam>; expected begin, continue, end, forward hook or backward hook.`,
          location,
        ),
      );
    }
  }
  return { beams, diagnostics };
}

/**
 * Parses a `<note>`'s `<lyric>` syllables (§9.22/§10.4). A `<lyric>` with
 * no `<text>` at all (a bare `<extend/>` continuing a previous melisma is
 * the common real case) is kept with an empty string rather than dropped,
 * so the extend flag itself survives -- §10.7's no-silent-loss rule.
 */
export function parseLyrics(noteEl: Element): readonly LyricSyllable[] {
  const els = childrenNamed(noteEl, 'lyric');
  if (els.length === 0) return [];

  const lyrics: LyricSyllable[] = [];
  for (const el of els) {
    // A word split across notes can legally carry several <syllabic>/<text>
    // pairs in one <lyric> (an elision); joining their text keeps the
    // syllable whole instead of silently keeping only the first piece.
    const text = childrenNamed(el, 'text')
      .map((t) => textOf(t) ?? '')
      .join('');
    const rawSyllabic = textOf(firstChildNamed(el, 'syllabic'));
    const syllabic =
      rawSyllabic !== undefined && SYLLABIC_VALUES.has(rawSyllabic)
        ? (rawSyllabic as LyricSyllable['syllabic'])
        : undefined;
    lyrics.push({
      number: numberedAttr(el),
      ...(syllabic !== undefined ? { syllabic } : {}),
      text,
      extend: firstChildNamed(el, 'extend') !== undefined,
    });
  }
  return lyrics;
}

/**
 * style.ts — the one engraving-style surface a host may override.
 *
 * `notation-defaults/engraving-style.ts` holds the numbers; this module
 * turns that table into the single object a render reads, so a host can
 * change how the engine engraves without touching the engine's source:
 *
 *   renderFromMusicXml(xml, { config: { style: { stroke: { staff: 0.2 } } } })
 *
 * Three properties are deliberate, and each one is why this is a module
 * of its own rather than a field on the renderer:
 *
 *   - **One table.** Every line thickness, every ink gap and every glyph
 *     size the engine draws from lives in `ENGRAVING_STYLE`; `style` is a
 *     deep PARTIAL of that same table, so a new style number is reachable
 *     by construction and cannot be added to the drawing code without
 *     also existing here.
 *   - **Known overrides.** `resolveStyle` reports the dotted paths the
 *     caller actually set. The renderer needs that distinction: a stroke's
 *     precedence is the file's own `<line-width>`, then a style override,
 *     then the font's own `engravingDefaults`, then the built-in number.
 *     Without the set, a default style value would silently outrank the
 *     font the engine was handed.
 *   - **Never throws.** A theme is user input like a score file is: a bad
 *     value becomes a diagnostic on the render's own channel, exactly the
 *     rule `resolveConfigWithDiagnostics` follows for every other section.
 */

import { ENGRAVING_STYLE } from '../notation-defaults/engraving-style.js';
import type { ConfigDiagnostic } from './config.js';

/** The full style table, as `engraving-style.ts` declares it. */
export type EngravingStyle = typeof ENGRAVING_STYLE;

/**
 * The same table with every field optional at every depth.
 *
 * Sections in `ENGRAVING_STYLE` are either a number (the table's own
 * `spatiumMm`) or a flat object of numbers and booleans, so one level of
 * partiality per section is all a caller can express -- which keeps a
 * typo from being silently accepted as a deeper merge.
 */
export type DeepPartial<T> = {
  readonly [K in keyof T]?: T[K] extends number
    ? number
    : T[K] extends boolean
      ? boolean
      : T[K] extends object
        ? { readonly [P in keyof T[K]]?: T[K][P] }
        : never;
};

export type StyleConfig = DeepPartial<EngravingStyle>;

/** The style table a render actually reads, with every field resolved. */
export type ResolvedStyle = EngravingStyle;

export interface StyleResolution {
  /** The fully resolved table. Frozen; safe to share between renders. */
  readonly style: ResolvedStyle;
  /**
   * Dotted paths (`stroke.staff`, `articulation.distanceFromHead`) whose
   * value came from the caller rather than from the default table.
   *
   * A PARENT path counts: setting any field of `stroke` puts no parent
   * entry in this set, but setting `stroke` wholesale is not expressible
   * (`StyleConfig` is field-level), so each field the caller names is
   * recorded individually.
   */
  readonly overridden: ReadonlySet<string>;
}

/** One entry of the style table, as a dotted path and its default value. */
export interface StyleField {
  readonly path: string;
  readonly value: number | boolean;
}

/**
 * Every leaf in the style table, as a flat list.
 *
 * Used by the resolver and by validation, and exposed so a host can ask
 * what is themeable instead of reading the source. The top-level
 * `spatiumMm` scalar is included; section names are not.
 */
export function styleFields(style: ResolvedStyle = ENGRAVING_STYLE): readonly StyleField[] {
  const out: StyleField[] = [];
  for (const [section, value] of Object.entries(style)) {
    if (typeof value === 'number' || typeof value === 'boolean') {
      out.push({ path: section, value });
      continue;
    }
    if (value === null || typeof value !== 'object') continue;
    for (const [field, leaf] of Object.entries(value as Record<string, unknown>)) {
      if (typeof leaf === 'number' || typeof leaf === 'boolean') {
        out.push({ path: `${section}.${field}`, value: leaf });
      }
    }
  }
  return out;
}

const FIELD_BY_PATH: ReadonlyMap<string, StyleField> = new Map(
  styleFields().map((field) => [field.path, field]),
);

/** True when `path` is a real leaf of the style table (e.g. `stroke.staff`). */
export function isStylePath(path: string): boolean {
  return FIELD_BY_PATH.has(path);
}

/** The style table's default value at `path`, or `undefined` for an unknown path. */
export function styleDefault(path: string): number | boolean | undefined {
  return FIELD_BY_PATH.get(path)?.value;
}

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

/**
 * Merges a style override onto the default table.
 *
 * Field by field, per section: naming one stroke or one gap keeps every
 * other number at its house value. Unknown sections and unknown fields
 * are IGNORED here and reported by `styleDiagnostics` -- a resolver that
 * threw on a typo would take a whole render down over a cosmetic hint.
 */
export function resolveStyle(overrides?: StyleConfig): StyleResolution {
  const overridden = new Set<string>();
  if (overrides === undefined) {
    return { style: ENGRAVING_STYLE, overridden };
  }

  const merged: Record<string, unknown> = {};
  for (const [section, defaultValue] of Object.entries(ENGRAVING_STYLE)) {
    const override = (overrides as Record<string, unknown>)[section];
    if (typeof defaultValue === 'number') {
      if (typeof override === 'number' && Number.isFinite(override) && override >= 0) {
        merged[section] = override;
        overridden.add(section);
      } else {
        merged[section] = defaultValue;
      }
      continue;
    }
    if (defaultValue === null || typeof defaultValue !== 'object') {
      merged[section] = defaultValue;
      continue;
    }
    const sectionOut: Record<string, unknown> = { ...(defaultValue as Record<string, unknown>) };
    if (override !== null && typeof override === 'object') {
      for (const [field, value] of Object.entries(override as Record<string, unknown>)) {
        const defaults = defaultValue as Record<string, unknown>;
        if (!(field in defaults)) continue;
        const expected = defaults[field];
        if (typeof expected === 'boolean') {
          if (typeof value !== 'boolean') continue;
        } else if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
          // A value that fails validation is not applied at all: a
          // negative stroke width would otherwise reach the SVG as a
          // zero-width line, which looks like a rendering bug rather than
          // the bad config it is.
          continue;
        }
        sectionOut[field] = value;
        overridden.add(`${section}.${field}`);
      }
    }
    merged[section] = Object.freeze(sectionOut);
  }

  return { style: deepFreeze(merged) as ResolvedStyle, overridden };
}

/**
 * Everything wrong with a caller's style override, as config diagnostics.
 *
 * Codes match the rest of `config.ts` on purpose: a host that already
 * handles `UNKNOWN_CONFIG_FIELD` and `INVALID_CONFIG_VALUE` needs no new
 * branch for a bad style value. The `path` is always rooted at `style`.
 */
export function styleDiagnostics(overrides?: StyleConfig): readonly ConfigDiagnostic[] {
  if (overrides === undefined) return [];
  const out: ConfigDiagnostic[] = [];

  for (const [section, value] of Object.entries(overrides)) {
    const defaults = (ENGRAVING_STYLE as Record<string, unknown>)[section];
    if (defaults === undefined) {
      out.push({
        severity: 'warning',
        code: 'UNKNOWN_CONFIG_FIELD',
        path: `style.${section}`,
        message: `style has no section "${section}", so it was ignored.`,
      });
      continue;
    }
    if (typeof defaults === 'number') {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
        out.push({
          severity: 'warning',
          code: 'INVALID_CONFIG_VALUE',
          path: `style.${section}`,
          message: `style.${section} must be a non-negative number, but is ${JSON.stringify(value)}.`,
        });
      }
      continue;
    }
    if (value === null || typeof value !== 'object') {
      out.push({
        severity: 'warning',
        code: 'INVALID_CONFIG_VALUE',
        path: `style.${section}`,
        message: `style.${section} must be an object of style fields, but is ${JSON.stringify(value)}.`,
      });
      continue;
    }
    const sectionDefaults = defaults as Record<string, unknown>;
    for (const [field, fieldValue] of Object.entries(value as Record<string, unknown>)) {
      const path = `style.${section}.${field}`;
      if (!(field in sectionDefaults)) {
        out.push({
          severity: 'warning',
          code: 'UNKNOWN_CONFIG_FIELD',
          path,
          message: `${section} has no style field "${field}", so it was ignored.`,
        });
        continue;
      }
      const unwired = UNWIRED_STYLE_PATHS[`${section}.${field}`];
      if (unwired !== undefined) {
        out.push({
          severity: 'warning',
          code: 'UNSUPPORTED_STYLE_PATH',
          path,
          message: `${path} was accepted but nothing reads it yet (${unwired}).`,
        });
      }
      if (typeof sectionDefaults[field] === 'boolean') {
        if (typeof fieldValue !== 'boolean') {
          out.push({
            severity: 'warning',
            code: 'INVALID_CONFIG_VALUE',
            path,
            message: `${path} must be true or false, but is ${JSON.stringify(fieldValue)}.`,
          });
        }
        continue;
      }
      if (typeof fieldValue !== 'number' || !Number.isFinite(fieldValue) || fieldValue < 0) {
        out.push({
          severity: 'warning',
          code: 'INVALID_CONFIG_VALUE',
          path,
          message: `${path} must be a non-negative number, but is ${JSON.stringify(fieldValue)}.`,
        });
      }
    }
  }
  return out;
}

/**
 * Style paths a caller may set that change nothing yet, and why.
 *
 * `ENGRAVING_STYLE` is the engine's whole style surface, so every knob in
 * it is reachable from `config.style` by construction. A few of them are
 * not yet read by any drawing pass, and two kinds of silence are worse
 * than either fixing or dropping them:
 *
 * - **superseded** -- the same measurement is read from another path, and
 *   that other path is the one the drawing passes consult (a stem's width
 *   is `stroke.stem`, which is also the SMuFL key a font's own metadata
 *   answers to; `note.stemWidth` is the house number it was copied from).
 * - **not yet wired** -- a real engraving number the engine does not draw
 *   from yet.
 *
 * Both are reported by `styleDiagnostics` as `UNSUPPORTED_STYLE_PATH`
 * rather than accepted in silence, and `test/unit/style-coverage.test.js`
 * keeps this list exact in both directions: a path named here must still
 * be unread, and a path that stops being read must be added here.
 */
export const UNWIRED_STYLE_PATHS: Readonly<Record<string, string>> = Object.freeze({
  'staff.braceDistance': 'not yet wired: a brace sits at the system’s left edge',
  'staff.maxSystemDistance': 'not yet wired: page growth has no ceiling',
  'note.stemWidth': 'superseded by stroke.stem',
  'note.ledgerLineWidth': 'superseded by stroke.leger',
  'note.accidentalDistance': 'not yet wired: use note.accidentalNoteDistance',
  'note.smallNoteMag': 'not yet wired: a <note-size type="small"> note draws full size',
  'note.smallStaffMag': 'not yet wired: a cue staff draws at full size',
  'note.smallClefMag': 'not yet wired: a mid-staff clef draws at full size',
  'stem.slashPosition': 'not yet wired: a grace slash is part of its precomposed glyph',
  'stem.slashAngleDegrees': 'not yet wired: a grace slash is part of its precomposed glyph',
  'stem.slashThickness': 'not yet wired: a grace slash is part of its precomposed glyph',
  'barline.doubleWidth': 'superseded by stroke.thinBarline / stroke.thickBarline',
  'barline.endDistance': 'not yet wired: a final barline’s two lines use a fixed gap',
  'header.clefLeftMargin': 'not yet wired: the header uses headerLeadingPad',
  'header.keysigLeftMargin': 'not yet wired: the header uses headerLeadingPad',
  'header.timesigLeftMargin': 'not yet wired: the header uses headerLeadingPad',
  'header.clefKeyDistance':
    'not yet wired: header advances come from clefAdvance/keySignatureAdvance',
  'header.clefKeyRightMargin':
    'not yet wired: header advances come from clefAdvance/keySignatureAdvance',
  'header.midClefKeyRightMargin':
    'not yet wired: header advances come from clefAdvance/keySignatureAdvance',
  'header.clefTimesigDistance':
    'not yet wired: header advances come from clefAdvance/keySignatureAdvance',
  'header.keyTimesigDistance':
    'not yet wired: header advances come from clefAdvance/keySignatureAdvance',
  'header.clefBarlineDistance': 'not yet wired: the header’s own width is measured from its glyphs',
  'header.keyBarlineDistance': 'not yet wired: the header’s own width is measured from its glyphs',
  'header.timesigBarlineDistance':
    'not yet wired: the header’s own width is measured from its glyphs',
  'header.systemHeaderDistance':
    'not yet wired: systemHeaderMinStartOfSystemDistance is the one in use',
  'header.systemHeaderTimeSigDistance':
    'not yet wired: systemHeaderMinStartOfSystemDistance is the one in use',
  'header.systemHeaderMinStartOfSystemDistance': 'not yet wired',
  'header.systemTrailerRightMargin': 'not yet wired',
  'header.keysigAccidentalDistance': 'not yet wired: key accidentals use the glyphs’ own advances',
  'header.keysigNaturalDistance': 'not yet wired: key accidentals use the glyphs’ own advances',
  'barlineSpacing.noteBarDistance': 'not yet wired: barline padding comes from barlineSpacing',
  'barlineSpacing.barAccidentalDistance':
    'not yet wired: barline padding comes from barlineSpacing',
  'barlineSpacing.beginRepeatLeftMargin': 'not yet wired: a repeat sign sits on the barline',
  'slur.tieMidWidth': 'not yet wired: a tie uses the slur’s own lens',
  'slur.minTieLength': 'not yet wired: a tie’s arc height comes from its span',
  'articulation.distanceFromStem': 'not yet wired: marks clear the notehead’s own ink',
  'rest.naturalLineForFiveLineStaff':
    'not yet wired: rest lines come from rest.wholeRestLineOffset',
  // Copied into a module constant at load time. The drawing code reads that
  // constant, so the engine's own default is honoured but a host override is
  // frozen out -- the same silence as a missing reader, one step later. Each
  // becomes live when its draw call takes the value from `theme.style`.
  'staff.partDistance': 'frozen into DEFAULT_PART_GAP at load time',
  'note.ledgerLineLength': 'frozen into LEDGER_EXTENSION_FALLBACK at load time',
  'note.accidentalColumnClearance': 'frozen into DEFAULT_ACCIDENTAL_COLUMN_CLEARANCE at load time',
  'beam.minLength': 'frozen into BEAM_HOOK_LENGTH at load time',
  'barline.repeatDotUpperY': 'frozen into REPEAT_DOT_UPPER_Y at load time',
  'barline.repeatDotLowerY': 'frozen into REPEAT_DOT_LOWER_Y at load time',
  'measure.trailingMargin': 'frozen into MEASURE_TRAILING_MARGIN at load time',
  'ornament.inkGap': 'frozen into ORNAMENT_INK_GAP at load time',
  'fermata.inkGap': 'frozen into FERMATA_INK_GAP at load time',
  'marks.dynamicToHairpinGap': 'frozen into DYNAMIC_TO_HAIRPIN_GAP at load time',
  'marks.tempoGap': 'frozen into TEMPO_MARK_GAP at load time',
  'marks.tempoHeight': 'frozen into TEMPO_MARK_HEIGHT at load time',
  'marks.tempoNoteToEqualsGap': 'frozen into TEMPO_NOTE_TO_EQUALS_GAP at load time',
  'marks.barNumberGap': 'frozen into BAR_NUMBER_GAP at load time',
  'marks.chordSymbolStackClearance': 'frozen into CHORD_SYMBOL_STACK_CLEARANCE at load time',
  'marks.voltaBarNumberClearance': 'frozen into VOLTA_BAR_NUMBER_CLEARANCE at load time',
  'spans.tupletGap': 'frozen into TUPLET_GAP at load time',
  'spans.tupletNumberBracketGap': 'frozen into TUPLET_NUMBER_BRACKET_GAP at load time',
  'spans.arpeggioMargin': 'frozen into ARPEGGIO_MARGIN at load time',
  'spans.graceNoteGap': 'frozen into GRACE_NOTE_GAP at load time',
  'arpeggio.leanPerAmplitude': 'frozen into LEAN_PER_AMPLITUDE at load time',
  'arpeggio.minWaves': 'frozen into MIN_WAVES at load time',
  'voice.noteheadCollisionThreshold': 'frozen into NOTEHEAD_COLLISION_THRESHOLD at load time',
  'metronome.dotGap': 'frozen into DOT_GAP at load time',
  'lyric.hyphenRise': 'frozen into HYPHEN_RISE at load time',
  'lyric.extenderDrop': 'frozen into EXTENDER_DROP at load time',
  'tab.maskHalfHeight': 'frozen into MASK_HALF_HEIGHT at load time',
  'tab.maskPadding': 'frozen into MASK_PADDING at load time',
  'rest.toRestClearance': 'frozen into REST_TO_REST_CLEARANCE at load time',
  'rest.toChordClearance': 'frozen into REST_TO_CHORD_CLEARANCE at load time',
});

/** Reads a dotted style path from a resolved table. */
export function styleValueAt(style: ResolvedStyle, path: string): number | boolean | undefined {
  let node: unknown = style;
  for (const key of path.split('.')) {
    if (node === null || typeof node !== 'object') return undefined;
    node = (node as Record<string, unknown>)[key];
  }
  return typeof node === 'number' || typeof node === 'boolean' ? node : undefined;
}

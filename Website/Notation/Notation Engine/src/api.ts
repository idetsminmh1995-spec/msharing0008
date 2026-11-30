/**
 * Part S: the host contract.
 *
 * A host -- Notation Lab, the Video Engine, anything else -- talks to this
 * engine through `src/index.ts` and nothing else. This module names the
 * entry points that contract promises, so a rename or a deletion shows up
 * as a failing test rather than as a host that breaks on its next build.
 *
 * The version below is the CONTRACT version, not the package version: it
 * moves only when a host would have to change code.
 */
export const ENGINE_API_VERSION = '1.0';

export interface PublicApiEntry {
  readonly name: string;
  readonly kind: 'function' | 'value' | 'object';
  readonly group: PublicApiGroup;
  readonly runtime: 'server' | 'browser' | 'both';
  readonly summary: string;
}

export type PublicApiGroup =
  | 'parse'
  | 'render'
  | 'layout'
  | 'playback'
  | 'export'
  | 'diagnostics'
  | 'config'
  | 'font'
  | 'metadata'
  | 'semantics'
  | 'glyphs';

/**
 * Every entry point a host may rely on.
 *
 * `runtime` is the honest answer to "can this run in Node with an injected
 * DOMParser": `both` means yes, `browser` means it needs a real DOM, a
 * canvas, or Web Audio. Nothing in the engine requires a browser global at
 * import time.
 */
export const PUBLIC_API: readonly PublicApiEntry[] = [
  // parse
  {
    name: 'parseMusicXml',
    kind: 'function',
    group: 'parse',
    runtime: 'both',
    summary:
      'MusicXML text to a score; never throws on malformed input, reports diagnostics instead.',
  },
  {
    name: 'writeMusicXml',
    kind: 'function',
    group: 'parse',
    runtime: 'both',
    summary: 'Score back to MusicXML text.',
  },
  {
    name: 'roundTripMusicXml',
    kind: 'function',
    group: 'parse',
    runtime: 'both',
    summary: 'Write and re-read; report every field that did not survive.',
  },
  {
    name: 'diffScores',
    kind: 'function',
    group: 'parse',
    runtime: 'both',
    summary: 'Field-path difference between two scores.',
  },
  {
    name: 'isWriteStable',
    kind: 'function',
    group: 'parse',
    runtime: 'both',
    summary: 'Whether a second write of a re-read score is byte-identical.',
  },
  {
    name: 'parseMidiFile',
    kind: 'function',
    group: 'parse',
    runtime: 'both',
    summary: 'Standard MIDI file to events.',
  },
  {
    name: 'exportMxl',
    kind: 'function',
    group: 'export',
    runtime: 'both',
    summary: 'MusicXML plus assets into an MXL container.',
  },
  // render
  {
    name: 'renderFromMusicXml',
    kind: 'function',
    group: 'render',
    runtime: 'both',
    summary: 'MusicXML straight to SVG.',
  },
  {
    name: 'renderParsedMusicXml',
    kind: 'function',
    group: 'render',
    runtime: 'both',
    summary: 'An already-parsed score to SVG, without parsing it twice.',
  },
  {
    name: 'exportSvg',
    kind: 'function',
    group: 'export',
    runtime: 'both',
    summary: 'The rendered score as an SVG document.',
  },
  {
    name: 'exportPng',
    kind: 'function',
    group: 'export',
    runtime: 'browser',
    summary: 'Raster output; needs a canvas.',
  },
  {
    name: 'exportPdf',
    kind: 'function',
    group: 'export',
    runtime: 'browser',
    summary: 'PDF output; needs a canvas.',
  },
  // layout
  {
    name: 'computePageLayout',
    kind: 'function',
    group: 'layout',
    runtime: 'both',
    summary: 'Systems on pages, with the style applied.',
  },
  {
    name: 'computeSystemLayout',
    kind: 'function',
    group: 'layout',
    runtime: 'both',
    summary: 'One system, measure by measure.',
  },
  {
    name: 'computeScrollLayout',
    kind: 'function',
    group: 'layout',
    runtime: 'both',
    summary: 'One continuous row of systems.',
  },
  {
    name: 'computeStaffGeometry',
    kind: 'function',
    group: 'layout',
    runtime: 'both',
    summary: 'Staff lines, extents and distances.',
  },
  {
    name: 'measure',
    kind: 'function',
    group: 'layout',
    runtime: 'both',
    summary: 'Text metrics through an injected measurer.',
  },
  // playback
  {
    name: 'computePlaybackData',
    kind: 'function',
    group: 'playback',
    runtime: 'both',
    summary: 'Score to timed playback events.',
  },
  {
    name: 'buildTempoMap',
    kind: 'function',
    group: 'playback',
    runtime: 'both',
    summary: 'Tempo changes across the piece.',
  },
  {
    name: 'buildRepeatPlan',
    kind: 'function',
    group: 'playback',
    runtime: 'both',
    summary: 'Repeat and volta unfolding.',
  },
  {
    name: 'getEventStream',
    kind: 'function',
    group: 'playback',
    runtime: 'both',
    summary: 'Events in performance order.',
  },
  // export / diagnostics / config
  {
    name: 'validateConfig',
    kind: 'function',
    group: 'config',
    runtime: 'both',
    summary: 'A config with every default filled in, or the reasons it cannot be used.',
  },
  {
    name: 'NotationDefaults',
    kind: 'object',
    group: 'config',
    runtime: 'both',
    summary: 'The shipped defaults, including the engraving style table.',
  },
  {
    name: 'DEFAULT_CONFIG',
    kind: 'object',
    group: 'config',
    runtime: 'both',
    summary: 'The config every render starts from.',
  },
  {
    name: 'checkMeasureOverflow',
    kind: 'function',
    group: 'diagnostics',
    runtime: 'both',
    summary: 'Whether a measure holds more than its meter.',
  },
  // font
  {
    name: 'getGlyph',
    kind: 'function',
    group: 'font',
    runtime: 'both',
    summary: 'A glyph by SMuFL name, or undefined.',
  },
  {
    name: 'getFontInfo',
    kind: 'function',
    group: 'font',
    runtime: 'both',
    summary: 'The bundled music font and its version.',
  },
  {
    name: 'getEngravingDefault',
    kind: 'function',
    group: 'font',
    runtime: 'both',
    summary: 'One engraving default from the bundled font.',
  },
  {
    name: 'selectMusicFontMetrics',
    kind: 'function',
    group: 'font',
    runtime: 'both',
    summary: 'Choose the metrics provider for a font.',
  },
  // metadata / identity
  {
    name: 'parseIdentity',
    kind: 'function',
    group: 'metadata',
    runtime: 'both',
    summary: 'Work title, creators and rights from a file.',
  },
  {
    name: 'parseCredits',
    kind: 'function',
    group: 'metadata',
    runtime: 'both',
    summary: 'The title-page credits a file carries.',
  },
  {
    name: 'parseDefaults',
    kind: 'function',
    group: 'metadata',
    runtime: 'both',
    summary: 'The engraving the exporting program used.',
  },
  // glyphs (PLAN.md W.1/W.3/W.4)
  {
    name: 'glyphForNoteType',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: 'The notehead for a MusicXML note type, optionally shaped by <notehead>.',
  },
  {
    name: 'glyphForRest',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: 'The rest glyph for a rest type, or the whole-measure rest.',
  },
  {
    name: 'glyphForClef',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: 'The clef glyph for a sign, or a diagnostic when the octave clef is not drawn.',
  },
  {
    name: 'glyphForAccidental',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: 'The accidental glyph for a MusicXML accidental value.',
  },
  {
    name: 'glyphForArticulation',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: 'The articulation glyph for a name, or a diagnostic.',
  },
  {
    name: 'glyphForBarline',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: 'The barline glyph for a bar style.',
  },
  {
    name: 'glyphForFlagCount',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: 'The flag glyph for a flag count: one for an eighth, two for a sixteenth.',
  },
  {
    name: 'setGlyphUseRecorder',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: "Watches which artwork each drawn glyph comes from: the font, or this engine's own.",
  },
  {
    name: 'glyphMappingTables',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: 'Every mapping this engine knows, as data, so a host can audit coverage.',
  },
  {
    name: 'ORIGINAL_GLYPH_INVENTORY',
    kind: 'object',
    group: 'glyphs',
    runtime: 'both',
    summary:
      'Every glyph this engine defines, with its internal id, category and whether it is drawn yet.',
  },
  {
    name: 'originalGlyph',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: 'One glyph definition by internal id, or by its SMuFL name.',
  },
  {
    name: 'glyphInventorySummary',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: 'Counts by status and category, for a "what is supported" panel.',
  },
  {
    name: 'measureOriginalGlyph',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: "A glyph's ink box and advance, measured from its own geometry.",
  },
  {
    name: 'glyphMeasureCacheStats',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: 'How many glyph measurements were reused and how many were computed.',
  },
  {
    name: 'resetGlyphMeasureCacheStats',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: 'Zeroes the measurement cache counters, so a benchmark measures its own run.',
  },
  {
    name: 'originalGlyphLabel',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: "A glyph's own accessible name, from the inventory.",
  },
  {
    name: 'glyphCategoryAudit',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: 'Per-category completeness, computed from the inventory rather than declared.',
  },
  {
    name: 'createMSharingGlyphProvider',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: "The engine's own font-metrics provider, built from its own artwork.",
  },
  {
    name: 'registerMSharingGlyphProvider',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: 'Registers the engine\'s own provider under the name "M Sharing Glyphs".',
  },
  {
    name: 'renderOriginalGlyphSvg',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: 'One glyph as SVG markup at a position and staff size.',
  },
  {
    name: 'notDrawnDiagnostic',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary: 'The one wording for a glyph that exists in the plan and not in the ink.',
  },
  {
    name: 'missingOriginalGlyphDiagnostic',
    kind: 'function',
    group: 'glyphs',
    runtime: 'both',
    summary:
      'What a caller gets for a glyph that is not drawn: a diagnostic, not a substitute shape.',
  },
  {
    name: 'MSHARING_ENGRAVING_DEFAULTS',
    kind: 'object',
    group: 'glyphs',
    runtime: 'both',
    summary: "This engine's engraving defaults in staff spaces (stem, beam, line thicknesses).",
  },
  // semantics (PLAN.md U.1)
  {
    name: 'SEMANTIC_ATTRIBUTES',
    kind: 'object',
    group: 'semantics',
    runtime: 'both',
    summary: 'The attribute names the renderer writes: data-id on an event, data-page on a page.',
  },
  {
    name: 'eventRefId',
    kind: 'function',
    group: 'semantics',
    runtime: 'both',
    summary: 'The one id scheme shared by the SVG and the playback stream.',
  },
  {
    name: 'notationEventRef',
    kind: 'function',
    group: 'semantics',
    runtime: 'both',
    summary: 'An id back to part/measure/voice/event; undefined for an id that is not ours.',
  },
  {
    name: 'collectEventIds',
    kind: 'function',
    group: 'semantics',
    runtime: 'both',
    summary: 'Every event id in a rendered SVG, plus any duplicate.',
  },
  {
    name: 'scoreLabelFacts',
    kind: 'function',
    group: 'semantics',
    runtime: 'both',
    summary: 'The structured facts a host localizes an accessible label from.',
  },
  {
    name: 'scoreAccessibilityLabel',
    kind: 'function',
    group: 'semantics',
    runtime: 'both',
    summary: 'An English label for hosts that have no localization yet.',
  },

  // OMR boundary
  {
    name: 'validateOmrResult',
    kind: 'function',
    group: 'parse',
    runtime: 'both',
    summary: 'Check a recognition payload against the OMR contract.',
  },
  {
    name: 'importOmrResult',
    kind: 'function',
    group: 'parse',
    runtime: 'both',
    summary: 'Validate, then parse the recognised score.',
  },
  {
    name: 'OMR_CONTRACT_VERSION',
    kind: 'value',
    group: 'parse',
    runtime: 'both',
    summary: 'The OMR contract version this build speaks.',
  },
  {
    name: 'ENGINE_VERSION',
    kind: 'value',
    group: 'metadata',
    runtime: 'both',
    summary: 'The engine build version.',
  },
];

/** The public surface, grouped -- what a host author reads first. */
export function describePublicApi(): Readonly<Record<PublicApiGroup, readonly string[]>> {
  const groups: Record<PublicApiGroup, string[]> = {
    parse: [],
    render: [],
    layout: [],
    playback: [],
    export: [],
    diagnostics: [],
    config: [],
    font: [],
    metadata: [],
    semantics: [],
    glyphs: [],
  };
  for (const entry of PUBLIC_API) groups[entry.group].push(entry.name);
  return groups;
}

/** Every name the host contract promises, in declaration order. */
export function publicApiNames(): readonly string[] {
  return PUBLIC_API.map((entry) => entry.name);
}

/**
 * The build this contract belongs to, for a host's diagnostics banner.
 * `engineVersion` is passed in because it is declared by the barrel that
 * re-exports this module; taking it here would make the two import each
 * other for one string.
 */
export function describeEngineBuild(engineVersion: string): {
  readonly engineVersion: string;
  readonly apiVersion: string;
} {
  return { engineVersion, apiVersion: ENGINE_API_VERSION };
}

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoDir = path.resolve(packageDir, '..', '..');
const bundlePath = path.join(packageDir, 'dist', 'notation-engine.js');
const coveragePath = path.join(
  repoDir,
  'Notation',
  'Notation Plan',
  'Documentation',
  'Glyph-Coverage.md',
);
const outputPath = path.join(
  repoDir,
  'Notation',
  'Notation Plan',
  'Documentation',
  'Glyph-Architecture-Inventory.md',
);

function loadEngine() {
  const source = fs.readFileSync(bundlePath, 'utf8');
  const context = { console, globalThis: {} };
  vm.runInNewContext(source, context, { filename: bundlePath });
  const engine = context.NotationEngine ?? context.globalThis.NotationEngine;
  if (engine === undefined) throw new Error(`NotationEngine was not exported by ${bundlePath}`);
  return engine;
}

function coverageCounts() {
  const text = fs.readFileSync(coveragePath, 'utf8');
  const counts = new Map();
  for (const match of text.matchAll(/^\| `([^`]+)` \| (\d+) \|/gm)) {
    counts.set(match[1], Number(match[2]));
  }
  const summary = text.match(/(\d+) of (\d+) fixtures rendered/);
  const distinct = text.match(/\| distinct glyphs requested \| (\d+) \|/);
  const font = text.match(/\| still drawn from the font \| (\d+) \|/);
  return {
    counts,
    fixtures: summary === null ? 'unknown' : Number(summary[1]),
    distinct: distinct === null ? 'unknown' : Number(distinct[1]),
    font: font === null ? 'unknown' : Number(font[1]),
  };
}

const categoryContext = {
  accidental: 'MusicXML <alter>/<accidental>; key-signature accidental columns',
  articulation: 'MusicXML <notations><articulations>',
  barline: 'MusicXML <barline>/<bar-style>; repeat navigation',
  clef: 'MusicXML <clef> sign/line/octave-change',
  dynamic: 'MusicXML <direction><direction-type><dynamics>',
  flag: 'derived from note duration when unbeamed',
  notehead: 'MusicXML <note> type/<notehead>; percussion mapping overrides',
  ornament: 'MusicXML <notations><ornaments>',
  pedal: 'MusicXML <direction><pedal>',
  rest: 'MusicXML <rest> type and measure position',
  span: 'fitted renderer span or continuation; not a stamped glyph when unsupported',
  textSymbol: 'MusicXML harmony/lyrics/fingering/string-number/text or renderer text layer',
  timeSignature: 'MusicXML <time> and metronome/time-signature display',
  navigation: 'MusicXML <barline>/<direction> repeat and navigation marks',
  notation: 'MusicXML rehearsal/measure/octave notation and text-number layer',
  percussion: 'MusicXML unpitched/percussion display-step and instrument mapping',
  stringNumber: 'MusicXML <technical><string> guitar/bass string-number display',
  system: 'system/page layout staff, bracket, and continuation geometry',
};

const sourceByCategory = {
  accidental: 'geometry.ts → families.ts',
  articulation: 'geometry.ts → families.ts / symbols.ts',
  barline: 'geometry.ts → families.ts',
  clef: 'geometry.ts → families.ts',
  dynamic: 'geometry.ts → dynamics.ts',
  flag: 'geometry.ts → families.ts',
  notehead: 'geometry.ts → families.ts',
  ornament: 'geometry.ts → symbols.ts',
  pedal: 'geometry.ts → symbols.ts',
  rest: 'geometry.ts → families.ts',
  span: 'geometry.ts (planned/renderer-owned status)',
  textSymbol: 'geometry.ts → text-symbols.ts / numerals.ts',
  timeSignature: 'geometry.ts → numerals.ts / symbols.ts',
  navigation: 'geometry.ts → symbols.ts',
  notation: 'geometry.ts → numerals.ts / text-symbols.ts',
  percussion: 'geometry.ts → families.ts / symbols.ts',
  stringNumber: 'geometry.ts → numerals.ts',
  system: 'geometry.ts → families.ts / symbols.ts',
};

const testByCategory = {
  accidental: 'glyph-system.test.js; accidental.test.js; original-glyphs.test.js',
  articulation: 'glyph-system.test.js; render-from-musicxml.test.js; original-glyphs.test.js',
  barline: 'glyph-system.test.js; barline.test.js; original-glyphs.test.js',
  clef: 'glyph-system.test.js; clef-lines.test.js; original-glyphs.test.js',
  dynamic: 'glyph-system.test.js; dynamics-levels.test.js; original-glyphs.test.js',
  flag: 'glyph-system.test.js; flag.test.js; original-glyphs.test.js',
  notehead: 'glyph-system.test.js; notehead-selection.test.js; gm-drum tests; original-glyphs.test.js',
  ornament: 'glyph-system.test.js; articulations-ornaments.test.js; original-glyphs.test.js',
  pedal: 'glyph-system.test.js; render-from-musicxml.test.js; original-glyphs.test.js',
  rest: 'glyph-system.test.js; rest.test.js; original-glyphs.test.js',
  span: 'glyph-system.test.js; span-specific integration tests; visual snapshots',
  textSymbol: 'glyph-system.test.js; text-layer.test.js; original-glyphs.test.js',
  timeSignature: 'glyph-system.test.js; time-signature.test.js; glyph-source.test.js',
  navigation: 'glyph-system.test.js; barline.test.js; original-glyphs.test.js',
  notation: 'glyph-system.test.js; text-layer.test.js; original-glyphs.test.js',
  percussion: 'glyph-system.test.js; gm-drum tests; original-glyphs.test.js',
  stringNumber: 'glyph-system.test.js; tab-rendering.test.js; original-glyphs.test.js',
  system: 'glyph-system.test.js; staff-layout.test.js; original-glyphs.test.js',
};

function familyKey(glyph) {
  const [, family] = glyph.id.split('.');
  return family === 'textSymbol' ? 'textSymbol' : family;
}

function mappedContexts(engine, glyph) {
  const contexts = [];
  for (const [tableName, table] of Object.entries(engine.glyphMappingTables())) {
    for (const [key, id] of Object.entries(table)) {
      const mapped = engine.originalGlyph(id);
      if (mapped?.id === glyph.id) contexts.push(`${tableName}:${key}`);
    }
  }
  return contexts.length === 0 ? 'direct renderer/fixture lookup; no semantic table entry' : contexts.join(', ');
}

function buildMarkdown(engine) {
  const coverage = coverageCounts();
  const inventory = [...engine.ORIGINAL_GLYPH_INVENTORY];
  const summary = engine.glyphInventorySummary();
  const lines = [
    '# Glyph architecture and context inventory',
    '',
    'Generated by `npm run glyphs:architecture` from the current notation-engine bundle, Original registry, mapping tables, and `Glyph-Coverage.md`. Do not edit by hand; run the generator after changing the registry or coverage corpus.',
    '',
    '## Audit boundary',
    '',
    'This is an architecture/inventory audit, not a claim that every row is drawn. `implemented` means the registry has geometry and the renderer can draw it; `planned` means the required identity is recorded but no artwork is available; `unsupported` means the concept is intentionally owned by a fitted renderer span or is outside the stamped-glyph system. A source reference or SMuFL label alone never upgrades a row to implemented.',
    '',
    '## Current counts',
    '',
    `- Registry: **${summary.total} glyph definitions** — ${summary.byStatus.implemented} implemented, ${summary.byStatus.planned} planned, ${summary.byStatus.unsupported} unsupported.`,
    `- Fixture coverage: **${coverage.fixtures} fixtures rendered**, ${coverage.distinct} distinct glyphs requested, ${coverage.font} requested glyphs still drawn from the font in the Original coverage run.`,
    '- Coverage is corpus evidence, not an assertion that unrequested inventory entries are missing; planned/unsupported rows remain explicit below.',
    '',
    '## Production path inventory',
    '',
    '| Layer | Path | Responsibility | W.1 status |',
    '|---|---|---|---|',
    '| SMuFL vocabulary | `src/glyphs/data/glyphnames.json` | Public name/codepoint vocabulary used for interoperability checks; not Original artwork. | audited |',
    '| Bundled font metrics | `src/glyphs/data/bravura_metadata.json`, `bravura_font_metrics.json` | Bravura provider metrics and cmap coverage; current `font` source only. | retained for W.7/W.12 |',
    '| Provider contract | `src/glyphs/glyph-table.ts` | `MusicFontMetricsProvider`, active provider selection, Bravura default, diagnostics. | audited |',
    '| Original design grid | `src/glyphs/original/design.ts` | staff-space units, path measurement, shared primitives. | audited |',
    '| Original artwork registry | `src/glyphs/original/geometry.ts` and family modules | definitions, paths, status, SMuFL labels, anchors. | audited |',
    '| Original identity/provider | `src/glyphs/original/index.ts` | registry lookup, measured metrics, provider, SVG output, provenance export. | audited |',
    '| Semantic mapping | `src/glyphs/original/mapping.ts` | notation vocabulary to internal IDs or deterministic diagnostics. | audited |',
    '| Source selector | `src/render/glyph.ts` | `original` artwork path, `font` path, recorder, missing-glyph reporting. | audited |',
    '| MusicXML orchestration | `src/render-from-musicxml.ts` | selects font metrics, passes glyph source, calls note/rest/mark renderers. | audited |',
    '| Export embedding | `src/export/svg.ts` | embeds font CSS when the font source is exported; Original paths do not need it. | retained for W.7/W.12 |',
    '| Website bundle | `dist/notation-engine.js`, `Website/Website/assets/notation-engine.js` | generated runtime bundles; must match the source build. | audited |',
    '',
    '## Source selection and fallback contract',
    '',
    '| Config/source | Lookup | Missing behavior | Current evidence |',
    '|---|---|---|---|',
    '| `glyphs.source = "original"` | `originalGlyph()` → `renderOriginalGlyphSvg()` | no substitute; recorder marks `missing`, renderer reports `GLYPH_NOT_DRAWN`. | `glyph-source.test.js`, `original-glyphs.test.js` |',
    '| default / `glyphs.source = "font"` | active `MusicFontMetricsProvider` → `requireGlyph()`/font text | missing font glyph throws for required roles; Bravura is current default. | `font-metrics-provider.test.js`, `glyph-required.test.js` |',
    '| Original coverage run | recorder across fixture corpus | report distinguishes Original, font, and missing; current corpus reports 0 font fallback. | `Glyph-Coverage.md`, `glyph-source.test.js` |',
    '',
    '## Required-family inventory decisions',
    '',
    '| Family | Current decision | Registry evidence |',
    '|---|---|---|',
    '| clefs/staff | implemented where listed; C-clef line variants and octave clef entries are named; continuation/bracket variants remain separate planned rows. | `msharing.clef.*`, `msharing.system.*`, `Glyph-Inventory.md` |',
    '| noteheads/rests/rhythm | whole, half, filled, alternate heads, rests through 64th, flags, tremolo and augmentation dot are inventoried; grace slash entries exist; cue-size is a style/render context, not an invented glyph row. | `msharing.notehead.*`, `msharing.rest.*`, `msharing.flag.*`, `mapping.ts` |',
    '| accidentals/time/numerals | standard and supported microtonal accidentals plus time digits/common/cut are inventoried; octave/rehearsal/measure-number rows remain planned where geometry is absent. | `msharing.accidental.*`, `msharing.timeSignature.*`, planned `msharing.notation.*` |',
    '| articulation/dynamics/ornaments | supported marks and dynamic alphabet are inventoried; hairpins are fitted geometry and unsupported/remaining ornament rows are explicit. | `msharing.articulation.*`, `msharing.dynamic.*`, `msharing.ornament.*`, planned `msharing.span.hairpin` |',
    '| spans/navigation | slur/tie/tuplet/beam continuation are renderer-fitted rather than stamped glyphs; repeat/segno/coda are inventory entries; pedal/octave/gliss/arpeggio continuations remain planned. | `msharing.span.*`, `msharing.navigation.*` |',
    '| instruments | percussion clef and notehead families, guitar string numbers, pedal marks and grand-staff brace are inventoried; sticking/instrument labels/tab technique gaps remain planned. | `msharing.percussion.*`, `msharing.stringNumber.*`, `msharing.pedal.*`, fixtures and tests listed below |',
    '',
    '## Per-glyph linkage',
    '',
    '| ID | Status | SMuFL label | Design/source module | Source notation/context | Mapping evidence | Size/anchor evidence | Fixture count | Test evidence |',
    '|---|---|---|---|---|---|---|---:|---|',
  ];

  for (const glyph of inventory) {
    const smufl = glyph.smuflName ?? '—';
    const family = familyKey(glyph);
    const source = sourceByCategory[family] ?? sourceByCategory[glyph.category] ?? 'geometry.ts';
    const context = categoryContext[family] ?? categoryContext[glyph.category] ?? 'notation-engine context audit';
    const mapping = mappedContexts(engine, glyph);
    const anchors = glyph.anchors === undefined ? 'none declared' : Object.keys(glyph.anchors).join(', ');
    const fixtureCount = smufl === '—' ? 0 : coverage.counts.get(smufl) ?? 0;
    const sizeAnchor = `advance ${glyph.advanceWidth.toFixed(3)}sp; ${anchors}`;
    const test = testByCategory[family] ?? testByCategory[glyph.category] ?? 'glyph-system.test.js';
    lines.push(
      `| \`${glyph.id}\` | ${glyph.status} | ${smufl} | \`${source}\` | ${context} | ${mapping} | ${sizeAnchor} | ${fixtureCount} | ${test} |`,
    );
  }

  lines.push(
    '',
    '## W.1 interpretation and next gate',
    '',
    'The table is the authoritative W.1 audit output: every current registry definition has an identity, status, source module, notation context, mapping/call-site classification, size/anchor note, fixture count, and test family. Rows with zero fixture count are not silently treated as broken; they are candidates for W.8 fixture expansion or intentionally planned/unsupported entries. The next phase, W.2, may add richer registry metadata, but must not duplicate this audit or silently change the status meanings.',
    '',
  );
  return `${lines.join('\n')}\n`;
}

const output = buildMarkdown(loadEngine());
const check = process.argv.includes('--check');
if (check) {
  const current = fs.readFileSync(outputPath, 'utf8');
  if (current !== output) {
    console.error(`${path.relative(repoDir, outputPath)} is out of date.`);
    process.exit(1);
  }
  console.log(`${path.relative(repoDir, outputPath)} is current.`);
} else {
  fs.writeFileSync(outputPath, output);
  console.log(`Generated ${path.relative(repoDir, outputPath)}.`);
}

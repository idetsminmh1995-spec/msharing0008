import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const SMUFL_SPEC = JSON.parse(
  fs.readFileSync(new URL('../../src/glyphs/data/glyphnames.json', import.meta.url), 'utf8'),
);
const SOURCE_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  'src',
  'glyphs',
  'original',
);

const inventory = Array.from(NE.ORIGINAL_GLYPH_INVENTORY);
const implemented = inventory.filter((glyph) => glyph.status === 'implemented');

/**
 * PLAN.md Part W. The engine now has glyphs of its own -- geometry written
 * for this project, not artwork taken from a font. These tests hold the
 * three promises that makes possible, and hold them apart:
 *
 *   identity   every glyph has one stable id, and the inventory tells the
 *              truth about what is drawn
 *   geometry   a drawn glyph measures to a real, finite box
 *   contract   the provider answers from that geometry, and says nothing
 *              when it has nothing
 */
describe('W.1 every glyph has one identity, and the inventory is honest', () => {
  test('ids are unique and namespaced', () => {
    const ids = inventory.map((glyph) => glyph.id);
    assert.equal(
      new Set(ids).size,
      ids.length,
      `duplicates: ${ids.filter((id, i) => ids.indexOf(id) !== i)}`,
    );
    for (const id of ids) {
      assert.match(id, /^msharing\.[a-zA-Z0-9.]+$/, `${id} is not a namespaced internal id`);
    }
  });

  test('no two glyphs answer to the same SMuFL name', () => {
    const names = inventory.map((glyph) => glyph.smuflName).filter((name) => name !== undefined);
    assert.equal(new Set(names).size, names.length);
  });

  test('every declared SMuFL name and alias exists in the specification', () => {
    const invalid = [];
    for (const glyph of inventory) {
      for (const name of [glyph.smuflName, ...(glyph.smuflAliases ?? [])]) {
        if (name === undefined) continue;
        if (!Object.prototype.hasOwnProperty.call(SMUFL_SPEC, name)) {
          invalid.push(`${glyph.id} declares "${name}"`);
        }
      }
    }
    assert.deepEqual(
      invalid,
      [],
      `names absent from glyphnames.json: ${invalid.join('; ')}`,
    );
  });

  test('a glyph without a SMuFL name is custom, not invalid', () => {
    // A custom glyph claims no SMuFL name at all; the guard above must not
    // read that absence as a broken name. Only a NAME that is present has
    // to be real.
    const custom = inventory.filter((glyph) => glyph.smuflName === undefined);
    for (const glyph of custom) {
      assert.match(glyph.id, /^msharing\./, `${glyph.id} is neither custom nor named`);
      assert.equal(
        (glyph.smuflAliases ?? []).length,
        0,
        `${glyph.id} has no smuflName but declares aliases`,
      );
    }
    assert.ok(custom.length > 0, 'expected at least one custom glyph (the rectangle notehead)');
  });

  test('"implemented" means it has geometry, and "planned" means it does not', () => {
    for (const glyph of inventory) {
      const hasGeometry = (glyph.fills?.length ?? 0) + (glyph.strokes?.length ?? 0) > 0;
      if (glyph.status === 'implemented') {
        assert.ok(hasGeometry, `${glyph.id} claims to be drawn but has no paths`);
      } else {
        assert.equal(hasGeometry, false, `${glyph.id} is ${glyph.status} but carries paths`);
      }
    }
  });

  test('the summary counts the inventory it is given', () => {
    const summary = NE.glyphInventorySummary();
    assert.equal(summary.total, inventory.length);
    const counted = Object.values(summary.byStatus).reduce((total, n) => total + n, 0);
    assert.equal(counted, inventory.length);
  });

  test('every registry entry carries auditable geometry, metrics, context, and provenance references', () => {
    const validContexts = new Set([
      'staff',
      'note',
      'voice',
      'measure',
      'system',
      'stem',
      'text',
      'mixed-ink',
      'span',
    ]);
    for (const glyph of inventory) {
      assert.match(glyph.geometryReference, /^src\/glyphs\/original\/.+\.ts$/);
      assert.equal(glyph.metricsReference, 'measureOriginalGlyph');
      assert.ok(glyph.supportedContexts.length > 0, `${glyph.id} has no render context`);
      for (const context of glyph.supportedContexts) assert.ok(validContexts.has(context));
      assert.equal(glyph.provenanceReference, `original-glyph:${glyph.id}`);
      const record = NE.ORIGINAL_GLYPH_PROVENANCE.find((item) => item.glyphId === glyph.id);
      assert.ok(record, `${glyph.id} has no provenance record`);
      assert.equal(record.provenanceReference, glyph.provenanceReference);
    }
  });

  test('every category in the inventory is a declared category', () => {
    const declared = new Set([
      'clef',
      'notehead',
      'rest',
      'accidental',
      'flag',
      'articulation',
      'dynamic',
      'textSymbol',
      'ornament',
      'barline',
      'timeSignature',
      'pedal',
      'span',
    ]);
    for (const glyph of inventory) assert.ok(declared.has(glyph.category), glyph.id);
  });

  test('lookup works by internal id and by SMuFL name, and misses cleanly', () => {
    assert.equal(NE.originalGlyph('msharing.notehead.filled')?.id, 'msharing.notehead.filled');
    assert.equal(NE.originalGlyph('noteheadBlack')?.id, 'msharing.notehead.filled');
    assert.equal(NE.originalGlyph('no-such-glyph'), undefined);
  });
});

describe('W.2 a drawn glyph measures to a real box', () => {
  test('every drawn glyph has finite, non-degenerate bounds', () => {
    for (const glyph of implemented) {
      const measured = NE.measureOriginalGlyph(glyph);
      assert.ok(measured !== undefined, `${glyph.id} could not be measured`);
      const { bBoxSW, bBoxNE } = measured.bBox;
      for (const value of [...bBoxSW, ...bBoxNE]) {
        assert.ok(Number.isFinite(value), `${glyph.id} has a non-finite coordinate`);
      }
      assert.ok(bBoxNE[0] > bBoxSW[0], `${glyph.id} has no width`);
      assert.ok(bBoxNE[1] > bBoxSW[1], `${glyph.id} has no height`);
    }
  });

  test('a glyph fits its own advance width, with a small allowance for overhang', () => {
    for (const glyph of implemented) {
      const measured = NE.measureOriginalGlyph(glyph);
      const width = measured.bBox.bBoxNE[0] - measured.bBox.bBoxSW[0];
      assert.ok(
        width <= measured.advanceWidth + 0.5,
        `${glyph.id}: ink is ${width.toFixed(2)} wide but the advance is ${measured.advanceWidth}`,
      );
    }
  });

  test('declared anchors sit inside the ink, so a stem cannot attach to air', () => {
    for (const glyph of implemented) {
      const measured = NE.measureOriginalGlyph(glyph);
      for (const [name, [x, y]] of Object.entries(glyph.anchors ?? {})) {
        const { bBoxSW, bBoxNE } = measured.bBox;
        const slack = 0.02;
        assert.ok(
          x >= bBoxSW[0] - slack &&
            x <= bBoxNE[0] + slack &&
            y >= bBoxSW[1] - slack &&
            y <= bBoxNE[1] + slack,
          `${glyph.id}.${name} at (${x}, ${y}) is outside its ink box`,
        );
      }
    }
  });

  test('paths stay compact: no glyph needs more than sixty commands', () => {
    for (const glyph of implemented) {
      const measured = NE.measureOriginalGlyph(glyph);
      assert.ok(measured.commandCount <= 60, `${glyph.id}: ${measured.commandCount} commands`);
    }
  });

  test('paths use only the commands the measurer understands', () => {
    for (const glyph of implemented) {
      for (const path of [...(glyph.fills ?? []), ...(glyph.strokes ?? []).map((s) => s.path)]) {
        const commands = new Set(path.match(/[A-Za-z]/g) ?? []);
        for (const command of commands) {
          assert.ok(
            'MLCQZHV'.includes(command),
            `${glyph.id} uses unsupported command "${command}"`,
          );
        }
      }
    }
  });
});

describe('W.4 metrics and fitted-span attachment contracts', () => {
  test('every drawn glyph exposes complete geometry-derived metrics', () => {
    for (const glyph of implemented) {
      const measured = NE.measureOriginalGlyph(glyph);
      const { bBoxSW, bBoxNE } = measured.bBox;
      assert.equal(measured.leftSideBearing, bBoxSW[0], glyph.id);
      assert.equal(measured.rightSideBearing, glyph.advanceWidth - bBoxNE[0], glyph.id);
      assert.equal(measured.baselineOffset, 0, glyph.id);
      assert.equal(measured.ascent, bBoxNE[1], glyph.id);
      assert.equal(measured.descent, bBoxSW[1], glyph.id);
      assert.ok(measured.opticalCenter[0] >= bBoxSW[0]);
      assert.ok(measured.opticalCenter[0] <= bBoxNE[0]);
      assert.ok(measured.opticalCenter[1] >= bBoxSW[1]);
      assert.ok(measured.opticalCenter[1] <= bBoxNE[1]);
      assert.ok(measured.advanceWidth > 0, glyph.id);
    }
  });

  test('bearing and ascent/descent values are stable across repeated measurements', () => {
    for (const glyph of implemented) {
      const first = NE.measureOriginalGlyph(glyph);
      const second = NE.measureOriginalGlyph(glyph);
      assert.deepEqual(second, first, glyph.id);
    }
  });

  test('optical correction shifts the measured fallback center without changing ink bounds', () => {
    const definition = {
      id: 'msharing.test.optical-correction',
      category: 'notehead',
      status: 'implemented',
      description: 'A synthetic metric-contract glyph.',
      advanceWidth: 1,
      opticalCorrection: [0.1, -0.05],
      fills: ['M-0.5 -0.5L0.5 -0.5L0.5 0.5L-0.5 0.5Z'],
    };
    const measured = NE.measureOriginalGlyph(definition);
    assert.equal(measured.opticalCenter[0], 0.1);
    assert.equal(measured.opticalCenter[1], -0.05);
    assert.equal(measured.bBox.bBoxSW[0], -0.5);
    assert.equal(measured.bBox.bBoxSW[1], -0.5);
    assert.equal(measured.bBox.bBoxNE[0], 0.5);
    assert.equal(measured.bBox.bBoxNE[1], 0.5);
  });

  test('fitted span requirements name both endpoints and their owning layer', () => {
    const requirements = NE.ORIGINAL_SPAN_ATTACHMENT_REQUIREMENTS;
    assert.ok(requirements.length >= 7);
    const ids = new Set(requirements.map((requirement) => requirement.id));
    for (const id of ['slur', 'tie', 'tuplet', 'hairpin', 'pedal', 'octave-shift', 'glissando']) {
      assert.ok(ids.has(id), `missing ${id} attachment contract`);
    }
    for (const requirement of requirements) {
      assert.ok(requirement.start[1].length > 0);
      assert.ok(requirement.end[1].length > 0);
      assert.ok(['layout', 'renderer'].includes(requirement.owner));
      assert.ok(['fitted', 'planned'].includes(requirement.status));
      assert.ok(requirement.reason.length > 0);
    }
  });
});

describe('W.3 shared geometry keeps each glyph family visually coherent', () => {
  test('the octave G clef reuses the base clef skeleton and adds only its octave mark', () => {
    const gClef = NE.originalGlyph('msharing.clef.g');
    const octaveClef = NE.originalGlyph('msharing.clef.g.8vb');
    assert.deepEqual(octaveClef.fills, gClef.fills);
    assert.deepEqual(octaveClef.strokes.slice(0, gClef.strokes.length), gClef.strokes);
    assert.equal(octaveClef.strokes.length, gClef.strokes.length + 2);
    assert.ok(
      octaveClef.strokes.slice(gClef.strokes.length).every((stroke) => stroke.width === 0.09),
    );
  });

  test('cut time shares the common-time letter and adds one bar', () => {
    const common = NE.originalGlyph('msharing.timeSignature.common');
    const cut = NE.originalGlyph('msharing.timeSignature.cut');
    assert.equal(common.fills.length, 1);
    assert.equal(cut.fills[0], common.fills[0]);
    assert.equal(cut.fills.length, common.fills.length + 1);
    assert.notEqual(cut.fills[1], common.fills[0]);
  });

  test('a simplification cannot collapse visually distinct up/down noteheads', () => {
    const up = NE.originalGlyph('msharing.notehead.triangle');
    const down = NE.originalGlyph('msharing.notehead.triangleDown');
    assert.equal(up.advanceWidth, down.advanceWidth);
    assert.notDeepEqual(up.fills, down.fills);
  });

  test('compound glyphs keep disconnected fills and attached strokes in one SVG group', () => {
    const svg = NE.renderOriginalGlyphSvg('msharing.notehead.circleX', {
      x: 0,
      y: 0,
      size: 1,
    });
    assert.match(svg, /fill-rule="evenodd"/);
    assert.match(svg, /stroke-width="0\.1"/);
    assert.equal((svg.match(/<path\b/g) ?? []).length, 3);
  });

  test('the numeral family keeps one pen and a shared advance width', () => {
    const numerals = inventory.filter((glyph) =>
      /^msharing\.timeSignature\.[0-9]$/.test(glyph.id),
    );
    assert.equal(numerals.length, 10);
    assert.ok(numerals.every((glyph) => glyph.advanceWidth === 0.9));
    const widths = new Set(
      numerals.flatMap((glyph) => (glyph.strokes ?? []).map((stroke) => stroke.width)),
    );
    assert.deepEqual([...widths], [0.26]);
  });
});

describe('W.3 the provider answers from our geometry, and admits when it cannot', () => {
  const provider = NE.createMSharingGlyphProvider();

  test('it presents itself as this engine, verified, with a version', () => {
    assert.equal(provider.fontName, 'M Sharing Glyphs');
    assert.equal(provider.verified, true);
    assert.ok(provider.fontVersion.length > 0);
  });

  test('a glyph it draws returns the same box the measurer reports', () => {
    for (const glyph of implemented) {
      const info = provider.glyph(glyph.id);
      assert.ok(info !== undefined, `${glyph.id} missing from the provider`);
      const measured = NE.measureOriginalGlyph(glyph);
      assert.equal(info.bBox.bBoxSW.join(','), measured.bBox.bBoxSW.join(','));
      assert.equal(info.bBox.bBoxNE.join(','), measured.bBox.bBoxNE.join(','));
      assert.equal(info.advanceWidth, glyph.advanceWidth);
    }
  });

  test('it never hands back a font character -- these glyphs are geometry', () => {
    for (const glyph of implemented) {
      assert.equal(provider.glyph(glyph.id).char, '');
      assert.equal(provider.glyph(glyph.id).codepoint, '');
    }
  });

  test('a glyph with no ink measures to nothing, never to a guess', () => {
    // The inventory has no undrawn entries left, so the rule is tested on a
    // definition that has no geometry -- which is what "planned" means.
    const planned = {
      id: 'msharing.test.planned',
      category: 'rest',
      status: 'planned',
      description: 'A glyph with a name and no ink.',
      advanceWidth: 1,
    };
    assert.equal(NE.measureOriginalGlyph(planned), undefined);
    assert.equal(provider.glyph('not-a-glyph'), undefined);
    assert.equal(NE.originalGlyph('msharing.timeSignature.digits'), undefined);
  });

  test('engraving defaults are numbers this engine chose', () => {
    const defaults = provider.engravingDefaults();
    assert.ok(defaults.stemThickness > 0);
    assert.ok(defaults.staffLineThickness > 0);
    assert.equal(provider.engravingDefault('stemThickness'), defaults.stemThickness);
    assert.equal(provider.engravingDefault('nonsense'), undefined);
  });

  test('the provider can be registered under its own name, next to any other', () => {
    const registered = NE.registerMSharingGlyphProvider();
    assert.equal(registered.fontName, 'M Sharing Glyphs');
    assert.equal(NE.musicFontMetricsFor('m sharing glyphs')?.fontName, 'M Sharing Glyphs');
    assert.ok(NE.registeredMusicFontMetrics().length >= 2, 'the bundled provider is still there');
  });

  test('a missing glyph produces a diagnostic that says which case it is', () => {
    const planned = NE.notDrawnDiagnostic('"msharing.test.planned" is planned but not drawn yet.');
    assert.equal(planned.code, 'GLYPH_NOT_DRAWN');
    assert.equal(planned.severity, 'warning');
    assert.match(planned.message, /planned but not drawn/);

    const unknown = NE.missingOriginalGlyphDiagnostic('not-a-glyph');
    assert.equal(unknown.code, 'GLYPH_NOT_DRAWN');
    assert.match(unknown.message, /No glyph named/);
  });
});

describe('W.4 one glyph renders deterministically at any size', () => {
  test('the markup names the glyph and flips the axis exactly once', () => {
    const svg = NE.renderOriginalGlyphSvg('msharing.notehead.filled', { x: 10, y: 20, size: 8 });
    assert.match(svg, /^<g data-glyph="noteheadBlack" data-original-id="msharing\.notehead\.filled"/);
    assert.match(svg, /translate\(10 20\) scale\(8 -8\)/);
    assert.match(svg, /<path d="M/);
  });

  test('the same call twice gives the same bytes', () => {
    const once = NE.renderOriginalGlyphSvg('msharing.clef.g', { x: 0, y: 0, size: 10 });
    const twice = NE.renderOriginalGlyphSvg('msharing.clef.g', { x: 0, y: 0, size: 10 });
    assert.equal(once, twice);
  });

  test('size scales the transform, not the geometry', () => {
    const small = NE.renderOriginalGlyphSvg('msharing.rest.quarter', { x: 0, y: 0, size: 4 });
    const large = NE.renderOriginalGlyphSvg('msharing.rest.quarter', { x: 0, y: 0, size: 16 });
    const pathOf = (svg) => /d="([^"]+)"/.exec(svg)[1];
    assert.equal(pathOf(small), pathOf(large), 'one geometry, many sizes');
    assert.match(large, /scale\(16 -16\)/);
  });

  test('attributes are escaped rather than pasted in', () => {
    const svg = NE.renderOriginalGlyphSvg('msharing.augmentationDot', {
      x: 0,
      y: 0,
      size: 1,
      attributes: { 'data-id': 'a"b' },
    });
    assert.match(svg, /data-id="a&quot;b"/);
  });

  test('a glyph that does not exist renders nothing at all', () => {
    assert.equal(
      NE.renderOriginalGlyphSvg('msharing.glyph.that.does.not.exist', { x: 0, y: 0, size: 8 }),
      undefined,
    );
  });

  test('a small staff drawn from these glyphs is well-formed SVG', () => {
    const domParser = new (testDomParser())();
    const size = 8;
    const glyphs = [
      ['msharing.clef.g', 12, 40],
      ['msharing.notehead.filled', 60, 44],
      ['msharing.rest.quarter', 90, 44],
      ['msharing.accidental.sharp', 120, 36],
      ['msharing.barline.final', 150, 40],
    ]
      .map(([id, x, y]) => NE.renderOriginalGlyphSvg(id, { x, y, size }))
      .join('');
    const doc = domParser.parseFromString(
      `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="80">${glyphs}</svg>`,
      'image/svg+xml',
    );
    assert.equal(doc.querySelectorAll('parsererror').length, 0, 'the markup must parse');
    assert.equal(doc.querySelectorAll('g[data-glyph]').length, 5);
    for (const group of doc.querySelectorAll('g[data-glyph]')) {
      assert.ok(
        group.querySelectorAll('path').length > 0,
        `${group.getAttribute('data-glyph')} drew nothing`,
      );
    }
  });
});

describe('W.5 notation vocabulary maps to glyph ids in one place', () => {
  const tables = NE.glyphMappingTables();

  test('every table entry names a glyph the inventory actually holds', () => {
    for (const [tableName, table] of Object.entries(tables)) {
      for (const [key, glyphId] of Object.entries(table)) {
        if (glyphId === '') continue;
        assert.ok(
          NE.originalGlyph(glyphId) !== undefined,
          `${tableName}.${key} -> ${glyphId} is not in the inventory`,
        );
      }
    }
  });

  test('every entry resolves the way the table says: drawn means drawn, planned means refused', () => {
    const resolvers = {
      noteheadByType: (key) => NE.glyphForNoteType(key),
      noteheadByShape: (key) => NE.glyphForNoteType('quarter', key),
      restByType: (key) => NE.glyphForRest(key),
      clefBySign: (key) => NE.glyphForClef(key),
      accidentalByValue: (key) => NE.glyphForAccidental(key),
      articulationByName: (key) => NE.glyphForArticulation(key),
      barlineByStyle: (key) => NE.glyphForBarline(key),
      flagByCount: (key) => NE.glyphForFlagCount(Number(key)),
      dynamicByName: (key) => NE.glyphForDynamic(key),
      navigationByName: (key) => NE.glyphForNavigation(key),
    };
    for (const [tableName, table] of Object.entries(tables)) {
      const resolve = resolvers[tableName];
      assert.ok(resolve !== undefined, `no resolver for ${tableName}`);
      for (const [key, glyphId] of Object.entries(table)) {
        if (glyphId === '') continue;
        const glyph = NE.originalGlyph(glyphId);
        const answer = resolve(key);
        if (glyph.status === 'implemented') {
          assert.equal(answer.ok, true, `${tableName}.${key} should resolve to ${glyphId}`);
          assert.equal(answer.glyphId, glyphId);
        } else {
          assert.equal(
            answer.ok,
            false,
            `${tableName}.${key} -> ${glyphId} is ${glyph.status} but resolved`,
          );
          assert.equal(answer.diagnostic.code, 'GLYPH_NOT_DRAWN');
        }
      }
    }
  });

  test('a note type selects its notehead, and a shape overrides the type', () => {
    assert.equal(NE.glyphForNoteType('whole').glyphId, 'msharing.notehead.whole');
    assert.equal(NE.glyphForNoteType('half').glyphId, 'msharing.notehead.half');
    assert.equal(NE.glyphForNoteType('quarter').glyphId, 'msharing.notehead.filled');
    assert.equal(NE.glyphForNoteType('16th').glyphId, 'msharing.notehead.filled');
    assert.equal(NE.glyphForNoteType('breve').glyphId, 'msharing.notehead.doubleWhole');
    assert.equal(NE.glyphForNoteType('quarter', 'x').glyphId, 'msharing.notehead.x');
    assert.equal(NE.glyphForNoteType('whole', 'diamond').glyphId, 'msharing.notehead.diamond');
  });

  test('a note with no type has no glyph, and says so', () => {
    const answer = NE.glyphForNoteType(undefined);
    assert.equal(answer.ok, false);
    assert.equal(answer.diagnostic.code, 'GLYPH_NOT_DRAWN');
  });

  test('rests map by type through the sixty-fourth, and shorter is refused', () => {
    assert.equal(NE.glyphForRest('half').glyphId, 'msharing.rest.half');
    assert.equal(NE.glyphForRest(undefined, true).glyphId, 'msharing.rest.whole');
    assert.equal(NE.glyphForRest('32nd').glyphId, 'msharing.rest.thirtySecond');
    assert.equal(NE.glyphForRest('64th').glyphId, 'msharing.rest.sixtyFourth');
    const missing = NE.glyphForRest('128th');
    assert.equal(missing.ok, false);
    assert.equal(missing.diagnostic.code, 'GLYPH_NOT_DRAWN');
  });

  test('clefs map by sign, and an octave clef has its own artwork', () => {
    assert.equal(NE.glyphForClef('G').glyphId, 'msharing.clef.g');
    assert.equal(NE.glyphForClef('F').glyphId, 'msharing.clef.f');
    assert.equal(NE.glyphForClef('C').glyphId, 'msharing.clef.c');
    assert.equal(NE.glyphForClef('percussion').glyphId, 'msharing.clef.percussion');
    assert.equal(NE.glyphForClef('G', -1).glyphId, 'msharing.clef.g.8vb');
    // The 8va clef is its own artwork: answering it with the 8vb sign would
    // transpose a part the wrong way and still look right.
    assert.equal(NE.glyphForClef('G', 1).glyphId, 'msharing.clef.g.8va');
  });

  test('accidentals, articulations and barlines answer with drawn glyphs', () => {
    assert.equal(NE.glyphForAccidental('sharp').glyphId, 'msharing.accidental.sharp');
    assert.equal(NE.glyphForAccidental('flat-flat').glyphId, 'msharing.accidental.doubleFlat');
    assert.equal(NE.glyphForArticulation('staccato').glyphId, 'msharing.articulation.staccato');
    assert.equal(NE.glyphForArticulation('fermata').glyphId, 'msharing.articulation.fermata');
    assert.equal(NE.glyphForBarline(undefined).glyphId, 'msharing.barline.regular');
    assert.equal(NE.glyphForBarline('light-light').glyphId, 'msharing.barline.double');
    assert.equal(NE.glyphForBarline('light-heavy').glyphId, 'msharing.barline.final');
    assert.equal(NE.glyphForAugmentationDot().glyphId, 'msharing.augmentationDot');
  });

  test('values this engine has no answer for get a diagnostic, never a near-neighbour glyph', () => {
    for (const answer of [
      NE.glyphForAccidental('so-far-sharp'),
      NE.glyphForAccidental('undefined-accidental'),
      NE.glyphForArticulation('spiccato'),
      NE.glyphForArticulation('doit'),
      NE.glyphForBarline('dashed'),
      NE.glyphForBarline('tick'),
      NE.glyphForFlagCount(5),
      NE.glyphForFlagCount(0),
    ]) {
      assert.equal(answer.ok, false);
      assert.equal(answer.diagnostic.code, 'GLYPH_NOT_DRAWN');
      assert.ok(answer.diagnostic.message.includes('No glyph for'), answer.diagnostic.message);
    }
  });

  test('flags are counted, up to the four this engine draws', () => {
    assert.equal(NE.glyphForFlagCount(1).glyphId, 'msharing.flag.eighth');
    assert.equal(NE.glyphForFlagCount(2).glyphId, 'msharing.flag.sixteenth');
    assert.equal(NE.glyphForFlagCount(3).glyphId, 'msharing.flag.thirtySecond');
    assert.equal(NE.glyphForFlagCount(4).glyphId, 'msharing.flag.sixtyFourth');
    const fifth = NE.glyphForFlagCount(5);
    assert.equal(fifth.ok, false);
    assert.equal(fifth.diagnostic.code, 'GLYPH_NOT_DRAWN');
  });

  test('dynamics and navigation signs resolve, and the ladder stops where it stops', () => {
    const ladder = [
      ['pppppp', 'msharing.dynamic.pianissississississimo'],
      ['ppppp', 'msharing.dynamic.pianississississimo'],
      ['pppp', 'msharing.dynamic.pianissississimo'],
      ['ppp', 'msharing.dynamic.pianississimo'],
      ['pp', 'msharing.dynamic.pianissimo'],
      ['p', 'msharing.dynamic.piano'],
      ['mp', 'msharing.dynamic.mezzoPiano'],
      ['mf', 'msharing.dynamic.mezzoForte'],
      ['f', 'msharing.dynamic.forte'],
      ['ff', 'msharing.dynamic.fortissimo'],
      ['fff', 'msharing.dynamic.fortississimo'],
      ['ffff', 'msharing.dynamic.fortissississimo'],
      ['fffff', 'msharing.dynamic.fortississississimo'],
      ['ffffff', 'msharing.dynamic.fortissississississimo'],
      ['sf', 'msharing.dynamic.sforzando'],
      ['sfp', 'msharing.dynamic.sforzandoPiano'],
      ['sfpp', 'msharing.dynamic.sforzandoPianissimo'],
      ['fp', 'msharing.dynamic.fortePiano'],
      ['rf', 'msharing.dynamic.rinforzando'],
      ['sfz', 'msharing.dynamic.sforzato'],
      ['sffz', 'msharing.dynamic.sforzatoFF'],
      ['fz', 'msharing.dynamic.forzando'],
      ['pf', 'msharing.dynamic.pianoForte'],
      ['sfzp', 'msharing.dynamic.sforzatoPiano'],
    ];
    for (const [name, id] of ladder) assert.equal(NE.glyphForDynamic(name).glyphId, id, name);
    assert.equal(NE.glyphForDynamic('niente').glyphId, 'msharing.dynamic.niente');
    assert.equal(NE.glyphForNavigation('segno').glyphId, 'msharing.navigation.segno');
    assert.equal(NE.glyphForNavigation('coda').glyphId, 'msharing.navigation.coda');
    // A name the ladder does not carry still misses: the family grew, it did
    // not become a catch-all.
    for (const answer of [
      NE.glyphForDynamic('ppppppp'),
      NE.glyphForDynamic('fffp'),
      NE.glyphForNavigation('dal-segno'),
    ]) {
      assert.equal(answer.ok, false);
      assert.equal(answer.diagnostic.code, 'GLYPH_NOT_DRAWN');
    }
  });
});

describe('W.6 the artwork is ours, and the source says so', () => {
  const sources = fs
    .readdirSync(SOURCE_DIR)
    .filter((name) => name.endsWith('.ts'))
    .map((name) => ({ name, text: fs.readFileSync(path.join(SOURCE_DIR, name), 'utf8') }));

  test('no source file mentions another font or links to one', () => {
    for (const { name, text } of sources) {
      assert.doesNotMatch(text, /bravura/i, `${name} references Bravura`);
      assert.doesNotMatch(text, /https?:\/\//, `${name} links to an external resource`);
      assert.doesNotMatch(text, /\.(otf|ttf|woff2?)\b/i, `${name} references a font binary`);
    }
  });

  test('no source file reads a font file or parses font metadata', () => {
    for (const { name, text } of sources) {
      assert.doesNotMatch(
        text,
        /readFileSync|fetch\(|arrayBuffer\(/,
        `${name} reads an external asset`,
      );
    }
  });

  test('the inventory document is generated from these definitions', () => {
    const doc = fs.readFileSync(
      path.join(
        SOURCE_DIR,
        '..',
        '..',
        '..',
        '..',
        'Notation Plan',
        'Documentation',
        'Glyph-Inventory.md',
      ),
      'utf8',
    );
    for (const glyph of inventory) {
      assert.ok(
        doc.includes(`\`${glyph.id}\``),
        `${glyph.id} is missing from the inventory document`,
      );
    }
  });
});

describe('W.9 a measurement is computed once and reused, and never shared mutably', () => {
  test('the second measurement of the same glyph is a cache hit', () => {
    // A fresh object, so the shared inventory cache cannot already hold it.
    const glyph = { ...implemented[0], id: 'msharing.test.cache-hit' };
    NE.resetGlyphMeasureCacheStats();
    NE.measureOriginalGlyph(glyph);
    NE.measureOriginalGlyph(glyph);
    NE.measureOriginalGlyph(glyph);
    const stats = NE.glyphMeasureCacheStats();
    assert.equal(stats.misses, 1, 'the glyph was measured more than once');
    assert.equal(stats.hits, 2, 'the later calls did not reuse the first measurement');
  });

  test('a cached measurement equals a fresh one, to the last digit', () => {
    const glyph = implemented[0];
    const first = NE.measureOriginalGlyph(glyph);
    const second = NE.measureOriginalGlyph(glyph);
    assert.deepEqual(second, first);
  });

  test('a caller cannot corrupt the cache by writing into what it was given', () => {
    const measured = NE.measureOriginalGlyph(implemented[0]);
    assert.throws(() => {
      measured.bBox.bBoxNE[0] = 999;
    }, TypeError);
    const again = NE.measureOriginalGlyph(implemented[0]);
    assert.notEqual(again.bBox.bBoxNE[0], 999);
  });

  test('two definitions that share an id do not share a measurement', () => {
    const a = { ...implemented[0], id: 'msharing.test.same-id-a' };
    const b = { ...implemented[0], id: 'msharing.test.same-id-a', advanceWidth: 9 };
    assert.equal(NE.measureOriginalGlyph(a).advanceWidth, a.advanceWidth);
    assert.equal(NE.measureOriginalGlyph(b).advanceWidth, 9);
  });

  test('drawing a score measures each glyph once, not once per note', () => {
    const xml = fs.readFileSync(
      path.join(SOURCE_DIR, '..', '..', '..', 'test', 'fixtures', 'musicxml', 'beamed-eighths.musicxml'),
      'utf8',
    );
    NE.resetGlyphMeasureCacheStats();
    NE.renderFromMusicXml(xml, { domParser: testDomParser(), config: { glyphs: { source: 'original' } } });
    const stats = NE.glyphMeasureCacheStats();
    assert.ok(stats.hits > 0, 'no measurement was reused while drawing one page');
    assert.ok(stats.misses <= inventory.length, 'measured more distinct glyphs than exist');
  });
});

describe('W.9/U.1 a glyph can name itself for a screen reader, and the page still belongs to the host', () => {
  test('the inventory supplies a label for every drawn glyph', () => {
    for (const glyph of implemented) {
      const label = NE.originalGlyphLabel(glyph.id);
      assert.equal(typeof label, 'string', `${glyph.id} has no label`);
      assert.ok(label.length > 0, `${glyph.id} has an empty label`);
    }
  });

  test('an unknown glyph has no label, rather than an invented one', () => {
    assert.equal(NE.originalGlyphLabel('msharing.nope.not-a-glyph'), undefined);
  });

  test('drawing without a label adds no title, no role and no aria-label', () => {
    const svg = NE.renderOriginalGlyphSvg(implemented[0].id, { x: 0, y: 0, size: 1 });
    assert.doesNotMatch(svg, /<title>|role="img"|aria-label/);
  });

  test('a label becomes a title and an aria-label, escaped', () => {
    const svg = NE.renderOriginalGlyphSvg(implemented[0].id, {
      x: 0,
      y: 0,
      size: 1,
      label: 'Staccato <above> & "short"',
    });
    assert.match(svg, /role="img"/);
    assert.match(svg, /<title>Staccato &lt;above&gt; &amp; "short"<\/title>/);
    assert.match(svg, /aria-label="Staccato &lt;above&gt; &amp; &quot;short&quot;"/);
  });

  test('a host-supplied label wins over the inventory one', () => {
    const svg = NE.renderOriginalGlyphSvg(implemented[0].id, { x: 0, y: 0, size: 1, label: 'မှတ်ချက်' });
    assert.match(svg, /aria-label="မှတ်ချက်"/);
  });
});

describe('W.9 a category cannot claim to be complete while it has a hole', () => {
  test('completeness is computed from the inventory', () => {
    for (const entry of NE.glyphCategoryAudit()) {
      assert.equal(
        entry.complete,
        entry.planned === 0 && entry.unsupported === 0,
        `${entry.category} disagrees with its own counts`,
      );
      assert.equal(entry.total, entry.implemented + entry.planned + entry.unsupported);
    }
  });

  test('the span category is the one honest hole, and says so', () => {
    const span = NE.glyphCategoryAudit().find((entry) => entry.category === 'span');
    assert.ok(span, 'no span category in the audit');
    assert.equal(span.complete, false);
    // A slur or a hairpin is drawn by the span renderer, so no span entry may
    // claim glyph artwork; each is either planned or declared unsupported.
    assert.equal(span.implemented, 0, 'a span is not a glyph');
    assert.equal(span.planned + span.unsupported, span.total);
  });

  test('the dynamics category is complete, and every level it names has artwork', () => {
    const dynamics = NE.glyphCategoryAudit().find((entry) => entry.category === 'dynamic');
    assert.equal(dynamics.complete, true);
    assert.equal(dynamics.total, 26, 'the engine maps 26 dynamic levels');
  });
});

describe('W.12 the dynamic family is one pen, composed letter by letter', () => {
  test('every dynamic level the renderer can ask for has artwork', () => {
    const names = [
      'dynamicPPPPPP', 'dynamicPPPPP', 'dynamicPPPP', 'dynamicPPP', 'dynamicPP', 'dynamicPiano',
      'dynamicMP', 'dynamicMF', 'dynamicForte', 'dynamicFF', 'dynamicFFF', 'dynamicFFFF',
      'dynamicFFFFF', 'dynamicFFFFFF', 'dynamicSforzando', 'dynamicSforzandoPiano',
      'dynamicSforzandoPianissimo', 'dynamicFortePiano', 'dynamicRinforzando', 'dynamicRinforzando1',
      'dynamicSforzato',
      'dynamicSforzatoFF', 'dynamicForzando', 'dynamicNiente', 'dynamicPF', 'dynamicSforzatoPiano',
    ];
    const missing = names.filter((name) => NE.originalGlyph(name) === undefined);
    assert.deepEqual(missing, []);
  });

  test('every letter in the family is drawn with the same stroke', () => {
    const widths = new Set();
    for (const glyph of inventory.filter((entry) => entry.category === 'dynamic')) {
      for (const stroke of glyph.strokes ?? []) widths.add(stroke.width);
    }
    assert.equal(widths.size, 1, `dynamics use ${widths.size} stroke widths`);
  });

  test('a longer word is wider, and the anchor stays in the middle of it', () => {
    const p = NE.originalGlyph('dynamicPiano');
    const ppp = NE.originalGlyph('dynamicPPP');
    assert.ok(ppp.advanceWidth > p.advanceWidth);
    for (const glyph of [p, ppp]) {
      assert.ok(
        Math.abs(glyph.anchors.dynamicCenter[0] - glyph.advanceWidth / 2) < 0.002,
        `${glyph.id} is anchored off the middle of its own word`,
      );
    }
  });
});

describe('W.12/W.13 the fixture that asks for the new marks is drawn, not typeset', () => {
  const fixture = path.join(
    SOURCE_DIR,
    '..',
    '..',
    '..',
    'test',
    'fixtures',
    'musicxml',
    'dynamics-levels.musicxml',
  );

  test('ten dynamic levels, staccatissimo and the soft accent all come from our artwork', () => {
    const uses = new Map();
    NE.setGlyphUseRecorder((glyph, used) => uses.set(glyph, used));
    const { svg } = NE.renderFromMusicXml(fs.readFileSync(fixture, 'utf8'), {
      domParser: testDomParser(),
      config: { glyphs: { source: 'original' } },
    });
    NE.setGlyphUseRecorder(undefined);
    const fromFont = [...uses].filter(([, used]) => used === 'font').map(([name]) => name);
    assert.deepEqual(fromFont, [], `still typeset: ${fromFont.join(', ')}`);
    for (const name of ['dynamicPiano', 'dynamicPP', 'dynamicPPP', 'dynamicMP', 'dynamicForte',
      'dynamicFF', 'dynamicFFF', 'dynamicNiente', 'dynamicSforzando', 'dynamicSforzato',
      'dynamicFortePiano', 'articStaccatissimoAbove', 'articSoftAccentAbove']) {
      assert.equal(uses.get(name), 'original', `${name} did not come from our artwork`);
    }
    assert.doesNotMatch(svg, /font-family="Bravura"/);
  });
});

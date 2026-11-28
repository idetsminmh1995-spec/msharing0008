import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

/**
 * Ink clearances: the gap between a mark's ink and the ink of whatever it
 * sits beside.
 *
 * Every one of these was measured in ink from a rendered SVG rather than
 * from glyph origins, because an origin sits in the MIDDLE of a notehead's
 * own ink. Measuring from origins is what made one constant produce three
 * different visible gaps: a staccato sat 0.5 sp from a black head, 0.44
 * from a diamond, and 0.0 -- touching -- from a slash head, and a fermata
 * overlapped a trill by 0.07.
 *
 * These tests exist so the same class of bug cannot come back: each one
 * states the gap a reader is meant to see and measures it on the page.
 */

const NE = loadEngine();
const domParser = testDomParser();

const MARK_INK_GAP = 0.5;
const ORNAMENT_INK_GAP = 1.0;
const FERMATA_INK_GAP = 1.5;
const ARPEGGIO_GAP = 0.6;
const ARPEGGIO_MARGIN = 0.5;
const NON_ARPEGGIO_HOOK_LENGTH = 0.8;

const score = (body) =>
  '<?xml version="1.0"?><score-partwise version="3.1"><part-list>' +
  '<score-part id="P1"><part-name>x</part-name></score-part></part-list><part id="P1">' +
  '<measure number="1"><attributes><divisions>4</divisions>' +
  '<time><beats>4</beats><beat-type>4</beat-type></time>' +
  '<clef><sign>G</sign><line>2</line></clef></attributes>' +
  body +
  '</measure></part></score-partwise>';

/** Every drawn glyph, with its ink box in absolute screen coordinates. */
const inks = (svg) =>
  [...svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*>(.)<\/text>/g)]
    .map((m) => {
      const glyph = NE.getGlyphByChar(m[3]);
      if (glyph === undefined) return undefined;
      const x = Number(m[1]);
      const y = Number(m[2]);
      return {
        name: glyph.name,
        x,
        y,
        left: x + glyph.bBox.bBoxSW[0],
        right: x + glyph.bBox.bBoxNE[0],
        top: y - glyph.bBox.bBoxNE[1],
        bottom: y - glyph.bBox.bBoxSW[1],
      };
    })
    .filter((g) => g !== undefined);

const head = (glyph) =>
  `notehead${{ normal: 'Black', slash: 'SlashHorizontalEnds', diamond: 'DiamondBlack', x: 'XBlack', square: 'SquareBlack', triangle: 'TriangleBlack' }[glyph] ?? 'Black'}`;

/** A single half note with explicit stem direction, a head shape and some notations. */
const note = (glyph, stem, notations) =>
  `<note><pitch><step>B</step><octave>4</octave></pitch><duration>4</duration>` +
  `<voice>1</voice><type>half</type><stem>${stem}</stem>` +
  `<notehead>${glyph}</notehead><notations>${notations}</notations></note>`;

const staccato = '<articulations><staccato/></articulations>';
const fermata = '<fermata type="upright"/>';

/**
 * The visible gap between the marked glyph's ink and the mark's own ink,
 * on the side the mark was placed.
 */
const gapTo = (svg, markName, side) => {
  const drawn = inks(svg);
  const mark = drawn.find((g) => g.name === markName);
  assert.ok(mark !== undefined, `${markName} is drawn`);
  const heads = drawn.filter((g) => g.name.startsWith('notehead'));
  assert.ok(heads.length > 0, 'a notehead is drawn');
  const headTop = Math.min(...heads.map((g) => g.top));
  const headBottom = Math.max(...heads.map((g) => g.bottom));
  return side === 'below' ? mark.top - headBottom : headTop - mark.bottom;
};

describe('note-side mark clearance is one visible gap on every head shape', () => {
  // A notehead origin sits in the middle of its ink and the ink is not the
  // same height on every shape -- a slash head reaches a full staff space
  // either side of its origin, a diamond 0.564, a black head exactly 0.5.
  // A fixed origin offset therefore drew a different gap for each.
  //
  // The below side is the one that measures against the HEAD on its own:
  // an above-side fermata clears the staff, not the note it decorates.
  for (const glyph of ['normal', 'slash', 'diamond', 'x', 'square', 'triangle']) {
    test(`a staccato sits ${MARK_INK_GAP} sp from a ${glyph} head`, () => {
      const { svg } = NE.renderFromMusicXml(score(note(glyph, 'down', staccato)), { domParser });
      const gap = gapTo(svg, 'articStaccatoAbove', 'above');
      assert.ok(
        Math.abs(gap - MARK_INK_GAP) < 0.01,
        `expected a ${MARK_INK_GAP} staff-space ink gap above the head, got ${gap.toFixed(3)}`,
      );
    });

    test(`a below fermata sits ${FERMATA_INK_GAP} sp from a ${glyph} head`, () => {
      const { svg } = NE.renderFromMusicXml(
        score(note(glyph, 'down', '<fermata type="upright" placement="below"/>')),
        { domParser },
      );
      const gap = gapTo(svg, 'fermataBelow', 'below');
      assert.ok(
        Math.abs(gap - FERMATA_INK_GAP) < 0.01,
        `expected a ${FERMATA_INK_GAP} staff-space ink gap below the head, got ${gap.toFixed(3)}`,
      );
    });
  }

  test('a below-side staccato clears the head by the same gap', () => {
    const { svg } = NE.renderFromMusicXml(score(note('normal', 'up', staccato)), { domParser });
    const gap = gapTo(svg, 'articStaccatoBelow', 'below');
    assert.ok(Math.abs(gap - MARK_INK_GAP) < 0.01, `got ${gap.toFixed(3)}`);
  });
});

describe('stacked marks clear each other by their own gap', () => {
  /**
   * The consecutive ink gaps between marks on one side of the notehead,
   * measured on the page in the order they are stacked away from it.
   *
   * Which side a side-agnostic mark lands on follows the stem (§9.19: an
   * articulation goes opposite the stem), and a marcato or an ornament
   * always takes the above-staff lane -- so the test reads the side off
   * where the marks were actually DRAWN rather than assuming one.
   */
  const stackGaps = (svg, side) => {
    const drawn = inks(svg);
    const marks = drawn.filter((g) => /^(artic|fermata|ornament)/.test(g.name));
    const heads = drawn.filter((g) => g.name.startsWith('notehead'));
    const headTop = Math.min(...heads.map((g) => g.top));
    const headBottom = Math.max(...heads.map((g) => g.bottom));
    const ordered = marks
      .filter((m) => (side === 'below' ? m.top >= headBottom : m.bottom <= headTop))
      .sort((a, b) => (side === 'below' ? a.top - b.top : b.bottom - a.bottom));
    const out = [];
    for (let i = 1; i < ordered.length; i++) {
      const outer = ordered[i];
      const inner = ordered[i - 1];
      out.push(side === 'below' ? outer.top - inner.bottom : inner.top - outer.bottom);
    }
    return out;
  };

  /** The side that actually carries the marks for this fixture. */
  const drawnSide = (svg) => {
    const drawn = inks(svg);
    const marks = drawn.filter((g) => /^(artic|fermata|ornament)/.test(g.name));
    const heads = drawn.filter((g) => g.name.startsWith('notehead'));
    const headTop = Math.min(...heads.map((g) => g.top));
    const headBottom = Math.max(...heads.map((g) => g.bottom));
    const below = marks.filter((m) => m.top >= headBottom).length;
    const above = marks.filter((m) => m.bottom <= headTop).length;
    return below >= above ? 'below' : 'above';
  };

  // Origin-based stacking produced 0.19, 0.34, 0.81 and 0.66 sp where the
  // marks were meant to be 0.5 apart, because each step was a fixed offset
  // from the NEXT mark's origin rather than from the ink already drawn.
  for (const [label, notations, expected] of [
    ['tenuto then accent', '<articulations><tenuto/><accent/></articulations>', [MARK_INK_GAP]],
    ['staccato then tenuto', '<articulations><staccato/><tenuto/></articulations>', [MARK_INK_GAP]],
    ['accent then tenuto', '<articulations><accent/><tenuto/></articulations>', [MARK_INK_GAP]],
    [
      'marcato then trill',
      '<ornaments><trill-mark/></ornaments><articulations><strong-accent/></articulations>',
      [ORNAMENT_INK_GAP],
    ],
    ['turn then mordent', '<ornaments><turn/><mordent/></ornaments>', [ORNAMENT_INK_GAP]],
    // The fermata used to OVERLAP the trill by 0.07 sp, because it was
    // stepped from the trill's origin rather than from its ink.
    [
      'trill then fermata',
      '<ornaments><trill-mark/></ornaments><fermata type="upright"/>',
      [FERMATA_INK_GAP],
    ],
  ]) {
    test(`${label} stack ${expected.join(' sp, ')} sp apart`, () => {
      const { svg } = NE.renderFromMusicXml(score(note('normal', 'up', notations)), { domParser });
      const side = drawnSide(svg);
      const gaps = stackGaps(svg, side);
      assert.equal(
        gaps.length,
        expected.length,
        `expected ${expected.length} stacked pair(s) on the ${side} side`,
      );
      gaps.forEach((gap, i) => {
        assert.ok(gap > 0, `the marks overlap by ${(-gap).toFixed(3)} sp`);
        assert.ok(
          Math.abs(gap - expected[i]) < 0.01,
          `gap ${i + 1} should be ${expected[i]} sp, got ${gap.toFixed(3)}`,
        );
      });
    });
  }
});

describe('a tuplet number clears the ink it sits over', () => {
  const TRIPLET_RATIO =
    '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>';

  const eighth = (step, octave, beam, notations) =>
    `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch><duration>1</duration>` +
    `<voice>1</voice><type>eighth</type>${TRIPLET_RATIO}` +
    `${beam === '' ? '' : `<beam number="1">${beam}</beam>`}` +
    `${notations === '' ? '' : `<notations>${notations}</notations>`}</note>`;

  const quarter = (step, octave, notations) =>
    `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch><duration>2</duration>` +
    `<voice>1</voice><type>quarter</type>${TRIPLET_RATIO}` +
    `${notations === '' ? '' : `<notations>${notations}</notations>`}</note>`;

  const beamedTriplet =
    eighth('C', 5, 'begin', '<tuplet type="start" number="1"/>') +
    eighth('D', 5, 'continue', '') +
    eighth('E', 5, 'end', '<tuplet type="stop" number="1"/>');

  const bracketedTriplet =
    quarter('C', 5, '<tuplet type="start" number="1"/>') +
    quarter('D', 5, '') +
    quarter('E', 5, '<tuplet type="stop" number="1"/>');

  /** The tuplet digit's ink box on the page. */
  const numberInk = (svg) => {
    const digit = NE.getGlyph('tuplet3');
    const drawn = inks(svg).filter((g) => g.name === 'tuplet3');
    assert.equal(drawn.length, 1, 'one tuplet number is drawn');
    const { x, y } = drawn[0];
    return {
      left: x + digit.bBox.bBoxSW[0],
      right: x + digit.bBox.bBoxNE[0],
      top: y - digit.bBox.bBoxNE[1],
      bottom: y - digit.bBox.bBoxSW[1],
    };
  };

  /** Every stroked line at least as thick as a beam, which is what a number has to clear. */
  const beams = (svg) =>
    [
      ...svg.matchAll(
        /<line x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)"[^>]*stroke-width="0.5"/g,
      ),
    ].map((m) => ({
      left: Math.min(Number(m[1]), Number(m[3])) - 0.25,
      right: Math.max(Number(m[1]), Number(m[3])) + 0.25,
      top: Math.min(Number(m[2]), Number(m[4])) - 0.25,
      bottom: Math.max(Number(m[2]), Number(m[4])) + 0.25,
    }));

  // The digit used to be placed from its BASELINE rather than its ink, and
  // only against a single obstacle, so on a beamed triplet it sat 0.19 sp
  // off the beam's edge rather than clear of it.
  test('a beamed triplet’s number does not touch the beam', () => {
    const { svg } = NE.renderFromMusicXml(score(beamedTriplet), { domParser });
    const ink = numberInk(svg);
    for (const beam of beams(svg)) {
      const overlaps =
        ink.right > beam.left &&
        ink.left < beam.right &&
        ink.bottom > beam.top &&
        ink.top < beam.bottom;
      assert.ok(!overlaps, 'the number must not overlap the beam');
    }
  });

  // A bracketed tuplet's number sits ON the bracket line, so the line is
  // broken for it. Drawn unbroken, the line bisected the "3".
  test('a bracketed triplet’s spine is broken around the number, with air on both sides', () => {
    const { svg } = NE.renderFromMusicXml(score(bracketedTriplet), { domParser });
    const ink = numberInk(svg);
    const horizontal = [
      ...svg.matchAll(
        /<line x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)"[^>]*stroke-width="0.16"/g,
      ),
    ]
      .map((m) => ({ x1: Number(m[1]), y1: Number(m[2]), x2: Number(m[3]), y2: Number(m[4]) }))
      .filter((l) => Math.abs(l.y1 - l.y2) < 1e-9 && l.y1 > ink.top && l.y1 < ink.bottom);

    assert.equal(horizontal.length, 2, 'the spine is drawn in two pieces around the number');
    const [left, right] = horizontal.sort((a, b) => Math.min(a.x1, a.x2) - Math.min(b.x1, b.x2));
    assert.ok(Math.max(left.x1, left.x2) < ink.left, 'the left piece stops short of the number');
    assert.ok(Math.min(right.x1, right.x2) > ink.right, 'the right piece starts after the number');
  });

  test('a bracketed triplet’s number clears the noteheads', () => {
    const { svg } = NE.renderFromMusicXml(score(bracketedTriplet), { domParser });
    const ink = numberInk(svg);
    const heads = inks(svg).filter((g) => g.name.startsWith('notehead'));
    const under = heads.filter((h) => h.left < ink.right && h.right > ink.left);
    assert.ok(under.length > 0, 'the number sits over a notehead');
    for (const head of under) {
      const gap = ink.top > head.bottom ? ink.top - head.bottom : head.top - ink.bottom;
      assert.ok(gap > 0.5, `expected a clear gap from the head, got ${gap.toFixed(3)}`);
    }
  });
});

describe('arpeggio marks are placed from the chord ink they sit beside', () => {
  /** A three-note chord on one head shape, with an arpeggio-family mark. */
  const chord = (glyph, mark, { alter = '', accidental = '' } = {}) =>
    `<note><pitch><step>C</step><octave>4</octave>${alter}</pitch><duration>8</duration>` +
    `<voice>1</voice><type>half</type><notehead>${glyph}</notehead>` +
    `<notations><${mark}/></notations></note>` +
    `<note><chord/><pitch><step>G</step><octave>4</octave></pitch><duration>8</duration>` +
    `<voice>1</voice><type>half</type><notehead>${glyph}</notehead>${accidental}</note>` +
    `<note><chord/><pitch><step>C</step><octave>5</octave></pitch><duration>8</duration>` +
    `<voice>1</voice><type>half</type><notehead>${glyph}</notehead></note>`;

  /** The squiggle's own drawn points, so its ink is what is measured. */
  const squigglePoints = (svg) => {
    const path = /<path d="([^"]+)"/.exec(svg);
    assert.ok(path !== null, 'the squiggle is drawn as a path');
    return [...path[1].matchAll(/[ML] ([-\d.]+) ([-\d.]+)/g)].map((m) => ({
      x: Number(m[1]),
      y: Number(m[2]),
    }));
  };

  /** A non-arpeggio bracket's three stroked lines. */
  const bracketLines = (svg, chordLeft) =>
    [
      ...svg.matchAll(
        /<line x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"[^>]*stroke-width="0\.12"/g,
      ),
    ]
      .map((m) => ({ x1: Number(m[1]), y1: Number(m[2]), x2: Number(m[3]), y2: Number(m[4]) }))
      .filter((l) => Math.max(l.x1, l.x2) <= chordLeft + 0.01);

  const chordInk = (svg) => {
    const drawn = inks(svg);
    const members = drawn.filter(
      (g) => g.name.startsWith('notehead') || g.name.startsWith('accidental'),
    );
    assert.ok(members.length > 0, 'the chord is drawn');
    return {
      left: Math.min(...members.map((g) => g.left)),
      top: Math.min(...members.map((g) => g.top)),
      bottom: Math.max(...members.map((g) => g.bottom)),
    };
  };

  // The mark used to be placed from a notehead's ADVANCE WIDTH, which is
  // 1.0 sp and says nothing about where its ink ends: the gap came out
  // 1.46 sp on a black head and 3.40 on a slash head.
  for (const glyph of [
    'noteheadBlack',
    'noteheadSlashHorizontalEnds',
    'noteheadDiamondBlack',
    'noteheadXBlack',
  ]) {
    test(`a rolled chord's squiggle clears a ${glyph} chord by ${ARPEGGIO_GAP} sp`, () => {
      const { svg } = NE.renderFromMusicXml(score(chord(glyph, 'arpeggiate')), { domParser });
      const points = squigglePoints(svg);
      const ink = chordInk(svg);
      const gap = ink.left - Math.max(...points.map((p) => p.x));
      assert.ok(
        Math.abs(gap - ARPEGGIO_GAP) < 0.01,
        `expected a ${ARPEGGIO_GAP} sp ink gap, got ${gap.toFixed(3)}`,
      );
    });

    test(`an un-rolled chord's bracket spine clears a ${glyph} chord by ${ARPEGGIO_GAP} sp`, () => {
      const { svg } = NE.renderFromMusicXml(score(chord(glyph, 'non-arpeggiate')), { domParser });
      const ink = chordInk(svg);
      const lines = bracketLines(svg, ink.left);
      assert.equal(lines.length, 3, 'a spine and two hooks are drawn');
      const gap = ink.left - Math.max(...lines.flatMap((l) => [l.x1, l.x2]));
      assert.ok(
        Math.abs(gap - ARPEGGIO_GAP) < 0.01,
        `expected a ${ARPEGGIO_GAP} sp ink gap, got ${gap.toFixed(3)}`,
      );
    });
  }

  // An `<arpeggiate>` chord may carry an accidental, and the accidental is
  // the chord's leftmost ink -- so measuring from the notehead alone put
  // the squiggle ON the sharp (a 0.31 sp gap, where 0.6 was intended).
  test('a squiggle clears a chord accidental, not just its notehead', () => {
    const { svg } = NE.renderFromMusicXml(
      score(
        chord('noteheadBlack', 'arpeggiate', {
          alter: '<alter>1</alter>',
          accidental: '<accidental>sharp</accidental>',
        }),
      ),
      { domParser },
    );
    const ink = chordInk(svg);
    assert.ok(
      ink.left <
        Math.min(
          ...inks(svg)
            .filter((g) => g.name.startsWith('notehead'))
            .map((g) => g.left),
        ),
      'the accidental reaches further left than the noteheads',
    );
    const gap = ink.left - Math.max(...squigglePoints(svg).map((p) => p.x));
    assert.ok(Math.abs(gap - ARPEGGIO_GAP) < 0.01, `got ${gap.toFixed(3)}`);
  });

  // Both ends used to be a fixed half space past the notehead ORIGINS, so a
  // slash head -- a full space tall either way -- swallowed the squiggle's
  // ends (a 0.064 sp clearance on a diamond, 0.0 on a black head).
  for (const glyph of [
    'noteheadBlack',
    'noteheadSlashHorizontalEnds',
    'noteheadDiamondBlack',
    'noteheadXBlack',
  ]) {
    test(`a squiggle's ends clear a ${glyph} chord's outer ink by ${ARPEGGIO_MARGIN} sp`, () => {
      const { svg } = NE.renderFromMusicXml(score(chord(glyph, 'arpeggiate')), { domParser });
      const points = squigglePoints(svg);
      const ink = chordInk(svg);
      const above = ink.top - Math.min(...points.map((p) => p.y));
      const below = Math.max(...points.map((p) => p.y)) - ink.bottom;
      assert.ok(
        Math.abs(above - ARPEGGIO_MARGIN) < 0.01,
        `the top end should clear the chord's ink by ${ARPEGGIO_MARGIN} sp, got ${above.toFixed(3)}`,
      );
      assert.ok(
        Math.abs(below - ARPEGGIO_MARGIN) < 0.01,
        `the bottom end should clear the chord's ink by ${ARPEGGIO_MARGIN} sp, got ${below.toFixed(3)}`,
      );
    });
  }

  describe('the geometry the placement is derived from', () => {
    test('a shape reports the ink it actually draws, as offsets from its x', () => {
      const shape = NE.computeArpeggioShape(10, 0, 8, 'up');
      const range = NE.arpeggioShapeInkRange(shape);
      const xs = shape.points.map((p) => p[0]);
      assert.equal(range.left, Math.min(...xs) - 10);
      assert.equal(range.right, Math.max(...xs) - 10);
      assert.ok(range.left < 0 && range.right > 0, 'the squiggle straddles its centre line');
    });

    test('the spacing pass reserves at least the widest half-width it can draw', () => {
      const bound = NE.arpeggioMaxHalfWidth();
      for (const direction of ['up', 'down']) {
        for (const height of [1, 2, 4, 8, 12]) {
          const shape = NE.computeArpeggioShape(0, 0, height, direction);
          const range = NE.arpeggioShapeInkRange(shape);
          assert.ok(
            Math.abs(range.left) <= bound + 1e-9 && range.right <= bound + 1e-9,
            `a ${height}-space ${direction} roll reaches ${range.left.toFixed(3)}..${range.right.toFixed(3)}, past the ${bound.toFixed(3)} reserved`,
          );
        }
      }
    });

    test('a bracket hook is what reaches furthest left of the spine', () => {
      assert.equal(NE.NON_ARPEGGIO_HOOK_LENGTH, NON_ARPEGGIO_HOOK_LENGTH);
      const shape = NE.computeNonArpeggioShape(5, 0, 8);
      assert.equal(shape.x, 5);
      assert.equal(shape.hookLength, NON_ARPEGGIO_HOOK_LENGTH);
    });
  });
});

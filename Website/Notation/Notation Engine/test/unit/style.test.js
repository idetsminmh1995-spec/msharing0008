import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

const xml =
  '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
  '<measure number="1"><attributes><divisions>2</divisions>' +
  '<time><beats>4</beats><beat-type>4</beat-type></time>' +
  '<clef><sign>G</sign><line>2</line></clef></attributes>' +
  '<note><pitch><step>C</step><octave>5</octave></pitch><duration>2</duration>' +
  '<voice>1</voice><type>quarter</type>' +
  '<notations><articulations><staccato/></articulations><slur type="start" number="1"/></notations>' +
  '</note>' +
  '<note><pitch><step>E</step><octave>5</octave></pitch><duration>2</duration>' +
  '<voice>1</voice><type>quarter</type><notations><slur type="stop" number="1"/></notations></note>' +
  '<note><rest/><duration>4</duration><voice>1</voice><type>half</type></note>' +
  '</measure></part></score-partwise>';

function render(config) {
  return NE.renderFromMusicXml(xml, { domParser, ...(config === undefined ? {} : { config }) });
}

/** Every stroke-width in the document, as numbers. */
function strokeWidths(svg) {
  return [...svg.matchAll(/stroke-width="([^"]+)"/g)].map((m) => Number(m[1]));
}

/** The y of a glyph's first `<text>` placement. */
function glyphY(svg, glyphName) {
  const ch = NE.getGlyph(glyphName).char;
  const re = /<text([^>]*)>([^<]*)<\/text>/g;
  let m;
  while ((m = re.exec(svg)) !== null) {
    if (m[2] !== ch) continue;
    return Number(/y="([^"]+)"/.exec(m[1])?.[1]);
  }
  return undefined;
}

describe('the style table is one resolved surface (PLAN Part L)', () => {
  test('with no override the table IS the house table, and nothing is marked overridden', () => {
    const resolved = NE.resolveStyle();
    assert.equal(resolved.style, NE.NotationDefaults.ENGRAVING_STYLE);
    assert.equal(resolved.overridden.size, 0);
  });

  test('one field override keeps every other field at its house value, deep-merged', () => {
    const house = NE.NotationDefaults.ENGRAVING_STYLE;
    const { style, overridden } = NE.resolveStyle({ stroke: { staff: 0.31 } });
    assert.equal(style.stroke.staff, 0.31);
    assert.equal(style.stroke.stem, house.stroke.stem);
    assert.equal(style.stroke.beam, house.stroke.beam);
    assert.deepEqual([...overridden], ['stroke.staff']);
  });

  test('resolveConfig carries the resolved table and the override list', () => {
    const config = NE.resolveConfig({ style: { marks: { dynamicGap: 3.5 } } });
    assert.equal(config.style.marks.dynamicGap, 3.5);
    assert.equal(config.style.marks.tempoGap, NE.NotationDefaults.ENGRAVING_STYLE.marks.tempoGap);
    assert.equal(JSON.stringify(config.styleOverrides), '["marks.dynamicGap"]');
    assert.equal(NE.resolveConfig().styleOverrides.length, 0);
  });

  test('the style table is frozen, so a render cannot mutate another render\u2019s defaults', () => {
    const { style } = NE.resolveStyle({ stroke: { staff: 0.2 } });
    assert.ok(Object.isFrozen(style));
    assert.ok(Object.isFrozen(style.stroke));
  });

  test('style fields enumerate the same leaves the table declares', () => {
    const fields = NE.styleFields();
    const paths = fields.map((f) => f.path);
    for (const path of ['spatiumMm', 'stroke.staff', 'articulation.distanceFromHead']) {
      assert.ok(paths.includes(path), path);
    }
    assert.equal(new Set(paths).size, paths.length, 'no duplicate leaf');
    for (const path of paths) assert.equal(NE.isStylePath(path), true, path);
  });

  test('every SMuFL stroke key the renderer resolves has a style path', () => {
    const paths = Object.values(NE.STROKE_STYLE_PATHS);
    assert.ok(paths.length >= 18);
    for (const [key, path] of Object.entries(NE.STROKE_STYLE_PATHS)) {
      assert.equal(NE.isStylePath(path), true, `${key} -> ${path}`);
      assert.ok(path.startsWith('stroke.'), `${key} -> ${path}`);
    }
  });
});

describe('a style override reaches the ink (PLAN Part L)', () => {
  test('the default render is unchanged by the style plumbing', () => {
    const plain = render();
    const withDefaultStyle = render({ style: {} });
    assert.equal(withDefaultStyle.svg, plain.svg);
  });

  test('stroke.staff changes the staff lines and every OTHER stroke keeps its weight', () => {
    const plain = render();
    const thick = render({ style: { stroke: { staff: 0.4 } } });
    const houseStaff = NE.NotationDefaults.ENGRAVING_STYLE.stroke.staff;

    assert.ok(strokeWidths(plain.svg).includes(houseStaff), 'house staff width drawn');
    assert.ok(strokeWidths(thick.svg).includes(0.4), 'override drawn');
    assert.ok(!strokeWidths(thick.svg).includes(houseStaff), 'house staff width gone');

    // The stem is a different style field, so it must NOT move with the staff.
    const stem = NE.NotationDefaults.ENGRAVING_STYLE.stroke.stem;
    assert.ok(strokeWidths(thick.svg).includes(stem), 'stem keeps its own weight');
  });

  test('stroke.beam changes beams without touching the staff', () => {
    const beamed =
      '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
      '<measure number="1"><attributes><divisions>2</divisions>' +
      '<time><beats>4</beats><beat-type>4</beat-type></time>' +
      '<clef><sign>G</sign><line>2</line></clef></attributes>' +
      ['C', 'D', 'E', 'F']
        .map(
          (step, i) =>
            `<note><pitch><step>${step}</step><octave>5</octave></pitch><duration>1</duration>` +
            `<voice>1</voice><type>eighth</type>` +
            `<beam number="1">${i === 0 ? 'begin' : i === 3 ? 'end' : 'continue'}</beam></note>`,
        )
        .join('') +
      '</measure></part></score-partwise>';
    const plain = NE.renderFromMusicXml(beamed, { domParser });
    const wide = NE.renderFromMusicXml(beamed, {
      domParser,
      config: { style: { stroke: { beam: 0.33 } } },
    });
    assert.ok(strokeWidths(plain.svg).includes(NE.NotationDefaults.ENGRAVING_STYLE.stroke.beam));
    assert.ok(strokeWidths(wide.svg).includes(0.33));
  });

  test('articulation.distanceFromHead moves the mark its own gap, not the note', () => {
    const plain = render();
    const loose = render({ style: { articulation: { distanceFromHead: 1.5 } } });
    const glyph = NE.articulationGlyphName('staccato', 'above');
    const plainY = glyphY(plain.svg, glyph);
    const looseY = glyphY(loose.svg, glyph);
    assert.notEqual(plainY, undefined);
    assert.ok(looseY < plainY, 'a bigger gap lifts the mark (smaller y)');
  });

  test('spans.slurGap moves the slur arc off the notes', () => {
    const plain = render();
    const loose = render({ style: { spans: { slurGap: 3.0 } } });
    const slurY = (svg) => {
      const m = /<path d="M[^"]*"/.exec(svg);
      return m?.[0];
    };
    assert.notEqual(slurY(plain.svg), slurY(loose.svg));
  });

  test('stem.length changes the geometry, not just a stroke', () => {
    // `computeStemLength` is the ONE length rule -- beams take their
    // natural length from it too -- so a style override has to reach the
    // function itself, not a copy of its default.
    const house = NE.computeStemLength(0, -2, 'up');
    const long = NE.computeStemLength(
      0,
      -2,
      'up',
      NE.resolveStyle({ stem: { length: 5.0 } }).style,
    );
    assert.equal(house, 3.5);
    assert.equal(long, 5.0);
  });

  test('stem.length reaches the drawn stem', () => {
    const stemLine = (svg) => {
      // A stem is the `<line>` that is not a staff line (shorter than the
      // staff's own span) and not a ledger line (never at a staff pitch).
      const lines = [...svg.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)];
      const staffTop = Math.min(...lines.map((l) => Number(l[2])));
      const candidates = lines.filter((l) => Number(l[2]) !== Number(l[4]));
      return candidates[0]?.[0];
    };
    const plain = render();
    const long = render({ style: { stem: { length: 5.0 } } });
    assert.notEqual(stemLine(plain.svg), stemLine(long.svg));
  });

  test('slur.shoulderBase reshapes the arc from the geometry module', () => {
    const house = NE.arcHeightForSpan(10);
    const tall = NE.arcHeightForSpan(10, NE.resolveStyle({ slur: { shoulderBase: 2 } }).style);
    assert.ok(tall > house, 'a higher shoulder draws a taller arc');
    const plain = render();
    const deep = render({ style: { slur: { shoulderBase: 2 } } });
    const path = (svg) => /<path d="([^"]*)"/.exec(svg)?.[1];
    assert.notEqual(path(plain.svg), path(deep.svg));
  });

  test('style.measure.spacing is projected onto the layout spacing law', () => {
    const config = NE.resolveConfig({ style: { measure: { spacing: 2.0 } } });
    assert.equal(config.spacing.durationSlope, 2.0);
    // Untouched knobs follow their own house values, not the style table's.
    assert.equal(config.spacing.spacingDensity, NE.DEFAULT_CONFIG.spacing.spacingDensity);
  });

  test('an explicitly set layout knob outranks the style projection', () => {
    const explicitWins = NE.resolveConfig({
      style: { measure: { spacing: 2.0 } },
      spacing: { durationSlope: 1.2 },
    });
    assert.equal(explicitWins.spacing.durationSlope, 1.2);
    assert.equal(explicitWins.style.measure.spacing, 2.0, 'the style keeps what it was told');
  });

  test('style.note.minNoteDistance widens the spacing, exactly like the layout knob', () => {
    // Four sixteenths in one bar, unjustified: the minimum-gap floor is
    // what sets their distance, so the override has a visible effect.
    const sixteenths =
      '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
      '<measure number="1"><attributes><divisions>4</divisions>' +
      '<time><beats>4</beats><beat-type>4</beat-type></time>' +
      '<clef><sign>G</sign><line>2</line></clef></attributes>' +
      ['C', 'D', 'E', 'F']
        .map(
          (step) =>
            `<note><pitch><step>${step}</step><octave>5</octave></pitch>` +
            '<duration>1</duration><voice>1</voice><type>sixteenth</type></note>',
        )
        .join('') +
      '</measure></part></score-partwise>';
    const noteXs = (svg) =>
      [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)]
        .filter((m) => m[2] === NE.getGlyph('noteheadBlack').char)
        .map((m) => Number(/x="([^"]+)"/.exec(m[1])?.[1]));

    const house = NE.renderFromMusicXml(sixteenths, {
      domParser,
      config: { spacing: { justify: false } },
    });
    const viaStyle = NE.renderFromMusicXml(sixteenths, {
      domParser,
      config: { spacing: { justify: false }, style: { note: { minNoteDistance: 3 } } },
    });
    const viaKnob = NE.renderFromMusicXml(sixteenths, {
      domParser,
      config: { spacing: { justify: false, minNoteDistance: 3 } },
    });

    assert.ok(noteXs(viaStyle.svg)[3] > noteXs(house.svg)[3], 'the notes spread out');
    // The two spellings of one number must agree byte for byte.
    assert.equal(viaStyle.svg, viaKnob.svg);
  });

  test('pedal and octave-shift metrics read the resolved table', () => {
    const style = NE.resolveStyle({
      pedal: { lineLift: 1.0, startInset: 2.0 },
      octaveShift: { hook: 1.5, gapAboveStaff: 5.0 },
      marks: { dynamicGap: 4.0 },
    }).style;
    const pedal = NE.pedalMetrics(undefined, style);
    assert.equal(pedal.lineGap, 4.0, 'the pedal band is the dynamic band');
    assert.equal(pedal.lineLift, 1.0);
    assert.equal(pedal.startInset, 2.0);
    const shift = NE.octaveShiftMetrics(undefined, style);
    assert.equal(shift.hook, 1.5);
    assert.equal(shift.gapAboveStaff, 5.0);
    // An explicit override still outranks the table it was resolved from.
    assert.equal(NE.octaveShiftMetrics({ hook: 0.2 }, style).hook, 0.2);
  });

  test('style.header advances reach the system header and the ink', () => {
    const house = NE.computeSystemHeader({
      openingBarlineWidth: 0,
      drawsClef: true,
      drawsKeySignature: true,
      keyAccidentalCount: 2,
      drawsTimeSignature: true,
    });
    const wide = NE.computeSystemHeader(
      {
        openingBarlineWidth: 0,
        drawsClef: true,
        drawsKeySignature: true,
        keyAccidentalCount: 2,
        drawsTimeSignature: true,
      },
      NE.resolveStyle({ header: { clefAdvance: 5.0 } }).style,
    );
    assert.ok(wide.width > house.width, 'a wider clef box reserves more room');
    assert.equal(
      wide.keySignatureX,
      house.keySignatureX + (5.0 - NE.NotationDefaults.ENGRAVING_STYLE.header.clefAdvance),
    );

    const plain = render();
    const roomy = render({ style: { header: { clefAdvance: 5.0 } } });
    const firstHead = (svg) => {
      const ch = NE.getGlyph('noteheadBlack').char;
      const m = new RegExp(`<text ([^>]*)>${ch}</text>`).exec(svg);
      return Number(/x="([^"]+)"/.exec(m[1])?.[1]);
    };
    assert.ok(firstHead(roomy.svg) > firstHead(plain.svg), 'the note starts past the wider header');
  });

  test('style.note.dot* moves the augmentation dots', () => {
    const dotted =
      '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
      '<measure number="1"><attributes><divisions>4</divisions>' +
      '<time><beats>4</beats><beat-type>4</beat-type></time>' +
      '<clef><sign>G</sign><line>2</line></clef></attributes>' +
      '<note><pitch><step>C</step><octave>5</octave></pitch><duration>2</duration>' +
      '<voice>1</voice><type>half</type><dot/></note>' +
      '<note><rest/><duration>2</duration><voice>1</voice><type>half</type></note>' +
      '</measure></part></score-partwise>';
    const dotX = (svg) => {
      const ch = NE.getGlyph('augmentationDot').char;
      const m = new RegExp(`<text ([^>]*)>${ch}</text>`).exec(svg);
      return Number(/x="([^"]+)"/.exec(m[1])?.[1]);
    };
    const plain = NE.renderFromMusicXml(dotted, { domParser });
    const far = NE.renderFromMusicXml(dotted, {
      domParser,
      config: { style: { note: { dotNoteDistance: 1.5 } } },
    });
    assert.ok(dotX(far.svg) > dotX(plain.svg), 'the dot moves off the notehead');
    assert.equal(NE.dotsAdvance(0), 0);
    assert.equal(
      NE.dotsAdvance(
        2,
        NE.resolveStyle({ note: { dotNoteDistance: 1, dotDotDistance: 0.5 } }).style,
      ),
      1.5,
    );
  });

  test("style.rest.multiVoiceOffset sets how far two voices' rests separate", () => {
    assert.equal(NE.voiceRestOffset(1), -NE.NotationDefaults.ENGRAVING_STYLE.rest.multiVoiceOffset);
    const wide = NE.resolveStyle({ rest: { multiVoiceOffset: 2.0 } }).style;
    assert.equal(NE.voiceRestOffset(1, wide), -2.0);
    assert.equal(NE.voiceRestOffset(2, wide), 2.0);
    assert.equal(
      NE.defaultRestY('whole', 5, NE.resolveStyle({ rest: { wholeRestLineOffset: 2.0 } }).style),
      NE.middleLineY(5) + 2.0,
    );
  });

  test('headerLeadingPad reads barlineSpacing.barNoteDistance', () => {
    const spaced = NE.resolveStyle({ barlineSpacing: { barNoteDistance: 1.75 } }).style;
    assert.equal(NE.headerLeadingPad(spaced), 1.75);
    assert.equal(
      NE.headerLeadingPad(),
      NE.NotationDefaults.ENGRAVING_STYLE.barlineSpacing.barNoteDistance,
    );
    assert.equal(NE.resolveConfig().style.barlineSpacing.barNoteDistance, NE.headerLeadingPad());
  });

  test('spans.arpeggioGap reserves more leading room for an arpeggio mark', () => {
    const rolled =
      '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
      '<measure number="1"><attributes><divisions>2</divisions>' +
      '<time><beats>4</beats><beat-type>4</beat-type></time>' +
      '<clef><sign>G</sign><line>2</line></clef></attributes>' +
      '<note><pitch><step>C</step><octave>5</octave></pitch><duration>8</duration>' +
      '<voice>1</voice><type>whole</type>' +
      '<notations><arpeggiate direction="up"/></notations></note>' +
      '</measure></part></score-partwise>';
    const plain = NE.renderFromMusicXml(rolled, { domParser });
    const far = NE.renderFromMusicXml(rolled, {
      domParser,
      config: { style: { spans: { arpeggioGap: 1.5 } } },
    });
    // The gap is LEADING room, reserved by the spacing pass before the
    // attack, so the proof is that the staff grew to hold it.
    const staffWidth = (svg) => Number(/<line x1="[^"]*" y1="[^"]*" x2="([^"]+)"/.exec(svg)?.[1]);
    assert.ok(staffWidth(far.svg) > staffWidth(plain.svg), 'the measure grew');
  });

  test('marks.textMarkGap pushes the staff down by the extra gap it needs', () => {
    const text =
      '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
      '<measure number="1"><attributes><divisions>2</divisions>' +
      '<time><beats>4</beats><beat-type>4</beat-type></time>' +
      '<clef><sign>G</sign><line>2</line></clef></attributes>' +
      '<harmony><root><root-step>C</root-step></root></harmony>' +
      '<direction placement="above"><direction-type><words>Allegro</words></direction-type></direction>' +
      '<note><pitch><step>C</step><octave>5</octave></pitch><duration>8</duration>' +
      '<voice>1</voice><type>whole</type></note>' +
      '</measure></part></score-partwise>';
    const plain = NE.renderFromMusicXml(text, { domParser });
    const spaced = NE.renderFromMusicXml(text, {
      domParser,
      config: { style: { marks: { textMarkGap: 2.0 } } },
    });
    // The words row sits a fixed distance from the top of the system box and
    // the staff moves to make room, so a bigger gap is visible as the staff
    // sitting lower -- NOT as the text moving within the box.
    const firstLineY = (svg) => Number(/<line x1="[^"]*" y1="([^"]+)"/.exec(svg)?.[1]);
    assert.ok(firstLineY(spaced.svg) > firstLineY(plain.svg), 'staff sits lower');
  });

  test('the file\u2019s own <line-width> still outranks a style override', () => {
    // `<defaults>` is a child of `<score-partwise>`, before `<part-list>`.
    const withLineWidth = xml.replace(
      '<part-list>',
      '<defaults><appearance><line-width type="staff">2.2</line-width></appearance></defaults><part-list>',
    );
    const { svg } = NE.renderFromMusicXml(withLineWidth, {
      domParser,
      config: { style: { stroke: { staff: 0.4 } } },
    });
    assert.ok(strokeWidths(svg).includes(0.22), 'the file wins');
    assert.ok(!strokeWidths(svg).includes(0.4), 'the style override does not');
  });
});

describe('layout and drawing share one resolved style (PLAN N.4)', () => {
  /**
   * The header is the place this can actually come apart: `computeSystemHeader`
   * RESERVES the room, and the drawing pass puts the clef, key signature and
   * time signature at the x it returned. If either side resolved its own
   * style, an override would move one and not the other -- and the first note
   * would land under a clef, or a gap would open where nothing stands.
   */
  const headerXml =
    '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
    '<measure number="1"><attributes><divisions>2</divisions>' +
    '<key><fifths>2</fifths></key>' +
    '<time><beats>4</beats><beat-type>4</beat-type></time>' +
    '<clef><sign>G</sign><line>2</line></clef></attributes>' +
    '<note><pitch><step>C</step><octave>5</octave></pitch><duration>8</duration>' +
    '<voice>1</voice><type>whole</type></note></measure></part></score-partwise>';

  const headerInput = {
    openingBarlineWidth: 0,
    drawsClef: true,
    drawsKeySignature: true,
    keyAccidentalCount: 2,
    drawsTimeSignature: true,
  };

  /** The x of the first notehead, which is where the reserved head ends. */
  function firstNoteX(svg) {
    const m = /<g data-id="[^"]+">\s*<text x="([^"]+)"/.exec(svg);
    return Number(m?.[1]);
  }

  test('the reserved header width and the drawn ink move by the same amount', () => {
    const houseStyle = NE.resolveStyle().style;
    const houseWidth = NE.computeSystemHeader(headerInput, houseStyle).width;
    const houseNoteX = firstNoteX(NE.renderFromMusicXml(headerXml, { domParser }).svg);

    for (const advance of [6, 9, 14]) {
      const style = NE.resolveStyle({ header: { clefAdvance: advance } }).style;
      const layout = NE.computeSystemHeader(headerInput, style);
      const { svg } = NE.renderFromMusicXml(headerXml, {
        domParser,
        config: { style: { header: { clefAdvance: advance } } },
      });

      const reserved = layout.width - houseWidth;
      const drawn = firstNoteX(svg) - houseNoteX;
      assert.equal(
        drawn.toFixed(3),
        reserved.toFixed(3),
        `clefAdvance ${advance}: layout reserved ${reserved} but the ink moved ${drawn}`,
      );
    }
  });

  test('the resolver is the only place a style table is built', () => {
    // `resolveStyle` is the single constructor: `resolveConfig` calls it once
    // and both passes read `config.style` from that one answer. Two calls
    // would be two tables, and an override applied to one of them.
    const config = NE.resolveConfig({ style: { header: { clefAdvance: 9 } } });
    // The bundle runs in a `vm` sandbox, so its arrays are a different
    // realm's `Array`; copying into a local one lets `deepEqual` compare
    // the contents rather than the prototypes.
    assert.deepEqual([...config.styleOverrides], ['header.clefAdvance']);
    assert.equal(config.style.header.clefAdvance, 9);
    // Every other leaf still holds its house value, so the override did not
    // rebuild the table from a partial.
    assert.equal(
      config.style.header.keySignatureAdvance,
      NE.NotationDefaults.ENGRAVING_STYLE.header.keySignatureAdvance,
    );
  });
});

describe('a bad style value is a diagnostic, never a throw (PLAN Part H and L)', () => {
  test('an unknown section is reported and ignored', () => {
    const { diagnostics } = render({ style: { decoration: { flutter: 1 } } });
    const d = Array.from(diagnostics).find((x) => x.message.includes('(style.decoration)'));
    assert.notEqual(d, undefined);
    assert.equal(d.code, 'UNKNOWN_CONFIG_FIELD');
  });

  test('an unknown field inside a real section is reported and ignored', () => {
    const { diagnostics } = render({ style: { stroke: { staffWidth: 0.2 } } });
    const d = Array.from(diagnostics).find((x) => x.message.includes('(style.stroke.staffWidth)'));
    assert.notEqual(d, undefined);
    assert.equal(d.code, 'UNKNOWN_CONFIG_FIELD');
  });

  test('a negative or non-finite number is reported and the house value is used', () => {
    const { diagnostics, svg } = render({ style: { stroke: { staff: -1 } } });
    const d = Array.from(diagnostics).find((x) => x.message.includes('(style.stroke.staff)'));
    assert.notEqual(d, undefined);
    assert.equal(d.code, 'INVALID_CONFIG_VALUE');
    assert.ok(strokeWidths(svg).includes(NE.NotationDefaults.ENGRAVING_STYLE.stroke.staff));
  });

  test('a boolean field given a number is reported rather than coerced', () => {
    const diagnostics = NE.styleDiagnostics({ beam: { useWideBeams: 1 } });
    // One complaint now: the value is not a boolean. `beam.useWideBeams` is
    // read by the beam renderer (PLAN L.14), so it is no longer on
    // UNWIRED_STYLE_PATHS and draws no second complaint.
    const invalid = diagnostics.find((d) => d.code === 'INVALID_CONFIG_VALUE');
    assert.notEqual(invalid, undefined);
    assert.equal(invalid.path, 'style.beam.useWideBeams');
    assert.equal(diagnostics.length, 1);
  });

  test('a valid override produces no style diagnostic', () => {
    assert.equal(NE.styleDiagnostics({ stroke: { staff: 0.2 } }).length, 0);
  });
});

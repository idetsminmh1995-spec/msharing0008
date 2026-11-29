import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test, describe } from 'node:test';
import { loadEngine } from '../helpers/load-engine.js';
import { matchSnapshot } from '../helpers/snapshot.js';
import { testDomParser } from '../helpers/dom.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const NE = loadEngine();
const SNAPSHOT_DIR = path.join(__dirname, '__snapshots__');

describe('visual regression (Phase 8)', () => {
  test('a basic 5-line staff + gClef + notehead-with-stem renders identically to the saved snapshot', () => {
    const lines = [];
    for (let i = 0; i <= 4; i++) {
      lines.push(
        NE.svgLine(0, i, 20, i, {
          stroke: '#000000',
          'stroke-width': NE.getEngravingDefault('staffLineThickness'),
        }),
      );
    }

    const gClef = NE.getGlyph('gClef');
    const clefGlyph = NE.svgGlyphText(0.5, 4, gClef.char, 'Bravura', { fill: '#000000' });

    const notehead = NE.getGlyph('noteheadBlack');
    const noteheadGlyph = NE.svgGlyphText(5, 2, notehead.char, 'Bravura', { fill: '#000000' });
    const stemAnchor = notehead.anchors.stemUpSE;
    const stem = NE.svgLine(
      5 + stemAnchor[0],
      2 - stemAnchor[1],
      5 + stemAnchor[0],
      2 - stemAnchor[1] - 3.5,
      { stroke: '#000000', 'stroke-width': NE.getEngravingDefault('stemThickness') },
    );

    const group = NE.svgGroup([...lines, clefGlyph, noteheadGlyph, stem]);
    const doc = NE.createSvgDocument(
      { viewBoxWidth: 20, viewBoxHeight: 8, pxPerStaffSpace: 20, backgroundColor: '#ffffff' },
      [group],
    );

    // This is the "headless SVG render -> DOM/string snapshot compare"
    // PLAN.md Phase 8 asks test/visual to do: our renderer's output IS
    // SVG markup text (no separate raster/canvas step needed), so the
    // markup string itself is the snapshot. If a future phase changes
    // this rendering's output, this test fails and shows a diff -- run
    // with UPDATE_SNAPSHOTS=1 to accept an intentional change.
    matchSnapshot('basic-staff-clef-notehead', doc, SNAPSHOT_DIR);
  });

  test('Phase 9: 1-line, 5-line, and 6-line staves side by side render identically to the saved snapshot', () => {
    const oneLine = NE.renderStaff(NE.computeStaffGeometry(1), {
      x: 0,
      y: 0,
      width: 20,
      color: '#000000',
      lineThickness: NE.getEngravingDefault('staffLineThickness'),
    });
    const fiveLine = NE.renderStaff(NE.computeStaffGeometry(5), {
      x: 0,
      y: 6,
      width: 20,
      color: '#000000',
      lineThickness: NE.getEngravingDefault('staffLineThickness'),
    });
    const sixLine = NE.renderStaff(NE.computeStaffGeometry(6), {
      x: 0,
      y: 15,
      width: 20,
      color: '#000000',
      lineThickness: NE.getEngravingDefault('staffLineThickness'),
    });
    const doc = NE.createSvgDocument(
      { viewBoxWidth: 20, viewBoxHeight: 16, pxPerStaffSpace: 20, backgroundColor: '#ffffff' },
      [oneLine, fiveLine, sixLine],
    );
    matchSnapshot('staff-line-count-variants', doc, SNAPSHOT_DIR);
  });

  test('Phase 10: treble, bass, alto, and percussion clefs on their own staves render identically to the saved snapshot', () => {
    const rowHeight = 6;
    const rows = [
      { clef: NE.TREBLE_CLEF, note: ['G', 4] },
      { clef: NE.BASS_CLEF, note: ['F', 3] },
      { clef: NE.ALTO_CLEF, note: ['C', 4] },
      { clef: NE.PERCUSSION_CLEF, note: null },
    ];
    const parts = [];
    rows.forEach((row, i) => {
      const bottomY = i * rowHeight + 4;
      parts.push(
        NE.renderStaff(NE.computeStaffGeometry(5), {
          x: 0,
          y: bottomY,
          width: 20,
          color: '#000000',
          lineThickness: NE.getEngravingDefault('staffLineThickness'),
        }),
      );
      parts.push(
        NE.renderClef(row.clef, { x: 0.5, y: bottomY, color: '#000000', fontFamily: 'Bravura' }),
      );
      if (row.note) {
        const [step, octave] = row.note;
        const noteY = bottomY + NE.staffPositionForPitch(row.clef, step, octave);
        const notehead = NE.getGlyph('noteheadBlack');
        parts.push(NE.svgGlyphText(6, noteY, notehead.char, 'Bravura', { fill: '#000000' }));
      }
    });
    const doc = NE.createSvgDocument(
      {
        viewBoxWidth: 20,
        viewBoxHeight: rowHeight * rows.length,
        pxPerStaffSpace: 20,
        backgroundColor: '#ffffff',
      },
      parts,
    );
    matchSnapshot('clef-engine-all-clefs', doc, SNAPSHOT_DIR);
  });

  test('Phase 11: D major (2 sharps) key signature on treble and bass staves render identically to the saved snapshot', () => {
    const rowHeight = 6;
    const rows = [
      { clef: NE.TREBLE_CLEF, clefName: 'treble' },
      { clef: NE.BASS_CLEF, clefName: 'bass' },
    ];
    const parts = [];
    rows.forEach((row, i) => {
      const bottomY = i * rowHeight + 4;
      parts.push(
        NE.renderStaff(NE.computeStaffGeometry(5), {
          x: 0,
          y: bottomY,
          width: 20,
          color: '#000000',
          lineThickness: NE.getEngravingDefault('staffLineThickness'),
        }),
      );
      parts.push(
        NE.renderClef(row.clef, { x: 0.5, y: bottomY, color: '#000000', fontFamily: 'Bravura' }),
      );
      const accidentals = NE.keySignatureAccidentals(2, row.clefName); // D major: F# C#
      parts.push(
        NE.renderKeySignature(accidentals, {
          x: 3,
          spacing: 1,
          staffBottomY: bottomY,
          color: '#000000',
          fontFamily: 'Bravura',
        }),
      );
    });
    const doc = NE.createSvgDocument(
      {
        viewBoxWidth: 20,
        viewBoxHeight: rowHeight * rows.length,
        pxPerStaffSpace: 20,
        backgroundColor: '#ffffff',
      },
      parts,
    );
    matchSnapshot('key-signature-d-major', doc, SNAPSHOT_DIR);
  });

  test('Phase 12: common-time symbol, plain 7/8, and additive 3+2+2/8 time signatures render identically to the saved snapshot', () => {
    const rowHeight = 6;
    const sigs = [
      NE.timeSignature(4, 4, { symbol: 'common' }),
      NE.timeSignature(7, 8),
      NE.timeSignature(7, 8, { numeratorDisplay: '3+2+2' }),
    ];
    const parts = [];
    sigs.forEach((sig, i) => {
      const bottomY = i * rowHeight + 4;
      parts.push(
        NE.renderStaff(NE.computeStaffGeometry(5), {
          x: 0,
          y: bottomY,
          width: 20,
          color: '#000000',
          lineThickness: NE.getEngravingDefault('staffLineThickness'),
        }),
      );
      parts.push(
        NE.renderClef(NE.TREBLE_CLEF, {
          x: 0.5,
          y: bottomY,
          color: '#000000',
          fontFamily: 'Bravura',
        }),
      );
      parts.push(
        NE.renderTimeSignature(sig, {
          x: 3,
          staffBottomY: bottomY,
          color: '#000000',
          fontFamily: 'Bravura',
        }),
      );
    });
    const doc = NE.createSvgDocument(
      {
        viewBoxWidth: 20,
        viewBoxHeight: rowHeight * sigs.length,
        pxPerStaffSpace: 20,
        backgroundColor: '#ffffff',
      },
      parts,
    );
    matchSnapshot('time-signature-variants', doc, SNAPSHOT_DIR);
  });

  test('Phase 13: every barline type + a bar number render identically to the saved snapshot', () => {
    const metrics = {
      thinThickness: NE.getEngravingDefault('thinBarlineThickness'),
      thickThickness: NE.getEngravingDefault('thickBarlineThickness'),
      separation: NE.getEngravingDefault('barlineSeparation'),
      dotWidth: 0.4,
      dashLength: NE.getEngravingDefault('dashedBarlineDashLength'),
      gapLength: NE.getEngravingDefault('dashedBarlineGapLength'),
    };
    const types = ['single', 'double', 'final', 'repeatBegin', 'repeatEnd', 'repeatBoth', 'dashed'];
    const staffBottomY = 4;
    const parts = [
      NE.renderStaff(NE.computeStaffGeometry(5), {
        x: 0,
        y: staffBottomY,
        width: 40,
        color: '#000000',
        lineThickness: NE.getEngravingDefault('staffLineThickness'),
      }),
    ];
    let x = 2;
    types.forEach((type) => {
      const g = NE.computeBarlineGeometry(type, metrics);
      parts.push(
        NE.renderBarline(g, {
          x,
          staffBottomY,
          height: 4,
          color: '#000000',
          fontFamily: 'Bravura',
        }),
      );
      x += g.width + 3;
    });
    parts.push(
      NE.renderBarNumber(12, {
        x: 2,
        staffBottomY,
        offsetAboveStaff: 1,
        staffHeight: 4,
        color: '#000000',
        fontFamily: 'serif',
        fontSize: 2,
      }),
    );
    const doc = NE.createSvgDocument(
      { viewBoxWidth: x + 2, viewBoxHeight: 10, pxPerStaffSpace: 20, backgroundColor: '#ffffff' },
      parts,
    );
    matchSnapshot('barline-all-types', doc, SNAPSHOT_DIR);
  });

  test('Phase 14: middle C with a ledger line on both treble and bass staves render identically to the saved snapshot', () => {
    const rowHeight = 6;
    const rows = [
      { clef: NE.TREBLE_CLEF, clefName: 'treble' },
      { clef: NE.BASS_CLEF, clefName: 'bass' },
    ];
    const noteheadInk = NE.getGlyph('noteheadBlack').bBox;
    const parts = [];
    rows.forEach((row, i) => {
      const bottomY = i * rowHeight + 4;
      parts.push(
        NE.renderStaff(NE.computeStaffGeometry(5), {
          x: 0,
          y: bottomY,
          width: 20,
          color: '#000000',
          lineThickness: NE.getEngravingDefault('staffLineThickness'),
        }),
      );
      parts.push(
        NE.renderClef(row.clef, { x: 0.5, y: bottomY, color: '#000000', fontFamily: 'Bravura' }),
      );
      const position = NE.staffPositionForPitch(row.clef, 'C', 4);
      const noteX = 6;
      const ledgerLines = NE.computeLedgerLines(position, 5);
      parts.push(
        NE.renderLedgerLines(ledgerLines, {
          x: noteX,
          inkLeft: noteheadInk.bBoxSW[0],
          inkRight: noteheadInk.bBoxNE[0],
          staffBottomY: bottomY,
          extension: NE.getEngravingDefault('legerLineExtension'),
          thickness: NE.getEngravingDefault('legerLineThickness'),
          color: '#000000',
        }),
      );
      const notehead = NE.getGlyph('noteheadBlack');
      parts.push(
        NE.svgGlyphText(noteX, bottomY + position, notehead.char, 'Bravura', { fill: '#000000' }),
      );
    });
    const doc = NE.createSvgDocument(
      {
        viewBoxWidth: 20,
        viewBoxHeight: rowHeight * rows.length,
        pxPerStaffSpace: 20,
        backgroundColor: '#ffffff',
      },
      parts,
    );
    matchSnapshot('ledger-line-middle-c', doc, SNAPSHOT_DIR);
  });

  test('Phase 15: notehead shape selection (default, config override, explicit XML override) render identically to the saved snapshot', () => {
    const bottomY = 4;
    const parts = [
      NE.renderStaff(NE.computeStaffGeometry(5), {
        x: 0,
        y: bottomY,
        width: 20,
        color: '#000000',
        lineThickness: NE.getEngravingDefault('staffLineThickness'),
      }),
      NE.renderClef(NE.PERCUSSION_CLEF, {
        x: 0.5,
        y: bottomY,
        color: '#000000',
        fontFamily: 'Bravura',
      }),
    ];
    // Three drum voices on the same staff: a kick (plain duration default),
    // a hi-hat (config override -> X notehead), and a note with an explicit
    // XML <notehead>diamond</notehead> overriding everything.
    const notes = [
      { pitch: NE.unpitchedPitch('F', 4), x: 3, overridesByKey: {} },
      { pitch: NE.unpitchedPitch('G', 5), x: 6, overridesByKey: { G5: 'x' } },
      {
        pitch: NE.unpitchedPitch('A', 4),
        x: 9,
        overridesByKey: { A4: 'x' },
        explicitNotehead: 'diamond',
      },
    ];
    notes.forEach((n) => {
      const glyphName = NE.selectNoteheadGlyphName({
        pitch: n.pitch,
        durationType: 'quarter',
        overridesByKey: n.overridesByKey,
        explicitNotehead: n.explicitNotehead,
      });
      const y =
        bottomY +
        NE.staffPositionForPitch(NE.PERCUSSION_CLEF, n.pitch.displayStep, n.pitch.displayOctave);
      parts.push(
        NE.renderNotehead(glyphName, { x: n.x, y, color: '#000000', fontFamily: 'Bravura' }),
      );
    });
    const doc = NE.createSvgDocument(
      { viewBoxWidth: 20, viewBoxHeight: 8, pxPerStaffSpace: 20, backgroundColor: '#ffffff' },
      parts,
    );
    matchSnapshot('notehead-selection-variants', doc, SNAPSHOT_DIR);
  });

  test('Phase 16: automatic up/down stems plus a forced-direction drum pair render identically to the saved snapshot', () => {
    const bottomY = 4;
    const numLines = 5;
    const parts = [
      NE.renderStaff(NE.computeStaffGeometry(numLines), {
        x: 0,
        y: bottomY,
        width: 20,
        color: '#000000',
        lineThickness: NE.getEngravingDefault('staffLineThickness'),
      }),
      NE.renderClef(NE.TREBLE_CLEF, {
        x: 0.5,
        y: bottomY,
        color: '#000000',
        fontFamily: 'Bravura',
      }),
    ];
    const notehead = NE.getGlyph('noteheadBlack');
    const stemThickness = NE.getEngravingDefault('stemThickness');

    function drawNote(x, position, direction) {
      const y = bottomY + position;
      parts.push(
        NE.renderNotehead('noteheadBlack', { x, y, color: '#000000', fontFamily: 'Bravura' }),
      );
      const length = NE.computeStemLength(position, NE.middleLineY(numLines));
      parts.push(
        NE.renderStem({
          noteheadGlyphName: 'noteheadBlack',
          noteX: x,
          noteY: y,
          direction,
          length,
          thickness: stemThickness,
          color: '#000000',
        }),
      );
    }

    // Automatic: top-line note (above middle) -> down; bottom-line note (below middle) -> up.
    drawNote(4, -4, NE.automaticStemDirection(-4, NE.middleLineY(numLines)));
    drawNote(7, 0, NE.automaticStemDirection(0, NE.middleLineY(numLines)));
    // Forced direction pair, matching the drum hand/foot split: same
    // position, opposite forced directions regardless of what automatic
    // would have chosen.
    drawNote(11, -1, NE.resolveStemDirection({ positions: [-1], numLines, forcedDirection: 'up' }));
    drawNote(
      14,
      -1,
      NE.resolveStemDirection({ positions: [-1], numLines, forcedDirection: 'down' }),
    );

    const doc = NE.createSvgDocument(
      { viewBoxWidth: 20, viewBoxHeight: 10, pxPerStaffSpace: 20, backgroundColor: '#ffffff' },
      parts,
    );
    matchSnapshot('stem-direction-variants', doc, SNAPSHOT_DIR);
  });

  test('Phase 17: an unbeamed eighth-note flag (up and down) plus a beam-suppressed note render identically to the saved snapshot', () => {
    const bottomY = 4;
    const numLines = 5;
    const parts = [
      NE.renderStaff(NE.computeStaffGeometry(numLines), {
        x: 0,
        y: bottomY,
        width: 20,
        color: '#000000',
        lineThickness: NE.getEngravingDefault('staffLineThickness'),
      }),
      NE.renderClef(NE.TREBLE_CLEF, {
        x: 0.5,
        y: bottomY,
        color: '#000000',
        fontFamily: 'Bravura',
      }),
    ];
    const stemThickness = NE.getEngravingDefault('stemThickness');

    function drawNote(x, position, durationType, isBeamed) {
      const y = bottomY + position;
      parts.push(
        NE.renderNotehead('noteheadBlack', { x, y, color: '#000000', fontFamily: 'Bravura' }),
      );
      const direction = NE.automaticStemDirection(position, NE.middleLineY(numLines));
      const length = NE.computeStemLength(position, NE.middleLineY(numLines));
      parts.push(
        NE.renderStem({
          noteheadGlyphName: 'noteheadBlack',
          noteX: x,
          noteY: y,
          direction,
          length,
          thickness: stemThickness,
          color: '#000000',
        }),
      );
      if (NE.needsFlag(durationType, isBeamed)) {
        const anchor =
          NE.getGlyph('noteheadBlack').anchors[direction === 'up' ? 'stemUpSE' : 'stemDownNW'];
        const stemX = x + anchor[0];
        const attachY = y - anchor[1];
        const endY = direction === 'up' ? attachY - length : attachY + length;
        parts.push(
          NE.renderFlag(durationType, {
            x: stemX,
            y: endY,
            direction,
            color: '#000000',
            fontFamily: 'Bravura',
          }),
        );
      }
    }

    // Unbeamed eighth note high in the staff (down stem) -> gets a flag.
    drawNote(4, -4, 'eighth', false);
    // Unbeamed eighth note low in the staff (up stem) -> gets a flag.
    drawNote(8, 0, 'eighth', false);
    // Same duration, but beamed -> no flag drawn at all.
    drawNote(12, -4, 'eighth', true);

    const doc = NE.createSvgDocument(
      { viewBoxWidth: 20, viewBoxHeight: 10, pxPerStaffSpace: 20, backgroundColor: '#ffffff' },
      parts,
    );
    matchSnapshot('flag-variants', doc, SNAPSHOT_DIR);
  });

  test('Phase 18: whole/half/quarter rests plus a per-voice-offset collision fix render identically to the saved snapshot', () => {
    const bottomY = 4;
    const numLines = 5;
    const parts = [
      NE.renderStaff(NE.computeStaffGeometry(numLines), {
        x: 0,
        y: bottomY,
        width: 20,
        color: '#000000',
        lineThickness: NE.getEngravingDefault('staffLineThickness'),
      }),
      NE.renderClef(NE.TREBLE_CLEF, {
        x: 0.5,
        y: bottomY,
        color: '#000000',
        fontFamily: 'Bravura',
      }),
    ];

    function drawRest(x, durationType, voiceOffset) {
      const y = bottomY + NE.restY(durationType, numLines, voiceOffset);
      parts.push(
        NE.renderRest(NE.restGlyphName(durationType), {
          x,
          y,
          color: '#000000',
          fontFamily: 'Bravura',
        }),
      );
    }

    // The three named cases: whole (hangs from the 4th line, one above
    // middle), half (sits at the middle line), quarter (also the middle
    // line, plain default).
    drawRest(3, 'whole', 0);
    drawRest(6, 'half', 0);
    drawRest(9, 'quarter', 0);

    // The multi-voice collision fix: two quarter rests at the SAME
    // instant in different voices, offset apart instead of both landing
    // on the shared middle line (the exact bug hit once in the
    // pre-Phase-1 prototype).
    drawRest(13, 'quarter', 1);
    drawRest(13, 'quarter', -1);

    const doc = NE.createSvgDocument(
      { viewBoxWidth: 20, viewBoxHeight: 8, pxPerStaffSpace: 20, backgroundColor: '#ffffff' },
      parts,
    );
    matchSnapshot('rest-variants', doc, SNAPSHOT_DIR);
  });

  test('Phase 19: a key-contradicting accidental plus a 3-note chord stacking render identically to the saved snapshot', () => {
    const bottomY = 4;
    const numLines = 5;
    const parts = [
      NE.renderStaff(NE.computeStaffGeometry(numLines), {
        x: 0,
        y: bottomY,
        width: 24,
        color: '#000000',
        lineThickness: NE.getEngravingDefault('staffLineThickness'),
      }),
      NE.renderClef(NE.TREBLE_CLEF, {
        x: 0.5,
        y: bottomY,
        color: '#000000',
        fontFamily: 'Bravura',
      }),
    ];
    const notehead = NE.getGlyph('noteheadBlack');
    const accWidth = (alter) => {
      const g = NE.getGlyph(NE.accidentalGlyphName(alter));
      return g.bBox.bBoxNE[0] - g.bBox.bBoxSW[0];
    };

    // In D major (F#/C# implied), an F NATURAL contradicts the key and
    // needs a drawn accidental -- confirmed via the state machine, not
    // just drawn unconditionally.
    let state = NE.createAccidentalState(2);
    const noteX1 = 4;
    const y1 = bottomY + NE.staffPositionForPitch(NE.TREBLE_CLEF, 'F', 5);
    const decision = NE.evaluateAccidental(state, 'F', 5, 0);
    parts.push(
      NE.renderNotehead('noteheadBlack', {
        x: noteX1,
        y: y1,
        color: '#000000',
        fontFamily: 'Bravura',
      }),
    );
    if (decision.shouldDraw) {
      const glyphName = NE.accidentalGlyphName(0);
      const x = NE.accidentalX(noteX1, accWidth(0), 0);
      parts.push(
        NE.renderAccidental(glyphName, { x, y: y1, color: '#000000', fontFamily: 'Bravura' }),
      );
    }

    // A 3-note chord with close accidentals needing 3 separate columns.
    const chordX = 14;
    const chordPitches = [
      ['C', 5, -1], // Cb5
      ['B', 4, 0], // B natural (close to Cb5)
      ['A', 4, 1], // A#4 (close to B4)
    ];
    const chordYs = chordPitches.map(
      ([step, octave]) => bottomY + NE.staffPositionForPitch(NE.TREBLE_CLEF, step, octave),
    );
    const placements = NE.assignAccidentalColumns(chordYs.map((y) => y - bottomY));
    chordPitches.forEach(([, , alter], i) => {
      const y = chordYs[i];
      parts.push(
        NE.renderNotehead('noteheadBlack', {
          x: chordX,
          y,
          color: '#000000',
          fontFamily: 'Bravura',
        }),
      );
      const glyphName = NE.accidentalGlyphName(alter);
      const x = NE.accidentalX(chordX, accWidth(alter), placements[i].column);
      parts.push(NE.renderAccidental(glyphName, { x, y, color: '#000000', fontFamily: 'Bravura' }));
    });

    const doc = NE.createSvgDocument(
      { viewBoxWidth: 24, viewBoxHeight: 8, pxPerStaffSpace: 20, backgroundColor: '#ffffff' },
      parts,
    );
    matchSnapshot('accidental-variants', doc, SNAPSHOT_DIR);
  });

  test('Phase 21: renderFromMusicXml against the real simple-single-voice fixture renders identically to the saved snapshot', () => {
    const xml = fs.readFileSync(
      path.join(__dirname, '..', 'fixtures', 'musicxml', 'simple-single-voice.musicxml'),
      'utf8',
    );
    const { svg } = NE.renderFromMusicXml(xml, { domParser: testDomParser() });
    matchSnapshot('render-from-musicxml-simple', svg, SNAPSHOT_DIR);
  });

  test('Phase 24: a real beamed-eighths fixture renders identically to the saved snapshot (beams drawn, flags suppressed)', () => {
    const xml = fs.readFileSync(
      path.join(__dirname, '..', 'fixtures', 'musicxml', 'beamed-eighths.musicxml'),
      'utf8',
    );
    const { svg } = NE.renderFromMusicXml(xml, { domParser: testDomParser() });
    matchSnapshot('render-from-musicxml-beamed', svg, SNAPSHOT_DIR);
  });

  test('Phase 25: a real 2-voice drum groove renders identically to the saved snapshot (all drum stems up)', () => {
    const xml = fs.readFileSync(
      path.join(__dirname, '..', 'fixtures', 'musicxml', 'two-voice-drum-groove.musicxml'),
      'utf8',
    );
    const { svg } = NE.renderFromMusicXml(xml, { domParser: testDomParser() });
    matchSnapshot('render-from-musicxml-two-voice-drum', svg, SNAPSHOT_DIR);
  });

  test('Phase 26: a real tied-note fixture renders identically to the saved snapshot (tie curves above a high note)', () => {
    const xml = fs.readFileSync(
      path.join(__dirname, '..', 'fixtures', 'musicxml', 'tied-note.musicxml'),
      'utf8',
    );
    const { svg } = NE.renderFromMusicXml(xml, { domParser: testDomParser() });
    matchSnapshot('render-from-musicxml-tied-note', svg, SNAPSHOT_DIR);
  });

  test('Phase 35: a real v2-elements fixture (explicit notehead, grace notes, triplet, explicit stem, courtesy accidental) renders identically to the saved snapshot', () => {
    const xml = fs.readFileSync(
      path.join(__dirname, '..', 'fixtures', 'musicxml', 'v2-elements.musicxml'),
      'utf8',
    );
    const { svg } = NE.renderFromMusicXml(xml, { domParser: testDomParser() });
    matchSnapshot('render-from-musicxml-v2-elements', svg, SNAPSHOT_DIR);
  });

  test('Integration I: a real slur/tuplet fixture (below-side slur, bracketless beamed triplet, bracketed rest triplet) renders identically to the saved snapshot', () => {
    const xml = fs.readFileSync(
      path.join(__dirname, '..', 'fixtures', 'musicxml', 'slur-tuplet.musicxml'),
      'utf8',
    );
    const { svg } = NE.renderFromMusicXml(xml, { domParser: testDomParser() });
    matchSnapshot('render-from-musicxml-slur-tuplet', svg, SNAPSHOT_DIR);
  });

  test('Integration J: a real dynamics/hairpin fixture (a dynamic below the staff, a crescendo spanning a barline) renders identically to the saved snapshot', () => {
    const xml = fs.readFileSync(
      path.join(__dirname, '..', 'fixtures', 'musicxml', 'dynamics-hairpin.musicxml'),
      'utf8',
    );
    const { svg } = NE.renderFromMusicXml(xml, { domParser: testDomParser() });
    matchSnapshot('render-from-musicxml-dynamics-hairpin', svg, SNAPSHOT_DIR);
  });

  test('Integration L: the piano grand-staff fixture in PAGE mode (systems stacked on a page, clef/key restated, brace per system) renders identically to the saved snapshot', () => {
    const xml = fs.readFileSync(
      path.join(__dirname, '..', 'fixtures', 'musicxml', 'piano-grand-staff.musicxml'),
      'utf8',
    );
    const { svg } = NE.renderFromMusicXml(xml, {
      domParser: testDomParser(),
      config: { layout: { mode: 'page' } },
    });
    matchSnapshot('render-from-musicxml-page-mode', svg, SNAPSHOT_DIR);
  });

  test('Integration H: a real articulations/ornaments fixture (notehead-side marks, the marcato exception, an unconditional ornament) renders identically to the saved snapshot', () => {
    const xml = fs.readFileSync(
      path.join(__dirname, '..', 'fixtures', 'musicxml', 'articulations-ornaments.musicxml'),
      'utf8',
    );
    const { svg } = NE.renderFromMusicXml(xml, { domParser: testDomParser() });
    matchSnapshot('render-from-musicxml-articulations-ornaments', svg, SNAPSHOT_DIR);
  });

  test('Phase 41: a real gm-drum-mapping fixture (GM-driven notehead shape, position, and stem direction) renders identically to the saved snapshot', () => {
    const xml = fs.readFileSync(
      path.join(__dirname, '..', 'fixtures', 'musicxml', 'gm-drum-mapping.musicxml'),
      'utf8',
    );
    const { svg } = NE.renderFromMusicXml(xml, { domParser: testDomParser() });
    matchSnapshot('render-from-musicxml-gm-drum-mapping', svg, SNAPSHOT_DIR);
  });

  test('Integration A: a real piano grand-staff fixture (two staves, independent clefs, brace, continuous barline) renders identically to the saved snapshot', () => {
    const xml = fs.readFileSync(
      path.join(__dirname, '..', 'fixtures', 'musicxml', 'piano-grand-staff.musicxml'),
      'utf8',
    );
    const { svg } = NE.renderFromMusicXml(xml, { domParser: testDomParser() });
    matchSnapshot('render-from-musicxml-piano-grand-staff', svg, SNAPSHOT_DIR);
  });

  test('Integration B: a real two-part guitar fixture (notation part + 6-line tab part, stacked) renders identically to the saved snapshot', () => {
    const xml = fs.readFileSync(
      path.join(__dirname, '..', 'fixtures', 'musicxml', 'guitar-two-part-tab.musicxml'),
      'utf8',
    );
    const { svg } = NE.renderFromMusicXml(xml, { domParser: testDomParser() });
    matchSnapshot('render-from-musicxml-guitar-two-part-tab', svg, SNAPSHOT_DIR);
  });

  test('Integration C: a real guitar tab fixture (fret numbers on their own string lines, incl. a two-digit fret) renders identically to the saved snapshot', () => {
    const xml = fs.readFileSync(
      path.join(__dirname, '..', 'fixtures', 'musicxml', 'guitar-tab-frets.musicxml'),
      'utf8',
    );
    const { svg } = NE.renderFromMusicXml(xml, { domParser: testDomParser() });
    matchSnapshot('render-from-musicxml-guitar-tab-frets', svg, SNAPSHOT_DIR);
  });

  test('Integration D: a real tempo-mark fixture (dotted quarter = 96, assembled from real glyphs above the staff) renders identically to the saved snapshot', () => {
    const xml = fs.readFileSync(
      path.join(__dirname, '..', 'fixtures', 'musicxml', 'tempo-mark.musicxml'),
      'utf8',
    );
    const { svg } = NE.renderFromMusicXml(xml, { domParser: testDomParser() });
    matchSnapshot('render-from-musicxml-tempo-mark', svg, SNAPSHOT_DIR);
  });

  test('Phase 55: a real lead-sheet fixture (two lyric verses, four chord symbols, a rehearsal mark and a <words> direction) renders identically to the saved snapshot', () => {
    const xml = fs.readFileSync(
      path.join(__dirname, '..', 'fixtures', 'musicxml', 'text-layer.musicxml'),
      'utf8',
    );
    const { svg } = NE.renderFromMusicXml(xml, { domParser: testDomParser() });
    matchSnapshot('render-from-musicxml-text-layer', svg, SNAPSHOT_DIR);
  });

  test('Phase 56: tremolo, harmonic and arpeggio marks render identically to the saved snapshot', () => {
    const xml = fs.readFileSync(
      path.join(__dirname, '..', 'fixtures', 'musicxml', 'note-marks.musicxml'),
      'utf8',
    );
    const { svg } = NE.renderFromMusicXml(xml, { domParser: testDomParser() });
    matchSnapshot('render-from-musicxml-note-marks', svg, SNAPSHOT_DIR);
  });
  test('Phase 44 wiring: a real crossing-hands fixture (content-aware grand-staff distance, gap grown to 16) renders identically to the saved snapshot', () => {
    const xml = fs.readFileSync(
      path.join(__dirname, '..', 'fixtures', 'musicxml', 'piano-crossing-hands.musicxml'),
      'utf8',
    );
    const { svg } = NE.renderFromMusicXml(xml, { domParser: testDomParser() });
    matchSnapshot('render-from-musicxml-piano-crossing-hands', svg, SNAPSHOT_DIR);
  });
});

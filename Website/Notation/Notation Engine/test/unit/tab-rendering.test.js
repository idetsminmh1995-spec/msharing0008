import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = path.join(__dirname, '..', 'fixtures', 'musicxml');

const NE = loadEngine();
const domParser = testDomParser();

const load = (n) => fs.readFileSync(path.join(FIXTURES_DIR, n), 'utf8');

describe('tab string-to-line mapping (Integration C)', () => {
  test('string 1 is the TOP line and the last string is the BOTTOM line -- the mapping every source agrees on', () => {
    assert.equal(NE.tabStringPosition(1, 6), -5); // top line of a 6-line staff
    assert.equal(NE.tabStringPosition(6, 6), 0); // bottom line
  });

  test('middle strings land on their own lines, in order', () => {
    assert.deepEqual(
      [2, 3, 4, 5].map((s) => NE.tabStringPosition(s, 6)),
      [-4, -3, -2, -1],
    );
  });

  test('the mapping adapts to a 4-line (bass guitar) tab staff', () => {
    assert.equal(NE.tabStringPosition(1, 4), -3);
    assert.equal(NE.tabStringPosition(4, 4), 0);
  });

  test('a string outside the staff throws rather than silently drawing off-staff', () => {
    assert.throws(() => NE.tabStringPosition(7, 6), /outside a 6-line tab staff/);
    assert.throws(() => NE.tabStringPosition(0, 6), /outside a 6-line tab staff/);
  });
});

describe('string number glyphs (Part W Phase 1)', () => {
  const PITCHED = (stringNumber, clef = 'G', line = 2) =>
    `<?xml version="1.0"?><score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>${clef}</sign><line>${line}</line></clef></attributes><note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><type>whole</type><notations><technical><string>${stringNumber}</string></technical></notations></note></measure></part></score-partwise>`;

  const renderOriginal = (stringNumber) =>
    NE.renderFromMusicXml(PITCHED(stringNumber), {
      domParser,
      config: { glyphs: { source: 'original' } },
    });

  test('every string 0-13 maps to a real glyph', () => {
    for (let n = 0; n <= 13; n++) {
      const name = NE.stringNumberGlyphName(n);
      assert.equal(name, `guitarString${n}`);
      assert.notEqual(NE.getGlyph(name), undefined, name);
    }
  });

  test('a string past the SMuFL family has no numeral, rather than a wrong one', () => {
    for (const n of [14, 20, -1, 2.5]) {
      assert.equal(NE.stringNumberGlyphName(n), undefined, String(n));
    }
  });

  test('the whole family is drawn artwork, not a placeholder', () => {
    for (let n = 0; n <= 13; n++) {
      const glyph = NE.originalGlyph(`msharing.stringNumber.${n}`);
      assert.notEqual(glyph, undefined, `stringNumber ${n}`);
      assert.equal(glyph.status, 'implemented');
      assert.equal(glyph.smuflName, `guitarString${n}`);
      // A ring (two contours, evenodd) plus at least one numeral stroke.
      assert.equal(glyph.fills.length, 2);
      assert.equal(glyph.fillRule, 'evenodd');
      assert.ok(glyph.strokes.length >= 1);
    }
  });

  test('a single-digit ring is square and a two-digit ring is wider', () => {
    const one = NE.measureOriginalGlyph(NE.originalGlyph('msharing.stringNumber.3'));
    const two = NE.measureOriginalGlyph(NE.originalGlyph('msharing.stringNumber.12'));
    const oneHeight = one.bBox.bBoxNE[1] - one.bBox.bBoxSW[1];
    const oneWidth = one.bBox.bBoxNE[0] - one.bBox.bBoxSW[0];
    const twoWidth = two.bBox.bBoxNE[0] - two.bBox.bBoxSW[0];
    assert.equal(oneWidth, oneHeight);
    assert.ok(twoWidth > oneWidth);
  });

  test('a pitched staff draws the circled numeral from our own artwork', () => {
    const { svg } = renderOriginal(3);
    assert.match(svg, /data-glyph="guitarString3"/);
  });

  test('a TAB staff does not draw it -- the line already is the string', () => {
    const { svg } = NE.renderFromMusicXml(PITCHED(3, 'TAB', 5), {
      domParser,
      config: { glyphs: { source: 'original' } },
    });
    assert.doesNotMatch(svg, /data-glyph="guitarString\d+"/);
  });

  test('a note without a string number gains no numeral', () => {
    const withoutString = `<?xml version="1.0"?><score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note></measure></part></score-partwise>`;
    const { svg } = NE.renderFromMusicXml(withoutString, {
      domParser,
      config: { glyphs: { source: 'original' } },
    });
    assert.doesNotMatch(svg, /data-glyph="guitarString\d+"/);
  });

  test('a string past the family renders without throwing and draws no numeral', () => {
    const { svg } = renderOriginal(14);
    assert.doesNotMatch(svg, /data-glyph="guitarString14"/);
  });

  test('the real fixture draws every string number it names, single- and two-digit alike', () => {
    const { svg, diagnostics } = NE.renderFromMusicXml(load('string-numbers.musicxml'), {
      domParser,
      config: { glyphs: { source: 'original' } },
    });
    const drawn = [...svg.matchAll(/data-glyph="(guitarString\d+)"/g)].map((m) => m[1]);
    assert.deepEqual(drawn, ['guitarString1', 'guitarString5', 'guitarString12', 'guitarString3']);
    assert.equal(diagnostics.length, 0);
  });
});

describe('fret digit glyphs (Integration C)', () => {
  test('every single digit 0-9 maps to a real, distinct glyph', () => {
    const seen = new Set();
    for (let n = 0; n <= 9; n++) {
      const [glyph] = NE.fretDigitGlyphNames(n);
      assert.notEqual(NE.getGlyph(glyph), undefined, glyph);
      assert.ok(!seen.has(glyph), `duplicate glyph for ${n}`);
      seen.add(glyph);
    }
    assert.equal(seen.size, 10);
  });

  test("digits 6-9 resolve correctly despite SMuFL's non-contiguous codepoints", () => {
    // 0-5 live at U+ED10..ED15 but 6-9 jump to U+ED24..ED27, so computing
    // a codepoint arithmetically would silently produce wrong glyphs here.
    for (const n of [6, 7, 8, 9]) {
      const [glyph] = NE.fretDigitGlyphNames(n);
      assert.equal(glyph, `fingering${n}`);
      assert.notEqual(NE.getGlyph(glyph), undefined);
    }
  });

  test('a two-digit fret returns two glyphs, most significant first', () => {
    // Spread into this realm first -- the engine runs in a VM sandbox, so
    // deepEqual against a sandboxed array fails on reference identity
    // despite identical contents (the same quirk Phase 8's harness notes).
    assert.deepEqual([...NE.fretDigitGlyphNames(12)], ['fingering1', 'fingering2']);
    assert.deepEqual([...NE.fretDigitGlyphNames(24)], ['fingering2', 'fingering4']);
  });

  test('a negative or non-integer fret throws rather than rendering nonsense', () => {
    assert.throws(() => NE.fretDigitGlyphNames(-1), /non-negative integer/);
    assert.throws(() => NE.fretDigitGlyphNames(1.5), /non-negative integer/);
  });
});

describe('tab parsing (Integration C)', () => {
  test('<string> and <fret> are read from <notations><technical>', () => {
    const { score } = NE.parseMusicXml(load('guitar-tab-frets.musicxml'), { domParser });
    const events = [...score.parts[0].measures[0].voices[0].events];
    assert.equal(events[0].stringNumber, 6);
    assert.equal(events[0].fret, 0);
    assert.equal(events[2].stringNumber, 1);
    assert.equal(events[2].fret, 12);
  });
});

describe('tab rendering end to end (Integration C)', () => {
  const render = () => NE.renderFromMusicXml(load('guitar-tab-frets.musicxml'), { domParser });

  test('renders with no diagnostics -- a tab staff is no longer skipped', () => {
    assert.deepEqual([...render().diagnostics], []);
  });

  test('draws a six-line tab staff', () => {
    assert.equal((render().svg.match(/stroke-width="0\.13"/g) ?? []).length, 6);
  });

  test('each fret number sits centred ON its own string line', () => {
    const { svg } = render();
    // A tab staff's lines are 1.5 staff spaces apart, not 1 -- the house
    // own TAB staff types, and the room a fret number needs. So a 6-line
    // staff with its bottom line at y=8 has lines at 8, 6.5, 5, 3.5, 2
    // and 0.5, and string 6 is the bottom one.
    //
    // The digit is placed by its BASELINE, which sits below its own ink: a
    // baseline put ON the line leaves the whole number floating above it.
    // So the assertion is about the ink's centre, not the y attribute.
    const centresOn = (line, glyphName) => {
      const glyph = NE.getGlyph(glyphName);
      const found = [
        ...svg.matchAll(
          new RegExp(`<text x="([\\d.]+)" y="([\\d.]+)"[^>]*>${glyph.char}</text>`, 'g'),
        ),
      ].map((m) => {
        const baseline = Number(m[2]);
        return (baseline - glyph.bBox.bBoxNE[1] + (baseline - glyph.bBox.bBoxSW[1])) / 2;
      });
      assert.ok(found.length > 0, `${glyphName} is drawn`);
      for (const centre of found) {
        assert.ok(
          Math.abs(centre - line) < 0.02,
          `${glyphName}'s ink must be centred on the line at y=${line}, got ${centre}`,
        );
      }
    };

    centresOn(8, 'fingering0'); // fret 0 on string 6 (bottom line)
    centresOn(6.5, 'fingering3'); // fret 3 on string 5
    centresOn(2, 'fingering7'); // fret 7 on string 2
    centresOn(0.5, 'fingering1'); // fret 12's "1" on string 1 (top line)
  });

  test('a two-digit fret draws BOTH digits, side by side rather than overprinted', () => {
    const { svg } = render();
    const digits = ['fingering1', 'fingering2'];
    const boxes = digits.map((name) => NE.getGlyph(name).bBox);
    const inkTop = Math.max(...boxes.map((b) => b.bBoxNE[1]));
    const inkBottom = Math.min(...boxes.map((b) => b.bBoxSW[1]));
    const baseline = 0.5 + (inkTop + inkBottom) / 2;
    const onTopLine = [
      ...svg.matchAll(new RegExp(`<text x="([\\d.]+)" y="${baseline}"[^>]*>(.)</text>`, 'g')),
    ].filter((m) => m[2].codePointAt(0) >= 0xed10);
    assert.equal(onTopLine.length, 2, 'expected both digits of fret 12');
    assert.notEqual(onTopLine[0][1], onTopLine[1][1], 'digits must not share an x position');
    assert.ok(
      Number(onTopLine[1][1]) > Number(onTopLine[0][1]),
      'second digit must follow the first',
    );
    const firstDigitAdvance = NE.getGlyph('fingering1').advanceWidth;
    assert.ok(
      Math.abs(Number(onTopLine[1][1]) - Number(onTopLine[0][1]) - firstDigitAdvance) < 1e-9,
      "the second glyph origin must use the first glyph's Bravura advance, not its ink-box width",
    );
  });

  test('each number masks the staff line behind it', () => {
    const { svg } = render();
    // One background rect for the document, plus one mask per number (4).
    const rects = svg.match(/<rect[^>]*fill="#ffffff"/g) ?? [];
    assert.equal(rects.length, 5);
  });

  test('a tab note with no <string>/<fret> is reported, not silently dropped', () => {
    const { diagnostics } = NE.renderFromMusicXml(load('guitar-two-part-tab.musicxml'), {
      domParser,
    });
    assert.ok([...diagnostics].some((d) => d.code === 'TAB_NOTE_MISSING_STRING_OR_FRET'));
  });
});

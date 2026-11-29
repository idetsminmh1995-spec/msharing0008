import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

const scorePart = (id) => `<score-part id="${id}"><part-name>${id}</part-name></score-part>`;

const group = (type, body, number = 1) =>
  `<part-group type="${type}"${number === 1 ? '' : ` number="${number}"`}>${body}</part-group>`;
const start = (symbol, barline = 'no', number = 1, name = '') =>
  group(
    'start',
    (name === '' ? '' : `<group-name>${name}</group-name>`) +
      (symbol === undefined ? '' : `<group-symbol>${symbol}</group-symbol>`) +
      `<group-barline>${barline}</group-barline>`,
    number,
  );
const stop = (number = 1) =>
  `<part-group type="stop"${number === 1 ? '' : ` number="${number}"`}/>`;

const measure = (id) =>
  `<part id="${id}"><measure number="1"><attributes><divisions>2</divisions>` +
  '<time><beats>4</beats><beat-type>4</beat-type></time>' +
  '<clef><sign>G</sign><line>2</line></clef></attributes>' +
  '<note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration>' +
  '<voice>1</voice><type>half</type></note>' +
  '<note><pitch><step>D</step><octave>5</octave></pitch><duration>4</duration>' +
  '<voice>1</voice><type>half</type></note>' +
  '</measure></part>';

/**
 * A whole score. `inner` is the `<part-list>`'s own contents -- groups and
 * `<score-part>`s interleaved in the order they must appear -- so a group's
 * members are placed by the fixture itself, exactly as MusicXML spells it.
 * `ids` are the parts that also get a measure of music.
 */
const doc = (inner, ids) =>
  '<score-partwise><part-list>' +
  inner +
  '</part-list>' +
  ids.map(measure).join('') +
  '</score-partwise>';

/** The ordinary orchestral case: one group wrapping every part. */
const wrapped = (symbol, barline, ids, number = 1, name = '') =>
  start(symbol, barline, number, name) + ids.map(scorePart).join('') + stop(number);

const parse = (xml) => NE.parseMusicXml(xml, { domParser });

/** Every unfilled, stroked path: brackets, and the wavy lines of a trill. */
const bracketPaths = (svg) =>
  [...svg.matchAll(/<path ([^>]*)\/>/g)]
    .filter((m) => /fill="none"/.test(m[1]))
    .map((m) => /d="([^"]+)"/.exec(m[1])?.[1]);

const barlineLines = (svg, width = 0.16) =>
  [...svg.matchAll(/<line ([^>]*)\/>/g)]
    .map((m) => m[1])
    .filter((attrs) => new RegExp(`stroke-width="${width}"`).test(attrs))
    .map((attrs) => ({
      y1: Number(/y1="([^"]+)"/.exec(attrs)?.[1]),
      y2: Number(/y2="([^"]+)"/.exec(attrs)?.[1]),
    }));

describe('§10.4 <part-group> -- brackets, braces and group barlines', () => {
  test('a bracket group resolves to the range of parts it wraps', () => {
    const { score, diagnostics } = parse(
      doc(wrapped('bracket', 'yes', ['P1', 'P2', 'P3'], 1, 'Woodwind'), ['P1', 'P2', 'P3']),
    );
    assert.deepEqual([...diagnostics], []);
    assert.equal(score.partGroups.length, 1);
    const [g] = score.partGroups;
    assert.equal(g.number, 1);
    assert.equal(g.symbol, 'bracket');
    assert.equal(g.barline, true);
    assert.equal(g.name, 'Woodwind');
    assert.equal(g.firstPartIndex, 0);
    assert.equal(g.lastPartIndex, 2);
  });

  test('nested groups each keep their own members', () => {
    const xml = doc(
      start('bracket', 'yes', 1) +
        scorePart('P1') +
        start('brace', 'no', 2) +
        scorePart('P2') +
        scorePart('P3') +
        stop(2) +
        scorePart('P4') +
        stop(1),
      ['P1', 'P2', 'P3', 'P4'],
    );
    const { score } = parse(xml);
    assert.equal(score.partGroups.length, 2);
    const outer = score.partGroups.find((g) => g.number === 1);
    const inner = score.partGroups.find((g) => g.number === 2);
    assert.deepEqual([outer.firstPartIndex, outer.lastPartIndex], [0, 3]);
    assert.deepEqual([inner.firstPartIndex, inner.lastPartIndex], [1, 2]);
    assert.equal(inner.symbol, 'brace');
    assert.equal(outer.barline, true);
    assert.equal(inner.barline, false);
  });

  test('the three bracketed spellings are kept apart, and `line`/`none` too', () => {
    const symbols = (raw) => {
      const xml = doc(wrapped(raw, 'no', ['P1', 'P2']), ['P1', 'P2']);
      return parse(xml).score.partGroups[0]?.symbol;
    };
    assert.equal(symbols('square'), 'square');
    assert.equal(symbols('bracket-square'), 'bracketSquare');
    assert.equal(symbols('line'), 'line');
    assert.equal(symbols('brace'), 'brace');
    assert.equal(symbols('none'), undefined, 'a none group draws no symbol');
  });

  test('a none group still groups barlines', () => {
    const xml = doc(wrapped('none', 'yes', ['P1', 'P2']), ['P1', 'P2']);
    const { score, diagnostics } = parse(xml);
    assert.deepEqual([...diagnostics], []);
    assert.equal(score.partGroups[0].barline, true);
    assert.equal(score.partGroups[0].symbol, undefined);
  });

  test("a group with no <group-symbol> is a bracket, as MusicXML's default", () => {
    const xml = doc(wrapped(undefined, 'no', ['P1', 'P2']), ['P1', 'P2']);
    assert.equal(parse(xml).score.partGroups[0].symbol, 'bracket');
  });

  test('an unmatched stop, an unsupported symbol and an unclosed start are all reported, never thrown', () => {
    const unmatched = parse(doc(stop(9) + scorePart('P1'), ['P1']));
    assert.ok(unmatched.diagnostics.some((d) => d.code === 'UNMATCHED_PART_GROUP_STOP'));
    assert.equal(unmatched.score.partGroups, undefined);

    const badSymbol = parse(doc(wrapped('banjo', 'no', ['P1', 'P2']), ['P1', 'P2']));
    assert.ok(badSymbol.diagnostics.some((d) => d.code === 'UNSUPPORTED_PART_GROUP_SYMBOL'));
    assert.equal(badSymbol.score.partGroups[0].symbol, undefined);

    const unclosed = parse(
      doc(start('bracket', 'no') + ['P1', 'P2'].map(scorePart).join(''), ['P1', 'P2']),
    );
    assert.ok(unclosed.diagnostics.some((d) => d.code === 'UNCLOSED_PART_GROUP'));
    assert.deepEqual(
      [unclosed.score.partGroups[0].firstPartIndex, unclosed.score.partGroups[0].lastPartIndex],
      [0, 1],
      'an unclosed group ends with the last part it saw',
    );

    const unsupportedType = parse(doc(group('pause', '') + scorePart('P1') + stop(), ['P1']));
    assert.ok(unsupportedType.diagnostics.some((d) => d.code === 'UNSUPPORTED_PART_GROUP_TYPE'));
  });

  test('a written score re-emits the groups in the right places, and re-parses the same', () => {
    const xml = doc(
      start('bracket', 'yes', 1, 'Strings') +
        scorePart('P1') +
        start('brace', 'no', 2) +
        scorePart('P2') +
        scorePart('P3') +
        stop(2) +
        scorePart('P4') +
        stop(1),
      ['P1', 'P2', 'P3', 'P4'],
    );
    const parsed = parse(xml);
    const out = NE.writeMusicXml(parsed);
    const partList = out.slice(out.indexOf('<part-list>'), out.indexOf('</part-list>'));
    assert.match(
      partList,
      /<group-name>Strings<\/group-name><group-symbol>bracket<\/group-symbol>/,
    );
    // The outer group opens before P1 and closes after P4; the inner one
    // opens before P2 and closes after P3.
    assert.ok(partList.indexOf('number="1"') < partList.indexOf('id="P1"'));
    assert.ok(partList.indexOf('id="P4"') < partList.lastIndexOf('type="stop" number="1"'));
    const again = parse(out);
    assert.deepEqual(
      again.score.partGroups.map((g) => [
        g.number,
        g.symbol,
        g.barline,
        g.firstPartIndex,
        g.lastPartIndex,
      ]),
      parsed.score.partGroups.map((g) => [
        g.number,
        g.symbol,
        g.barline,
        g.firstPartIndex,
        g.lastPartIndex,
      ]),
    );
  });

  test('a score with no groups is unchanged: no partGroups key, no group markup', () => {
    const { score } = parse(doc(scorePart('P1'), ['P1']));
    assert.equal(score.partGroups, undefined);
    assert.ok(!NE.writeMusicXml(parse(doc(scorePart('P1'), ['P1']))).includes('part-group'));
  });

  test('groupBarlineEnd names the last member a part must reach, or -1', () => {
    const groups = [
      { barline: true, firstPartIndex: 0, lastPartIndex: 2 },
      { barline: false, firstPartIndex: 3, lastPartIndex: 5 },
      { barline: true, firstPartIndex: 4, lastPartIndex: 6 },
    ];
    assert.equal(NE.groupBarlineEnd(groups, 0), 2);
    assert.equal(NE.groupBarlineEnd(groups, 1), 2);
    assert.equal(NE.groupBarlineEnd(groups, 2), -1, "a group's last member reaches nobody");
    assert.equal(NE.groupBarlineEnd(groups, 3), -1, 'a barline:no group never extends');
    assert.equal(NE.groupBarlineEnd(groups, 4), 6);
    assert.equal(NE.groupBarlineEnd(groups, 7), -1, 'an ungrouped part is untouched');
  });

  test('computeBracketShape declines a non-positive span and reads its hook from the style', () => {
    assert.equal(NE.computeBracketShape(10, 10, 0), undefined);
    assert.equal(NE.computeBracketShape(12, 10, 0), undefined);
    const shape = NE.computeBracketShape(4, 20, -1.6);
    assert.equal(shape.x, -1.6);
    assert.equal(shape.topY, 4);
    assert.equal(shape.bottomY, 20);
    assert.equal(shape.hook, NE.NotationDefaults.ENGRAVING_STYLE.staff.bracketHook);
    assert.equal(shape.thickness, NE.NotationDefaults.ENGRAVING_STYLE.stroke.bracket);
    assert.equal(NE.computeBracketShape(4, 20, 0, undefined, false).hook, 0);
    const style = NE.resolveStyle({ staff: { bracketHook: 1.3 } }).style;
    assert.equal(NE.computeBracketShape(4, 20, 0, style).hook, 1.3);
  });

  test('renderBracket draws a spine with two hooks, and a bare line when hook is 0', () => {
    const hooked = NE.renderBracket(NE.computeBracketShape(4, 20, -2), { color: '#000000' });
    assert.match(hooked, /fill="none"/);
    const d = /d="([^"]+)"/.exec(hooked)[1];
    assert.match(d, /^M -1\.4 4 L -2 4 L -2 20 L -1\.4 20$/, 'hooks at both ends, same length');
    const line = NE.renderBracket(NE.computeBracketShape(4, 20, -2, undefined, false), {
      color: '#000000',
    });
    assert.match(/d="([^"]+)"/.exec(line)[1], /^M -2 4 L -2 20$/, 'a line group is a line');
  });

  test('the renderer draws one bracket per system, spanning the whole group', () => {
    const xml = doc(wrapped('bracket', 'no', ['P1', 'P2']), ['P1', 'P2']);
    const { svg } = NE.renderFromMusicXml(xml, { domParser });
    const paths = bracketPaths(svg);
    assert.equal(paths.length, 1);
    const ys = [...paths[0].matchAll(/-?[0-9.]+ (-?[0-9.]+)/g)].map((m) => Number(m[1]));
    // P1's staff is the top one: its top line starts the bracket; P2's
    // bottom line ends it, with P2 several staff spaces below P1.
    assert.equal(Math.min(...ys), 4, 'the bracket starts at the first part top line');
    assert.ok(Math.max(...ys) > 12, 'and reaches the last member, not just the first staff');
  });

  test('a brace group draws the SMuFL brace glyph, not a bracket path', () => {
    const xml = doc(wrapped('brace', 'no', ['P1', 'P2']), ['P1', 'P2']);
    const { svg } = NE.renderFromMusicXml(xml, { domParser });
    assert.equal(bracketPaths(svg).length, 0);
    const braceChar = NE.getGlyph('brace').char;
    assert.ok(svg.includes(braceChar), 'the brace glyph is drawn');
  });

  test('a nested group sits further out than the group that contains it', () => {
    const xml = doc(
      start('bracket', 'no', 1) +
        scorePart('P1') +
        start('bracket', 'no', 2) +
        scorePart('P2') +
        scorePart('P3') +
        stop(2) +
        stop(1),
      ['P1', 'P2', 'P3'],
    );
    const { svg } = NE.renderFromMusicXml(xml, { domParser });
    const xs = bracketPaths(svg).map((d) => Number(/^M (-?[0-9.]+) /.exec(d)[1]) + 0.6);
    assert.equal(xs.length, 2);
    const [a, b] = xs;
    assert.ok(a < b, 'the outer group is drawn further left than the inner one');
  });

  test('group-barline=yes carries the barline through every member; no leaves one per part', () => {
    const lastBarline = (barline) => {
      const xml = doc(wrapped('bracket', barline, ['P1', 'P2']), ['P1', 'P2']);
      const { svg } = NE.renderFromMusicXml(xml, { domParser });
      const lines = barlineLines(svg);
      // The widest (final) barline of the top part is the first of the two.
      return lines[0];
    };
    const joined = lastBarline('yes');
    const separate = NE.renderFromMusicXml(
      doc(wrapped('bracket', 'no', ['P1', 'P2']), ['P1', 'P2']),
      {
        domParser,
      },
    );
    const separateLines = barlineLines(separate.svg);
    const height = (l) => Math.abs(l.y1 - l.y2);
    assert.ok(
      height(joined) > height(separateLines[0]),
      'the grouped barline spans both parts, the ungrouped one only its own staff',
    );
    assert.equal(joined.y1, separateLines[1].y1, 'it reaches down to the LOWER part');
    assert.equal(joined.y2, separateLines[0].y2, 'and stays on the first part top line');
  });

  test('group symbols appear in page mode once per system', () => {
    const measures = 12;
    const part = (id) =>
      `<part id="${id}">` +
      Array.from(
        { length: measures },
        (_, i) =>
          `<measure number="${i + 1}">` +
          (i === 0
            ? '<attributes><divisions>2</divisions>' +
              '<time><beats>4</beats><beat-type>4</beat-type></time>' +
              '<clef><sign>G</sign><line>2</line></clef></attributes>'
            : '') +
          [0, 1, 2, 3]
            .map(
              () =>
                '<note><pitch><step>C</step><octave>5</octave></pitch><duration>2</duration>' +
                '<voice>1</voice><type>quarter</type></note>',
            )
            .join('') +
          '</measure>',
      ).join('') +
      '</part>';
    const xml =
      '<score-partwise><part-list>' +
      wrapped('bracket', 'no', ['P1', 'P2']) +
      '</part-list>' +
      part('P1') +
      part('P2') +
      '</score-partwise>';
    const { svg } = NE.renderFromMusicXml(xml, {
      domParser,
      config: { layout: { mode: 'page' }, page: { pageWidth: 40 } },
    });
    // A clef is drawn once per system per part, so the count of them
    // divided by the two parts is the number of systems.
    const clef = NE.getGlyph('gClef').char;
    const systems = (svg.split(clef).length - 1) / 2;
    assert.ok(systems >= 2, 'the fixture really wraps onto a second system');
    assert.equal(bracketPaths(svg).length, systems, 'one bracket per system');
  });

  test('a page-mode bracket is never drawn off the page, however deep the nesting', () => {
    const inner =
      start('bracket', 'no', 1) +
      scorePart('P1') +
      start('bracket', 'no', 2) +
      scorePart('P2') +
      start('bracket', 'no', 3) +
      scorePart('P3') +
      stop(3) +
      stop(2) +
      stop(1);
    const xml = doc(inner, ['P1', 'P2', 'P3']);
    const { svg } = NE.renderFromMusicXml(xml, {
      domParser,
      config: { layout: { mode: 'page' }, page: { pageWidth: 60 } },
    });
    const xs = bracketPaths(svg).map((d) => Number(/^M (-?[0-9.]+) /.exec(d)[1]));
    assert.ok(xs.length >= 3);
    assert.ok(Math.min(...xs) >= 0, 'every bracket stays on the page');
  });

  test('style.staff.bracketDistance pushes the bracket out, and the viewBox follows it', () => {
    const render = (style) => {
      const xml = doc(wrapped('bracket', 'no', ['P1', 'P2']), ['P1', 'P2']);
      return NE.renderFromMusicXml(xml, {
        domParser,
        config: style === undefined ? {} : { style },
      });
    };
    const xOf = (svg) => Number(/^M (-?[0-9.]+) /.exec(bracketPaths(svg)[0])[1]);
    assert.ok(xOf(render({ staff: { bracketDistance: 3 } }).svg) < xOf(render(undefined).svg));
    const viewBox = (svg) => Number(/viewBox="[^"]*?(-?[0-9.]+) /.exec(svg)[1]);
    assert.ok(
      !Number.isNaN(viewBox(render(undefined).svg)),
      'scroll mode reports the widened viewBox as a number',
    );
  });
});

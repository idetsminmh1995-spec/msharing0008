import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

const note = (step, extra = '') =>
  '<note><pitch><step>' +
  step +
  '</step><octave>5</octave></pitch><duration>2</duration>' +
  '<voice>1</voice><type>quarter</type>' +
  extra +
  '</note>';

const wavy = (type, number) =>
  `<notations><ornaments><trill-mark/><wavy-line type="${type}"${
    number === undefined ? '' : ` number="${number}"`
  }/></ornaments></notations>`;

const score = (...notes) =>
  '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
  '<measure number="1"><attributes><divisions>2</divisions>' +
  '<time><beats>4</beats><beat-type>4</beat-type></time>' +
  '<clef><sign>G</sign><line>2</line></clef></attributes>' +
  notes.join('') +
  '</measure></part></score-partwise>';

/** Every stroked path in the markup -- a trill extension is the only unfilled one this engine draws. */
const strokedPaths = (svg) =>
  [...svg.matchAll(/<path ([^>]*)\/>/g)]
    .filter((m) => /fill="none"/.test(m[1]))
    .map((m) => /d="([^"]+)"/.exec(m[1])?.[1]);

describe('§9.20 <wavy-line> -- the trill extension', () => {
  test('the shape declines a span shorter than one full wave', () => {
    assert.equal(NE.computeWavyLineShape(10, 10.5, 0), undefined);
    assert.equal(NE.computeWavyLineShape(10, 9, 0), undefined);
  });

  test('the shape fits a whole number of half-waves into the span', () => {
    const shape = NE.computeWavyLineShape(0, 5, 2);
    assert.ok(shape !== undefined);
    assert.equal(shape.startX, 0);
    assert.equal(shape.endX, 5);
    assert.equal(shape.y, 2);
    const halfWaves = (shape.endX - shape.startX) / shape.halfWave;
    assert.equal(halfWaves, Math.round(halfWaves), 'ends land on the centre line');
  });

  test('amplitude, wavelength and pen all come from the style table', () => {
    const style = NE.resolveStyle({
      ornament: { wavyAmplitude: 0.9, wavyWavelength: 2 },
    }).style;
    const shape = NE.computeWavyLineShape(0, 6, 0, style);
    assert.equal(shape.amplitude, 0.9);
    // 6 / (2/2) = 6 half-waves
    assert.equal(shape.halfWave, 1);
  });

  test('the path starts and ends on the centre line, and crests at the amplitude', () => {
    const shape = NE.computeWavyLineShape(0, 3, 10);
    const d = NE.wavyLinePath(shape);
    assert.ok(d.startsWith('M 0 10'));
    const ys = [...d.matchAll(/[MQ] (-?[0-9.]+) (-?[0-9.]+)/g)].map((m) => Number(m[2]));
    assert.ok(Math.min(...ys) < 10 && Math.max(...ys) > 10, 'the wave swings both ways');
    // A quadratic reaches half its control offset, so the control sits at 2x.
    assert.ok(Math.min(...ys) <= 10 - shape.amplitude * 2 + 1e-9);
    // Every second segment must return to the centre line.
    const ends = [...d.matchAll(/Q -?[0-9.]+ -?[0-9.]+ (-?[0-9.]+) (-?[0-9.]+)/g)].map((m) =>
      Number(m[2]),
    );
    assert.ok(ends.every((y) => y === 10));
  });

  test('the parser reads start/stop spans, and defaults the number to 1', () => {
    const parsed = NE.parseMusicXml(score(note('C', wavy('start')), note('D', wavy('stop'))), {
      domParser,
    });
    const events = parsed.score.parts[0].measures[0].voices[0].events.filter(
      (e) => e.kind === 'note',
    );
    assert.deepEqual([...events[0].wavyLineStarts], [1]);
    assert.equal(events[0].wavyLineStops, undefined);
    assert.deepEqual([...events[1].wavyLineStops], [1]);
    assert.deepEqual([...events[0].ornaments], ['trill'], 'the mark and its span are separate');
  });

  test('the parser keeps a numbered span apart from an unnumbered one', () => {
    const parsed = NE.parseMusicXml(
      score(note('C', wavy('start', 2)), note('D', wavy('stop', 2))),
      { domParser },
    );
    const events = parsed.score.parts[0].measures[0].voices[0].events.filter(
      (e) => e.kind === 'note',
    );
    assert.deepEqual([...events[0].wavyLineStarts], [2]);
    assert.deepEqual([...events[1].wavyLineStops], [2]);
  });

  test('a <wavy-line> is not reported as an unsupported ornament any more', () => {
    const parsed = NE.parseMusicXml(score(note('C', wavy('start')), note('D', wavy('stop'))), {
      domParser,
    });
    assert.equal(parsed.diagnostics.filter((d) => d.code === 'UNSUPPORTED_ORNAMENT').length, 0);
  });

  test('type="continue" draws nothing and says nothing', () => {
    const parsed = NE.parseMusicXml(score(note('C', wavy('continue'))), { domParser });
    const events = parsed.score.parts[0].measures[0].voices[0].events.filter(
      (e) => e.kind === 'note',
    );
    assert.equal(events[0].wavyLineStarts, undefined);
    assert.equal(events[0].wavyLineStops, undefined);
    assert.equal(
      parsed.diagnostics.filter((d) => d.code === 'UNSUPPORTED_WAVY_LINE_TYPE').length,
      0,
    );
  });

  test('the written score keeps the span, and re-parsing finds it again', () => {
    const parsed = NE.parseMusicXml(
      score(note('C', wavy('start', 3)), note('D', wavy('stop', 3))),
      { domParser },
    );
    const out = NE.writeMusicXml(parsed);
    assert.ok(out.includes('<wavy-line type="start" number="3"/>'));
    assert.ok(out.includes('<wavy-line type="stop" number="3"/>'));
    const again = NE.parseMusicXml(out, { domParser });
    const events = again.score.parts[0].measures[0].voices[0].events.filter(
      (e) => e.kind === 'note',
    );
    assert.deepEqual([...events[0].wavyLineStarts], [3]);
    assert.deepEqual([...events[1].wavyLineStops], [3]);
  });

  test('the renderer draws one level zigzag between the two notes', () => {
    const result = NE.renderFromMusicXml(
      score(note('C', wavy('start')), note('D'), note('E', wavy('stop'))),
      { domParser, config: { spacing: { justify: false } } },
    );
    const paths = strokedPaths(result.svg);
    assert.equal(paths.length, 1, 'exactly one trill extension');
    const d = paths[0];
    const startY = Number(/^M -?[0-9.]+ (-?[0-9.]+)/.exec(d)[1]);
    const endY = Number(/([MQ]) /g.exec(d) && /Q[^Q]*?(-?[0-9.]+) (-?[0-9.]+)$/.exec(d)[2]);
    assert.equal(startY, endY, 'level: both ends on the same centre line');
    assert.equal(result.diagnostics.filter((x) => x.code === 'UNMATCHED_WAVY_LINE').length, 0);
  });

  test('a stop with no start is a diagnostic, never a crash or a stray line', () => {
    const result = NE.renderFromMusicXml(score(note('C'), note('D', wavy('stop'))), {
      domParser,
    });
    assert.equal(strokedPaths(result.svg).length, 0);
    assert.equal(result.diagnostics.filter((x) => x.code === 'UNMATCHED_WAVY_LINE').length, 1);
  });

  test('a start that never stops is reported at the end of the part', () => {
    const result = NE.renderFromMusicXml(score(note('C', wavy('start')), note('D')), {
      domParser,
    });
    assert.equal(strokedPaths(result.svg).length, 0);
    const reported = result.diagnostics.filter((x) => x.code === 'UNMATCHED_WAVY_LINE');
    assert.equal(reported.length, 1);
    assert.match(reported[0].message, /no matching stop/);
  });

  test('style.ornament.wavyAmplitude changes how far the zigzag swings', () => {
    const spread = (style) => {
      const result = NE.renderFromMusicXml(
        score(note('C', wavy('start')), note('D', wavy('stop'))),
        { domParser, config: style === undefined ? {} : { style } },
      );
      const d = strokedPaths(result.svg)[0];
      const ys = [...d.matchAll(/[MQ] -?[0-9.]+ (-?[0-9.]+)/g)].map((m) => Number(m[1]));
      return Math.max(...ys) - Math.min(...ys);
    };
    assert.ok(spread({ ornament: { wavyAmplitude: 0.8 } }) > spread(undefined));
  });

  test('a span crossing a barline is drawn across both measures', () => {
    const xml =
      '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
      '<measure number="1"><attributes><divisions>2</divisions>' +
      '<time><beats>2</beats><beat-type>4</beat-type></time>' +
      '<clef><sign>G</sign><line>2</line></clef></attributes>' +
      note('C', wavy('start')) +
      note('D') +
      '</measure>' +
      '<measure number="2">' +
      note('E') +
      note('F', wavy('stop')) +
      '</measure>' +
      '</part></score-partwise>';
    const result = NE.renderFromMusicXml(xml, { domParser });
    assert.equal(strokedPaths(result.svg).length, 1, 'one span, not one per measure');
    assert.equal(result.diagnostics.filter((x) => x.code === 'UNMATCHED_WAVY_LINE').length, 0);
  });
});

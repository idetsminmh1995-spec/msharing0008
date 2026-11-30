import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';
import { engineSources, makeStyleReader } from '../helpers/style-reads.js';

const NE = loadEngine();
const root = fileURLToPath(new URL('../../', import.meta.url));

/**
 * `ENGRAVING_STYLE` is the engine's whole style surface, and `config.style` is
 * a deep partial of it, so every knob is settable by construction. A knob
 * nothing reads is worse than a missing one: it accepts a host's value and
 * draws the same picture anyway.
 *
 * `UNWIRED_STYLE_PATHS` names the knobs that are still unread, with a reason.
 * These tests keep that list exact in BOTH directions, so the surface cannot
 * drift: a knob added to the table must either be read or be listed, and a
 * knob that gets wired must leave the list.
 */

/** Every `section.field` in the table, as a dotted path. */
function stylePaths() {
  const out = [];
  for (const [section, fields] of Object.entries(NE.NotationDefaults.ENGRAVING_STYLE)) {
    if (fields === null || typeof fields !== 'object') continue;
    for (const field of Object.keys(fields)) out.push(`${section}.${field}`);
  }
  return out;
}

const isRead = makeStyleReader(
  engineSources(root),
  styleGroups(),
  NE.ALIAS_STYLE_PATHS,
);

/** The table's own section names -- every key that holds a group of knobs. */
function styleGroups() {
  return Object.entries(NE.NotationDefaults.ENGRAVING_STYLE)
    .filter(([, fields]) => fields !== null && typeof fields === 'object')
    .map(([section]) => section);
}

describe('the style surface has no silently dead knobs', () => {
  test('the table declares the knobs the unread list talks about', () => {
    const declared = new Set(stylePaths());
    for (const path of Object.keys(NE.UNWIRED_STYLE_PATHS)) {
      assert.ok(declared.has(path), `${path} is listed as unread but is not in ENGRAVING_STYLE`);
    }
  });

  test('every unread knob in the table is on the list', () => {
    const listed = new Set(Object.keys(NE.UNWIRED_STYLE_PATHS));
    const missing = stylePaths().filter((path) => !isRead(path) && !listed.has(path));
    assert.deepEqual(
      missing,
      [],
      `these style knobs are read by nothing and not listed in UNWIRED_STYLE_PATHS: ${missing.join(', ')}`,
    );
  });

  test('every knob on the list is still unread, so the list cannot rot', () => {
    const stale = Object.keys(NE.UNWIRED_STYLE_PATHS).filter((path) => isRead(path));
    assert.deepEqual(
      stale,
      [],
      `these knobs are now read by the engine and must leave UNWIRED_STYLE_PATHS: ${stale.join(', ')}`,
    );
  });

  test('each entry says why, in the caller’s own terms', () => {
    for (const [path, reason] of Object.entries(NE.UNWIRED_STYLE_PATHS)) {
      assert.equal(typeof reason, 'string', `${path} needs a reason`);
      assert.ok(reason.length > 10, `${path}'s reason is too terse to act on: ${reason}`);
    }
  });

  test('the table is big enough that this is a real guarantee', () => {
    assert.ok(stylePaths().length > 100, `only ${stylePaths().length} style paths found`);
  });
});

describe('a knob nothing reads says so instead of doing nothing', () => {
  const diagnostics = (style) => NE.resolveConfigWithDiagnostics({ style }).diagnostics;

  test('an unread knob is reported as UNSUPPORTED_STYLE_PATH', () => {
    const found = diagnostics({ stem: { slashThickness: 0.3 } });
    const hit = found.find((d) => d.path === 'style.stem.slashThickness');
    assert.ok(hit, 'no diagnostic for style.stem.slashThickness');
    assert.equal(hit.code, 'UNSUPPORTED_STYLE_PATH');
    assert.equal(hit.severity, 'warning');
    assert.match(hit.message, /nothing reads it yet/);
  });

  test('the message carries the reason the list gives', () => {
    const [hit] = diagnostics({ note: { smallNoteMag: 0.6 } }).filter(
      (d) => d.path === 'style.note.smallNoteMag',
    );
    assert.ok(hit);
    assert.match(hit.message, new RegExp(NE.UNWIRED_STYLE_PATHS['note.smallNoteMag'].slice(0, 30)));
  });

  test('a knob the engine does read stays silent', () => {
    const found = diagnostics({ note: { graceNoteMag: 0.6 }, stroke: { stem: 0.13 } });
    const styleComplaints = found.filter((d) => d.path.startsWith('style.'));
    assert.equal(
      styleComplaints.length,
      0,
      `wired knobs must not complain: ${styleComplaints.map((d) => d.path).join(', ')}`,
    );
  });

  test('every listed knob reports when set -- the list and the diagnostic agree', () => {
    for (const path of Object.keys(NE.UNWIRED_STYLE_PATHS)) {
      const [section, field] = path.split('.');
      const found = diagnostics({ [section]: { [field]: 1 } });
      assert.ok(
        found.some((d) => d.path === `style.${path}` && d.code === 'UNSUPPORTED_STYLE_PATH'),
        `${path} is listed as unread but setting it reported nothing`,
      );
    }
  });

  test('the value is still resolved, so a caller can read back what it set', () => {
    const { config } = NE.resolveConfigWithDiagnostics({
      style: { stem: { slashThickness: 0.3 } },
    });
    assert.equal(config.style.stem.slashThickness, 0.3);
  });
});

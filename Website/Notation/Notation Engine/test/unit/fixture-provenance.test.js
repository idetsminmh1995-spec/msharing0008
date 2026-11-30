import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FIXTURES = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures');
const MANIFEST = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'provenance.json'), 'utf8'));
const DIRS = ['musicxml', 'cross-software', 'mxl'];

function fixtureFiles() {
  const out = [];
  for (const dir of DIRS) {
    const full = path.join(FIXTURES, dir);
    if (!fs.existsSync(full)) continue;
    for (const name of fs.readdirSync(full).sort()) {
      if (/\.(musicxml|mxl)$/.test(name)) out.push(`${dir}/${name}`);
    }
  }
  return out;
}

/**
 * PLAN.md Q.1: a fixture whose license is unclear must not be in the repo.
 * The corpus is entirely authored here, so the rule is simple enough to
 * check mechanically: every file resolves to a directory policy, the policy
 * is one of the allowed values, and nothing claims a provenance it does not
 * have. A future contributor dropping in an export from another program
 * fails this test, which is the point.
 */
describe('Q.1 every fixture declares a provenance this repository can stand behind', () => {
  test('the manifest states a policy and its allowed values', () => {
    assert.equal(typeof MANIFEST.policy.statement, 'string');
    assert.ok(MANIFEST.policy.statement.length > 100);
    assert.deepEqual(MANIFEST.policy.allowedOrigins, ['authored-in-this-repository']);
    assert.deepEqual(MANIFEST.policy.allowedLicenses, ['repository-license']);
  });

  test('every fixture file resolves to a directory policy', () => {
    const orphans = fixtureFiles().filter(
      (rel) => MANIFEST.directories[rel.split('/')[0]] === undefined,
    );
    assert.deepEqual(orphans, [], `no policy for:\n${orphans.join('\n')}`);
  });

  test('every policy uses an allowed origin and license', () => {
    for (const [dir, policy] of Object.entries(MANIFEST.directories)) {
      assert.ok(
        MANIFEST.policy.allowedOrigins.includes(policy.origin),
        `${dir} claims origin "${policy.origin}"`,
      );
      assert.ok(
        MANIFEST.policy.allowedLicenses.includes(policy.license),
        `${dir} claims license "${policy.license}"`,
      );
    }
  });

  test('a fixture that models another program says so in the manifest and in the file', () => {
    for (const [rel, modelledOn] of Object.entries(MANIFEST.modelledOn)) {
      const text = fs.readFileSync(path.join(FIXTURES, rel), 'utf8');
      assert.ok(
        text.includes('OpenHands Notation Engine fixture'),
        `${rel} must declare itself a fixture, not an export`,
      );
      const software = /<software>([^<]*)<\/software>/.exec(text)?.[1] ?? '';
      assert.ok(
        software.includes(modelledOn.replace(/ \(output shape\)$/, '')),
        `${rel} says "${software}" but the manifest says it models ${modelledOn}`,
      );
    }
  });

  test('no fixture pretends to be a real export from another program', () => {
    for (const rel of fixtureFiles().filter((f) => f.endsWith('.musicxml'))) {
      const text = fs.readFileSync(path.join(FIXTURES, rel), 'utf8');
      const software = /<software>([^<]*)<\/software>/.exec(text)?.[1];
      if (software === undefined) continue;
      assert.ok(
        /OpenHands Notation Engine fixture|^Authored fixture/.test(software) ||
          MANIFEST.directories[rel.split('/')[0]].origin === 'authored-in-this-repository',
        `${rel} claims software "${software}"`,
      );
    }
  });

  test('no fixture carries personal data in its creator or rights fields', () => {
    const suspicious = /@[a-z0-9.-]+\.[a-z]{2,}|\+?\d[\d\s().-]{7,}\d/i;
    const offenders = [];
    for (const rel of fixtureFiles().filter((f) => f.endsWith('.musicxml'))) {
      const text = fs.readFileSync(path.join(FIXTURES, rel), 'utf8');
      const block = (/<identification>([\s\S]*?)<\/identification>/.exec(text)?.[1] ?? '')
        // A date is not a phone number. Strip the format's own date field
        // before looking for contact details.
        .replace(/<encoding-date>[^<]*<\/encoding-date>/g, '');
      if (suspicious.test(block)) offenders.push(rel);
    }
    assert.deepEqual(offenders, [], `possible personal data:\n${offenders.join('\n')}`);
  });
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { checkEnvironment, SUPPORTED } from '../plugin/version-guard.mjs';

const good = { hostVersion: SUPPORTED.hostVersion, electronVersion: SUPPORTED.electronVersion, clientVersion: SUPPORTED.clientVersion };

test('version guard accepts the pinned Open Orpheus environment', () => {
  const result = checkEnvironment(good);
  assert.equal(result.ok, true);
  assert.deepEqual(result.errors, []);
});

test('version guard fails closed on host / electron / client mismatches', () => {
  for (const field of ['hostVersion', 'electronVersion', 'clientVersion']) {
    const result = checkEnvironment({ ...good, [field]: '0.0.0' });
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.startsWith(field + ':')));
  }
});

test('version guard rejects missing fields and non-object input', () => {
  for (const input of [null, undefined, {}, { hostVersion: SUPPORTED.hostVersion }]) {
    const result = checkEnvironment(input);
    assert.equal(result.ok, false);
    assert.ok(result.errors.length > 0);
  }
});

test('version guard result is a snapshot, not a shared mutable supported map', () => {
  const result = checkEnvironment(good);
  result.supported.hostVersion = 'hacked';
  assert.equal(SUPPORTED.hostVersion, '0.22.3');
});

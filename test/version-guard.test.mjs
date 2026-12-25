import test from 'node:test';
import assert from 'node:assert/strict';
import { checkEnvironment, SUPPORTED, SUPPORTED_HOST_VERSIONS } from '../plugin/version-guard.mjs';

const good = { hostVersion: '0.22.4', electronVersion: '45.7.0', clientVersion: '3.1.44.205670' };

test('version guard accepts both validated Open Orpheus 0.22.3 and 0.22.4 with the pinned Electron/client', () => {
  assert.deepEqual([...SUPPORTED_HOST_VERSIONS], ['0.22.3', '0.22.4']);
  for (const hostVersion of SUPPORTED.hostVersions) {
    const result = checkEnvironment({ ...good, hostVersion });
    assert.equal(result.ok, true, hostVersion + ': ' + result.errors.join('; '));
    assert.deepEqual(result.errors, []);
  }
});

test('version guard fails closed on unknown host / electron / client mismatches', () => {
  for (const hostVersion of ['0.22.2', '0.22.5', '0.23.0', '', 'missing']) {
    const result = checkEnvironment({ ...good, hostVersion });
    assert.equal(result.ok, false, hostVersion);
    assert.ok(result.errors.some((e) => e.startsWith('hostVersion:')));
  }
  for (const field of ['electronVersion', 'clientVersion']) {
    const result = checkEnvironment({ ...good, [field]: '0.0.0' });
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.startsWith(field + ':')));
  }
});

test('version guard rejects missing fields and non-object input', () => {
  for (const input of [null, undefined, {}, { hostVersion: '0.22.4' }]) {
    const result = checkEnvironment(input);
    assert.equal(result.ok, false);
    assert.ok(result.errors.length > 0);
  }
});

test('version guard result is a snapshot, not a shared mutable supported map', () => {
  const result = checkEnvironment(good);
  result.supported.hostVersion = 'hacked';
  result.supported.hostVersions.push('hacked');
  assert.equal(SUPPORTED.hostVersion, '0.22.4');
  assert.deepEqual([...SUPPORTED.hostVersions], ['0.22.3', '0.22.4']);
});

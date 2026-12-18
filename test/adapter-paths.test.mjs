import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { adapterDataRoot, userPluginsDir, adapterUnpackedDir } from '../plugin/adapter-paths.mjs';

test('adapter data root defaults to Open Orpheus userData', () => {
  const userData = path.resolve('C:/tmp/open-orpheus');
  assert.equal(adapterDataRoot({ env: {}, userData }), userData);
  assert.equal(userPluginsDir({ env: {}, userData }), path.join(userData, 'extrancm-openorheus', 'plugins'));
  assert.equal(adapterUnpackedDir({ env: {}, userData }), path.join(userData, 'extrancm-openorheus', 'unpacked'));
});

test('OPEN_ORPHEUS_CUSTOM_DATA_DIR overrides userData', () => {
  const custom = path.resolve('C:/tmp/custom-oo-data');
  assert.equal(adapterDataRoot({ env: { OPEN_ORPHEUS_CUSTOM_DATA_DIR: custom }, userData: 'C:/ignored' }), custom);
  assert.equal(userPluginsDir({ env: { OPEN_ORPHEUS_CUSTOM_DATA_DIR: custom }, userData: 'C:/ignored' }), path.join(custom, 'extrancm-openorheus', 'plugins'));
});

test('empty custom data dir does not override, missing userData fails closed', () => {
  assert.equal(adapterDataRoot({ env: { OPEN_ORPHEUS_CUSTOM_DATA_DIR: '   ' }, userData: 'C:/tmp/ud' }), path.resolve('C:/tmp/ud'));
  assert.throws(() => adapterDataRoot({ env: {} }));
});

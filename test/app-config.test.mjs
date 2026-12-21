import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createAppConfigStore } from '../plugin/app-config.mjs';

function tempStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oo-app-config-'));
  return { dir, file: path.join(dir, 'config.json'), cleanup: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

test('app config read returns own value, explicit default, or null', () => {
  const t = tempStore();
  try {
    const store = createAppConfigStore(t.file);
    assert.equal(store.file, path.resolve(t.file));
    assert.equal(store.read('missing'), null);
    assert.equal(store.read('missing', 'fallback'), 'fallback');
    assert.equal(store.read('missing', false), false);
    assert.equal(store.read('missing', 0), 0);
    store.write('zero', 0);
    store.write('no', false);
    store.write('empty', '');
    store.write('nil', null);
    assert.equal(store.read('zero', 5), 0);
    assert.equal(store.read('no', true), false);
    assert.equal(store.read('empty', 'x'), '');
    assert.equal(store.read('nil', 'x'), null);
  } finally { t.cleanup(); }
});

test('app config writes persist mixed JSON values and merge keys on disk', () => {
  const t = tempStore();
  try {
    const store = createAppConfigStore(t.file);
    const value = { ok: true, n: 7, list: [1, 'x', null], nested: { a: false } };
    assert.equal(store.write('probe.object', value), true);
    assert.equal(store.write('probe.string', 'str'), true);
    assert.deepEqual(createAppConfigStore(t.file).read('probe.object'), value);
    assert.equal(createAppConfigStore(t.file).read('probe.string'), 'str');
    const disk = JSON.parse(fs.readFileSync(t.file, 'utf8'));
    assert.deepEqual(disk['probe.object'], value);
    assert.equal(disk['probe.string'], 'str');
    assert.deepEqual(fs.readdirSync(t.dir).filter((n) => n.includes('.tmp-')), []);
  } finally { t.cleanup(); }
});

test('app config read tolerates absent or corrupt config.json', () => {
  const t = tempStore();
  try {
    const store = createAppConfigStore(t.file);
    assert.equal(store.read('x', 'd'), 'd');
    fs.writeFileSync(t.file, '{not-json', 'utf8');
    assert.equal(store.read('x', 'd'), 'd');
    store.write('after', 1);
    assert.equal(store.read('after', 0), 1);
    assert.equal(JSON.parse(fs.readFileSync(t.file, 'utf8')).after, 1);
  } finally { t.cleanup(); }
});

test('pack includes app-config.mjs in RUNTIME_FILES', () => {
  const pack = fs.readFileSync(new URL('../scripts/pack.mjs', import.meta.url), 'utf8');
  assert.match(pack, /'app-config\.mjs'/);
});

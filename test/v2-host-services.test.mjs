import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createV2FsService, createV2SecretStore, unsupportedV2Permissions } from '../plugin/v2-host-services.mjs';

function tempDir() { return mkdtempSync(join(tmpdir(), 'extrancm-v2-host-')); }

test('v2 host services: supported permission filter allows files/net/local/secrets/process.spawn/helper.overlay/audio.fft/audio.stream and blocks others', () => {
  assert.deepEqual(unsupportedV2Permissions(['files', 'net.fetch', 'local.net', 'secrets', 'process.spawn', 'helper.overlay', 'audio.fft', 'audio.stream']), []);
  assert.deepEqual(unsupportedV2Permissions(['helper.overlay', 'market.sources']), ['market.sources']);
  assert.deepEqual(unsupportedV2Permissions(['files', 'audio.fft', 'audio.stream', 'client.launch', 'process.spawn']), ['client.launch']);
  assert.deepEqual(unsupportedV2Permissions(null), []);
});

test('v2 host services: plugin-data fs is slug-scoped, reads/writes text+binary and blocks traversal', () => {
  const root = tempDir();
  try {
    const svc = createV2FsService(join(root, 'plugin-data'));
    assert.deepEqual(svc.run('p1', 'readDir', { path: '.' }), []);
    assert.equal(svc.run('p1', 'mkdir', { path: 'sub/deep' }), true);
    assert.equal(svc.run('p1', 'writeFileText', { path: 'sub/a.txt', content: 'hello' }), true);
    assert.equal(svc.run('p1', 'readFileText', { path: 'sub/a.txt' }), 'hello');
    assert.equal(svc.run('p1', 'exists', { path: 'sub/a.txt' }), true);
    assert.deepEqual(svc.run('p1', 'readDir', { path: 'sub' }).sort(), ['a.txt', 'deep']);
    assert.equal(svc.run('p1', 'writeFileBase64', { path: 'b.bin', base64: Buffer.from([1, 2, 255]).toString('base64') }), true);
    assert.equal(svc.run('p1', 'readFileBase64', { path: 'b.bin' }), Buffer.from([1, 2, 255]).toString('base64'));
    assert.equal(svc.run('p1', 'rename', { path: 'b.bin', dest: 'c.bin' }), true);
    assert.equal(svc.run('p1', 'exists', { path: 'b.bin' }), false);
    assert.equal(svc.run('p1', 'remove', { path: 'sub' }), true);
    assert.equal(svc.run('p1', 'exists', { path: 'sub' }), false);
    // Other plugin cannot see it; traversal is rejected.
    assert.deepEqual(svc.run('p2', 'readDir', { path: '.' }), []);
    assert.throws(() => svc.run('p1', 'readFileText', { path: '../p2/x' }), /path not allowed/);
    assert.throws(() => svc.run('p1', 'readFileText', { path: 'C:/Windows/win.ini' }), /path not allowed/);
    assert.throws(() => svc.run('../bad', 'readDir', { path: '.' }), /非法插件 slug/);
    // Pick-file import stays within this slug's imports dir.
    const src = join(root, 'picked.txt'); writeFileSync(src, 'picked-data');
    const picked = svc.importPickedFile('p1', src, 'my file.txt');
    assert.match(picked.path, /^imports\//);
    assert.equal(picked.name, 'my file.txt');
    assert.equal(picked.size, 11);
    assert.equal(svc.run('p1', 'readFileText', { path: picked.path }), 'picked-data');
    assert.equal(svc.clear('p1'), true);
    assert.equal(existsSync(join(root, 'plugin-data', 'p1')), false);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('v2 host services: secrets are plugin-namespaced, list/remove/clear', () => {
  const root = tempDir();
  try {
    const s = createV2SecretStore(join(root, 'secrets.json'));
    assert.equal(s.get('p1', 'apiToken'), null);
    assert.equal(s.set('p1', 'apiToken', 'tok-123'), true);
    assert.equal(s.set('p2', 'apiToken', 'other'), true);
    assert.equal(s.get('p1', 'apiToken'), 'tok-123');
    assert.equal(s.get('p2', 'apiToken'), 'other');
    assert.deepEqual(s.list('p1'), ['apiToken']);
    assert.equal(s.remove('p1', 'apiToken'), true);
    assert.equal(s.get('p1', 'apiToken'), null);
    assert.equal(s.set('p1', 'keep', 'x'), true);
    s.removeNamespace('p1');
    assert.deepEqual(s.list('p1'), []);
    assert.equal(s.get('p2', 'apiToken'), 'other');
    assert.throws(() => s.set('bad/slug', 'x', 'y'), /非法插件 slug/);
    assert.throws(() => s.set('p1', '', 'y'), /密钥名无效/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

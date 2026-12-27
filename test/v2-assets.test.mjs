import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { resolvePluginAsset, mimeForAsset } from '../plugin/v2-assets.mjs';
import { startControlServer } from '../plugin/control-server.mjs';
import { normalizeV2Manifest } from '../plugin/v2-manifest.mjs';

const bootstrap = readFileSync(new URL('../plugin/bootstrap-v2.js', import.meta.url), 'utf8');
const manifest = { manifest_version: 2, api_version: '2.0', slug: 'assets-test', name: 'Assets Test', version: '1.0.0', injects: { Main: [{ file: 'main.js' }] } };
const code = "plugin.onLoad(function(ctx){ window.__assetUrls=[ctx.assets.url('img/logo one.png'), ctx.assets.url('/img/a.txt'), ctx.assets.url('')]; });";

function tempDir() { return mkdtempSync(join(tmpdir(), 'extrancm-v2-assets-')); }
function makeSandbox() {
  const store = new Map(); const localStorage = { getItem: (k) => store.has(String(k)) ? store.get(String(k)) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: (k) => store.delete(String(k)) };
  const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, EventTarget, document: { querySelectorAll: () => [] }, location: { pathname: '/pub/app.html' }, localStorage };
  sandbox.window = sandbox; sandbox.top = sandbox;
  return sandbox;
}
async function run(input, sandbox) { vm.createContext(sandbox); return JSON.parse(await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + bootstrap, sandbox)); }

test('v2 assets: resolver only allows files inside plugin package and maps mime types', () => {
  const root = tempDir();
  try {
    mkdirSync(join(root, 'img')); writeFileSync(join(root, 'img', 'a.png'), Buffer.from([137, 80, 78, 71])); writeFileSync(join(root, 'img', 'a.txt'), 'hello');
    const r = resolvePluginAsset(root, 'img/a.png');
    assert.equal(r.size, 4); assert.equal(r.contentType, 'image/png'); assert.ok(r.file.endsWith('a.png'));
    assert.equal(mimeForAsset('x.txt'), 'text/plain; charset=utf-8');
    assert.throws(() => resolvePluginAsset(root, '../outside.txt'), /asset path not allowed/);
    assert.throws(() => resolvePluginAsset(root, 'C:/Windows/win.ini'), /asset path not allowed/);
    assert.throws(() => resolvePluginAsset(root, '/etc/passwd'), /asset path not allowed/);
    assert.throws(() => resolvePluginAsset(root, 'img'), /asset not found/);
    assert.throws(() => resolvePluginAsset(root, 'missing.png'), /asset not found/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('v2 assets: ctx.assets.url returns capability-scoped asset URLs and strips leading slashes', async () => {
  const sandbox = makeSandbox(); const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.2.0-alpha.1', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], assetBaseUrl: 'http://127.0.0.1:1234/v1/assets/', plugins: [{ ...rec, capability: 'a'.repeat(32), code, manifest, config: {}, configPage: 'settings.html', configPageUrl: 'http://127.0.0.1:1234/v1/assets/' + 'a'.repeat(32) + '/settings.html', blockedError: null }] };
  const out = await run(input, sandbox);
  assert.equal(out.pluginResults[0].state, 'loaded');
  assert.equal(out.pluginResults[0].configPage, 'settings.html');
  assert.equal(out.pluginResults[0].configPageUrl, 'http://127.0.0.1:1234/v1/assets/' + 'a'.repeat(32) + '/settings.html');
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.__assetUrls)), ['http://127.0.0.1:1234/v1/assets/' + 'a'.repeat(32) + '/img/logo%20one.png', 'http://127.0.0.1:1234/v1/assets/' + 'a'.repeat(32) + '/img/a.txt', '']);
});

test('v2 assets: control server serves capability-token asset URLs without manager token, but 404s unknown capability', async () => {
  const root = tempDir(); let server = null;
  try {
    writeFileSync(join(root, 'a.png'), Buffer.from([137, 80, 78, 71, 1, 2, 3]));
    server = await startControlServer({ adapterDir: root, adapterId: 'test', adapterVersion: '0.2.0-alpha.1', getState: () => ({}), resolveV2Asset: (cap, rel) => { if (cap !== 'b'.repeat(32)) throw new Error('v2 插件资源票据无效'); return resolvePluginAsset(root, rel); } });
    const good = await fetch('http://127.0.0.1:' + server.port + '/v1/assets/' + 'b'.repeat(32) + '/a.png');
    assert.equal(good.status, 200); assert.equal(good.headers.get('content-type'), 'image/png'); assert.equal(good.headers.get('x-content-type-options'), 'nosniff');
    assert.deepEqual(Buffer.from(await good.arrayBuffer()), Buffer.from([137, 80, 78, 71, 1, 2, 3]));
    const bad = await fetch('http://127.0.0.1:' + server.port + '/v1/assets/' + 'c'.repeat(32) + '/a.png');
    assert.notEqual(bad.status, 200);
  } finally { if (server) await server.stop(); rmSync(root, { recursive: true, force: true }); }
});

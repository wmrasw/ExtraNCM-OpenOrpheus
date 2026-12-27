import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { normalizeV2Manifest } from '../plugin/v2-manifest.mjs';

const bootstrap = readFileSync(new URL('../plugin/bootstrap-v2.js', import.meta.url), 'utf8');
const manifest = { manifest_version: 2, api_version: '2.0', slug: 'host-api', name: 'Host API', version: '1.0.0', permissions: ['files', 'net.fetch', 'local.net', 'secrets'], injects: { Main: [{ file: 'main.js' }] } };
const code = "plugin.onLoad(async function(ctx){ var log=[]; try { log.push(['hasFiles', await ctx.hasPermission('files')]); log.push(['dir', await ctx.fs.readDir('.')]); log.push(['writeText', await ctx.fs.writeFileText('a.txt','hi')]); log.push(['writeBin', await ctx.fs.writeFile('b.bin', new Blob([new Uint8Array([1,2,3])]))]); var blob=await ctx.fs.readFile('b.bin'); log.push(['blobSize', blob.size]); log.push(['pick', (await ctx.fs.pickFile({accept:['text/*'],maxBytes:1024})).path]); log.push(['http', (await ctx.http.fetch('https://example.com/a',{responseType:'json'})).status]); log.push(['local', (await ctx.local.fetch('http://127.0.0.1:9/x')).status]); await ctx.secrets.set('token','abc'); log.push(['secretGet', await ctx.secrets.get('token')]); await ctx.secrets.remove('token'); } catch(e) { log.push(['error', String(e && e.message || e)]); } window.__hostLog=log; });";

function makeSandbox(bridgeImpl) {
  const store = new Map(); const localStorage = { getItem: (k) => store.has(String(k)) ? store.get(String(k)) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: (k) => store.delete(String(k)) };
  const calls = [];
  const bridge = bridgeImpl(calls);
  const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, EventTarget, Blob, atob, btoa,
    document: { querySelectorAll: () => [] }, location: { pathname: '/pub/app.html' }, localStorage };
  sandbox.window = sandbox; sandbox.top = sandbox;
  sandbox.__bnmCompatBridge = { request: (op, args) => { calls.push([op, ...args]); return Promise.resolve(bridge(op, args)); } };
  return { sandbox, calls };
}
async function run(input, sandbox) { vm.createContext(sandbox); return JSON.parse(await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + bootstrap, sandbox)); }

test('v2 host APIs: ctx.fs/http/local/secrets call permission bridge ops with expected shapes', async () => {
  let writtenBase64 = '';
  const { sandbox, calls } = makeSandbox((calls) => (op, args) => {
    if (op === 'v2Fs') {
      const action = args[1];
      if (action === 'readDir') return ['a'];
      if (action === 'writeFileText' || action === 'writeFileBase64' || action === 'mkdir' || action === 'remove' || action === 'rename' || action === 'unzip') return true;
      if (action === 'readFileBase64') return Buffer.from([4, 5, 6]).toString('base64');
      if (action === 'exists') return true;
      return null;
    }
    if (op === 'v2PickFile') return { path: 'imports/123-file.txt', name: 'file.txt', storedName: '123-file.txt', size: 2 };
    if (op === 'v2NetFetch') return { ok: true, status: 200, text: '{}', json: {} };
    if (op === 'v2LocalFetch') return { ok: true, status: 204, text: '', json: null };
    if (op === 'v2Secrets') { if (args[1] === 'get') return 'abc'; if (args[1] === 'list') return ['token']; return true; }
    if (op === 'appConfigWrite') return true;
    return null;
  });
  const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.1.0-alpha.18', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, capability: 'cap-host-api', code, manifest, config: {}, blockedError: null }] };
  const out = await run(input, sandbox);
  assert.equal(out.pluginResults[0].state, 'loaded');
  assert.deepEqual(out.runtimeErrors, []);
  const log = JSON.parse(JSON.stringify(sandbox.__hostLog));
  assert.equal(log.find((x) => x[0] === 'error'), undefined);
  assert.deepEqual(log.find((x) => x[0] === 'dir'), ['dir', ['a']]);
  assert.deepEqual(log.find((x) => x[0] === 'writeText'), ['writeText', true]);
  assert.deepEqual(log.find((x) => x[0] === 'writeBin'), ['writeBin', true]);
  assert.deepEqual(log.find((x) => x[0] === 'blobSize'), ['blobSize', 3]);
  assert.deepEqual(log.find((x) => x[0] === 'pick'), ['pick', 'imports/123-file.txt']);
  assert.deepEqual(log.find((x) => x[0] === 'http'), ['http', 200]);
  assert.deepEqual(log.find((x) => x[0] === 'local'), ['local', 204]);
  assert.deepEqual(log.find((x) => x[0] === 'secretGet'), ['secretGet', 'abc']);
  assert.equal(log.find((x) => x[0] === 'hasFiles')[1], true);
  const call = (op, action) => calls.find((c) => c[0] === op && (action == null || c[2] === action));
  const writeBin = call('v2Fs', 'writeFileBase64');
  assert.ok(writeBin);
  assert.equal(writeBin[1], 'cap-host-api');
  assert.equal(writeBin[3].path, 'b.bin');
  writtenBase64 = writeBin[3].base64;
  assert.deepEqual(Array.from(Buffer.from(writtenBase64, 'base64')), [1, 2, 3]);
  assert.deepEqual(call('v2NetFetch')[2].url, 'https://example.com/a');
  assert.equal(call('v2LocalFetch')[2].url, 'http://127.0.0.1:9/x');
  assert.deepEqual(call('v2Secrets', 'set').slice(2), ['set', 'token', 'abc']);
});

test('v2 host APIs: fs/http reject on permission errors while secrets.get/set degrade like main', async () => {
  const { sandbox } = makeSandbox(() => () => Promise.reject(new Error('v2 插件未声明权限')));
  const denyCode = "plugin.onLoad(async function(ctx){ window.__deny=[]; try { await ctx.fs.readFileText('x'); window.__deny.push('fs-ok'); } catch(e) { window.__deny.push('fs:'+String(e.message)); } try { await ctx.http.fetch('https://example.com'); window.__deny.push('http-ok'); } catch(e) { window.__deny.push('http:'+String(e.message)); } window.__deny.push('get:' + await ctx.secrets.get('x')); window.__deny.push('set:' + await ctx.secrets.set('x','y')); });";
  // The bridge promise is rejected by Promise.reject, but request() returns a promise (not throwing synchronously).
  sandbox.__bnmCompatBridge = { request: () => Promise.reject(new Error('v2 插件未声明权限')) };
  const rec = normalizeV2Manifest({ ...manifest, permissions: ['files'] });
  const input = { adapterVersion: '0.1.0-alpha.18', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, capability: 'cap-deny', code: denyCode, manifest: { ...manifest, permissions: ['files'] }, config: {}, blockedError: null }] };
  const out = await run(input, sandbox);
  assert.equal(out.pluginResults[0].state, 'loaded');
  assert.match(String(sandbox.__deny.find((x) => x.startsWith('fs:'))), /未声明权限/);
  assert.match(String(sandbox.__deny.find((x) => x.startsWith('http:'))), /未声明权限/);
  assert.ok(sandbox.__deny.includes('get:null'));
  assert.ok(sandbox.__deny.includes('set:false'));
});

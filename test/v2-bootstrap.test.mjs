import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { normalizeV2Manifest, configDefaultsFromSchema } from '../plugin/v2-manifest.mjs';

const bootstrap = readFileSync(new URL('../plugin/bootstrap-v2.js', import.meta.url), 'utf8');
const guard = readFileSync(new URL('../plugin/v2-compat-guard.js', import.meta.url), 'utf8');
const helloManifest = {"manifest_version":2,"api_version":"2.0","slug":"hello-v2","name":"Hello V2","version":"1.0.0","author":"example","description":"v2 hello world","injects":{"Main":[{"file":"main.js"}]},"engines":{"ncm":">=3.1.41","extrancm":">=1.0.0","api":">=2.0"},"config":{"schema":{"type":"object","properties":{"enabled":{"type":"boolean","title":"显示提示","default":true},"message":{"type":"string","title":"提示文字","default":"Hello ExtraNCM"}}}}};
const helloCode = "// 最小 v2 插件：读取 config.schema、热更新、清理 DOM\nplugin.onLoad(function (ctx) {\n  var el = document.createElement('div');\n  el.id = 'ncm-hello-v2';\n  el.style.cssText = 'position:fixed;left:12px;bottom:12px;padding:6px 10px;border-radius:6px;background:rgba(0,0,0,.62);color:#fff;font:12px sans-serif;pointer-events:none;';\n  (document.body || document.documentElement).appendChild(el);\n  function apply(cfg) {\n    cfg = cfg || {};\n    el.style.display = cfg.enabled === false ? 'none' : 'block';\n    el.textContent = String(cfg.message || 'Hello ExtraNCM');\n  }\n  apply(ctx.config || {});\n  ctx.onConfigChange(function (_ctx, next) { apply(next || {}); });\n  ctx.dispose(function () { if (el.parentNode) el.parentNode.removeChild(el); });\n});\n";

class FakeElement {
  constructor(tag) { this.tagName = String(tag || 'div').toUpperCase(); this.id = ''; this.style = {}; this.textContent = ''; this.children = []; this.parentNode = null; this.nodeType = 1; }
  appendChild(child) { this.children.push(child); child.parentNode = this; return child; }
  removeChild(child) { const i = this.children.indexOf(child); if (i >= 0) this.children.splice(i, 1); child.parentNode = null; return child; }
  all() { const out = [this]; for (const c of this.children) out.push(...c.all()); return out; }
}
function makeSandbox() {
  const store = new Map();
  const localStorage = { getItem: (k) => store.has(String(k)) ? store.get(String(k)) : null, setItem: (k, v) => { store.set(String(k), String(v)); }, removeItem: (k) => store.delete(String(k)) };
  const body = new FakeElement('body'); const html = new FakeElement('html'); html.appendChild(body);
  const document = { body, documentElement: html, createElement: (t) => new FakeElement(t), querySelectorAll: (sel) => sel === '*' ? html.all() : [], querySelector: () => null };
  const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, EventTarget, document, location: { pathname: '/pub/app.html' }, localStorage, __writes: [] };
  sandbox.window = sandbox; sandbox.top = sandbox;
  sandbox.__bnmCompatBridge = { request: (op, args) => { sandbox.__writes.push([op, args]); return Promise.resolve(true); } };
  return { sandbox, document, store, html, body };
}
function inputFor(rec) {
  return { adapterVersion: '0.1.0-alpha.18', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, code: helloCode, manifest: helloManifest, config: configDefaultsFromSchema(rec.configSchema), blockedError: null }] };
}
async function runBootstrap(input, sandbox) {
  vm.createContext(sandbox);
  const src = 'window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + guard + '\n' + bootstrap;
  return JSON.parse(await vm.runInContext(src, sandbox));
}

test('v2 bootstrap: hello-v2 loads, ctx.config default renders DOM and onConfigChange updates it', async () => {
  const { sandbox, body, store } = makeSandbox();
  const rec = normalizeV2Manifest(helloManifest);
  const out = await runBootstrap(inputFor(rec), sandbox);
  assert.deepEqual(out.loadedPluginsAfter, ['hello-v2']);
  assert.equal(out.pluginResults[0].state, 'loaded');
  assert.equal(out.runtimeErrors.length, 0);
  const node = body.all().find((e) => e.id === 'ncm-hello-v2');
  assert.ok(node, 'hello-v2 should append a DOM node');
  assert.equal(node.textContent, 'Hello ExtraNCM');
  assert.equal(out.pluginResults[0].domAdded, 1);
  sandbox.window.__bnmCompatV2.setConfig('hello-v2', { message: 'Changed text' });
  assert.equal(node.textContent, 'Changed text');
  assert.ok(sandbox.__writes.some(([op, args]) => op === 'appConfigWrite' && args[0] === 'plugin.hello-v2'));
  sandbox.window.__bnmCompatV2.disablePlugin('hello-v2');
  assert.equal(body.all().some((e) => e.id === 'ncm-hello-v2'), false);
  assert.deepEqual(Object.keys(sandbox.window.__bnmCompatV2.loadedPlugins), []);
  assert.deepEqual(Array.from(sandbox.window.__bnmCompatV2.getDisabledPlugins()), ['hello-v2']);
  const un = await sandbox.window.__bnmCompatV2.uninstallPlugin('hello-v2', false);
  assert.equal(un.ok, true);
  assert.equal(un.unloaded, true);
  assert.ok(un.removedKeys.includes('config.betterncm.hello-v2'));
  assert.equal(store.has('config.betterncm.hello-v2'), false);
  assert.deepEqual(Array.from(sandbox.window.__bnmCompatV2.getDisabledPlugins()), []);
});

test('v2 bootstrap: unsupported v2 permission reports blocked error and does not evaluate', async () => {
  const { sandbox } = makeSandbox();
  const rec = normalizeV2Manifest({ ...helloManifest, permissions: ['market.sources'] });
  const input = inputFor(rec); input.plugins[0].blockedError = 'v2 权限暂未支持: market.sources';
  input.plugins[0].code = 'throw new Error("should not run")';
  const out = await runBootstrap(input, sandbox);
  assert.equal(out.pluginResults[0].state, 'error');
  assert.match(out.pluginResults[0].error, /权限暂未支持/);
  assert.deepEqual(out.loadedPluginsAfter, []);
});

test('v2 bootstrap: reports boot mask progress together with v1 plugin count', async () => {
  const { sandbox } = makeSandbox();
  const rec = normalizeV2Manifest(helloManifest);
  const calls = [];
  sandbox.__OO_BOOT_MASK__ = { progress: (done, total) => calls.push([done, total]), getState: () => ({ visible: true }) };
  sandbox.__EXTRANCM_V2_BOOT__ = { base: 5, total: 6 };
  const out = await runBootstrap(inputFor(rec), sandbox);
  assert.deepEqual(out.loadedPluginsAfter, ['hello-v2']);
  assert.deepEqual(calls, [[5, 6], [6, 6]]);
});

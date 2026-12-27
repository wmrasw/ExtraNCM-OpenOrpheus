import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { normalizeV2Manifest, configDefaultsFromSchema } from '../plugin/v2-manifest.mjs';

const bootstrap = readFileSync(new URL('../plugin/bootstrap-v2.js', import.meta.url), 'utf8');
const guard = readFileSync(new URL('../plugin/v2-compat-guard.js', import.meta.url), 'utf8');
const manifest = { manifest_version: 2, api_version: '2.0', slug: 'theme-test', name: 'Theme Test', version: '1.0.0', type: 'theme', slots: ['theme'], permissions: [], injects: { Main: [{ file: 'main.js' }] }, engines: { extrancm: '>=1.0.0', api: '>=2.0' } };
const code = "plugin.onLoad(function(ctx){ var h=ctx.theme.registerStyle(':root{--x:1}', {id:'main'}); window.__themeHandle=h; window.__active0=ctx.theme.isActive(); window.__owner=ctx.theme.owner(); window.__ownerLog=[]; window.__ownerOff=ctx.theme.onOwnerChange(function(info){ window.__ownerLog.push(info); }); });";

class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.id = ''; this.style = {}; this.textContent = ''; this.children = []; this.parentNode = null; this.attrs = new Map(); }
  setAttribute(k, v) { this.attrs.set(String(k), String(v)); } getAttribute(k) { return this.attrs.has(String(k)) ? this.attrs.get(String(k)) : null; }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; } removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
  all() { const out = [this]; for (const c of this.children) out.push(...c.all()); return out; }
}
function makeSandbox() {
  const store = new Map(); const localStorage = { getItem: (k) => store.has(String(k)) ? store.get(String(k)) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: (k) => store.delete(String(k)) };
  const html = new El('html'), body = new El('body'), head = new El('head'); html.appendChild(body); html.appendChild(head);
  const document = { body, documentElement: html, head, createElement: (t) => new El(t), querySelectorAll: (sel) => { const all = html.all(); if (sel === '*') return all; if (sel === 'style[data-extrancm-theme-style]') return all.filter((e) => e.tagName === 'STYLE' && e.getAttribute('data-extrancm-theme-style') != null); return []; } };
  const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, EventTarget, document, location: { pathname: '/pub/app.html' }, localStorage };
  sandbox.window = sandbox; sandbox.top = sandbox;
  return { sandbox, html, head, store };
}
async function run(input, sandbox) { vm.createContext(sandbox); return JSON.parse(await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + guard + '\n' + bootstrap, sandbox)); }

test('v2 theme: theme-slot ctx.theme manages style lifecycle, owner notification and cleanup', async () => {
  const { sandbox, head } = makeSandbox();
  const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.1.0-alpha.18', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, code, manifest, config: configDefaultsFromSchema(rec.configSchema), blockedError: null }] };
  const out = await run(input, sandbox);
  assert.deepEqual(out.loadedPluginsAfter, ['theme-test']);
  assert.equal(sandbox.__active0, true);
  assert.equal(sandbox.__owner, 'theme-test');
  let styles = sandbox.document.querySelectorAll('style[data-extrancm-theme-style]');
  assert.equal(styles.length, 1);
  assert.equal(styles[0].getAttribute('data-extrancm-theme-style'), 'theme-test');
  assert.equal(styles[0].getAttribute('data-extrancm-theme-style-id'), 'main');
  assert.equal(styles[0].textContent, ':root{--x:1}');
  sandbox.__themeHandle.update(':root{--x:2}');
  assert.equal(styles[0].textContent, ':root{--x:2}');
  assert.equal(out.runtimeErrors.length, 0);
  await sandbox.window.__bnmCompatV2.unloadPlugin('theme-test');
  assert.equal(sandbox.__ownerLog.some((x) => x.active === false), true);
  styles = sandbox.document.querySelectorAll('style[data-extrancm-theme-style]');
  assert.equal(styles.length, 0);
});

test('v2 theme: only theme-slot plugins receive ctx.theme', async () => {
  const { sandbox } = makeSandbox();
  const plain = normalizeV2Manifest({ manifest_version: 2, api_version: '2.0', slug: 'plain-v2', name: 'Plain', version: '1.0.0', injects: { Main: [{ file: 'main.js' }] } });
  const second = normalizeV2Manifest({ ...manifest, slug: 'theme-second' });
  const input = { adapterVersion: '0.1.0-alpha.18', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [
    { ...plain, code: "plugin.onLoad(function(ctx){ window.__plainTheme=typeof ctx.theme; });", manifest: plain.manifest, config: {}, blockedError: null },
    { ...second, code: "plugin.onLoad(function(ctx){ ctx.theme.registerStyle(':root{--y:1}', {id:'main'}); window.__secondTheme=ctx.theme.isActive(); });", manifest: manifest, config: {}, blockedError: null },
  ] };
  const out = await run(input, sandbox);
  assert.equal(sandbox.__plainTheme, 'undefined');
  assert.equal(sandbox.__secondTheme, true);
  assert.deepEqual(out.loadedPluginsAfter, ['plain-v2', 'theme-second']);
  assert.equal(sandbox.document.querySelectorAll('style[data-extrancm-theme-style]').length, 1);

  const againInput = { ...input, epoch: 2, plugins: input.plugins.map((p) => p.slug === 'theme-second' ? { ...p, code: "plugin.onLoad(function(ctx){ ctx.theme.registerStyle(':root{--y:2}', {id:'main'}); });" } : p) };
  const { sandbox: sandbox2 } = makeSandbox();
  const out2 = await run(againInput, sandbox2);
  assert.deepEqual(out2.loadedPluginsAfter, ['plain-v2', 'theme-second']);
});


test('v2 theme: loading a second theme unloads the first (one theme slot)', async () => {
  const { sandbox } = makeSandbox();
  const first = normalizeV2Manifest({ ...manifest, slug: 'theme-first' });
  const second = normalizeV2Manifest({ ...manifest, slug: 'theme-second' });
  const input = { adapterVersion: '0.1.0-alpha.18', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [
    { ...first, code: "plugin.onLoad(function(ctx){ ctx.theme.registerStyle(':root{--a:1}', {id:'main'}); });", manifest: manifest, config: {}, blockedError: null },
    { ...second, code: "plugin.onLoad(function(ctx){ ctx.theme.registerStyle(':root{--b:1}', {id:'main'}); window.__secondTheme=ctx.theme.isActive(); });", manifest: manifest, config: {}, blockedError: null },
  ] };
  const out = await run(input, sandbox);
  assert.deepEqual(out.loadedPluginsAfter, ['theme-second']);
  assert.equal(sandbox.__secondTheme, true);
  const styles = sandbox.document.querySelectorAll('style[data-extrancm-theme-style]');
  assert.equal(styles.length, 1);
  assert.equal(styles[0].getAttribute('data-extrancm-theme-style'), 'theme-second');
});

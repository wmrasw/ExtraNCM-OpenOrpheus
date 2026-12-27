import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { normalizeV2Manifest } from '../plugin/v2-manifest.mjs';

const bootstrap = readFileSync(new URL('../plugin/bootstrap-v2.js', import.meta.url), 'utf8');
const manifest = { manifest_version: 2, api_version: '2.0', slug: 'new-theme', name: 'New Theme', version: '1.0.0', type: 'theme', slots: ['theme'], injects: { Main: [{ file: 'main.js' }] } };
const code = "plugin.onLoad(function(ctx){ window.__themeLoaded = ctx.slug; });";

function makeSandbox(v1) {
  const store = new Map(); const localStorage = { getItem: (k) => store.has(String(k)) ? store.get(String(k)) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: (k) => store.delete(String(k)) };
  const state = {};
  for (const slug of v1 || []) { const type = slug.indexOf('theme') >= 0 ? 'theme' : 'extension'; state[slug] = { plugin: { slug, manifest: { type } }, summary: { unloaded: false } }; }
  const loadedPlugins = {}; for (const slug of Object.keys(state)) loadedPlugins[slug] = state[slug].plugin;
  const disabledCalls = [];
  const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, EventTarget,
    document: { querySelectorAll: () => [] }, location: { pathname: '/pub/app.html' }, localStorage,
    loadedPlugins };
  sandbox.window = sandbox; sandbox.top = sandbox;
  sandbox.__bnmCompat = { records: state, loadedPlugins, async disablePlugin(slug) { disabledCalls.push(slug); delete loadedPlugins[slug]; return { ok: true, slug }; } };
  return { sandbox, loadedPlugins, disabledCalls, localStorage };
}
async function run(input, sandbox) { vm.createContext(sandbox); return JSON.parse(await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + bootstrap, sandbox)); }

test('v2 theme conflict: a new v2 theme disables loaded v1 themes and reports themesDisabled', async () => {
  const { sandbox, loadedPlugins, disabledCalls } = makeSandbox(['legacy-theme', 'legacy-extension']);
  const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.1.0-alpha.18', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, code, manifest, config: {}, blockedError: null }] };
  const out = await run(input, sandbox);
  assert.equal(out.pluginResults[0].state, 'loaded');
  assert.deepEqual(out.themesDisabled, ['legacy-theme']);
  assert.deepEqual(out.pluginResults[0].themesDisabled, ['legacy-theme']);
  assert.deepEqual(disabledCalls, ['legacy-theme']);
  assert.equal(loadedPlugins['legacy-theme'], undefined);
  assert.ok(loadedPlugins['legacy-extension']);
  assert.deepEqual(out.loadedPluginsAfter, ['new-theme']);
  assert.equal(sandbox.__themeLoaded, 'new-theme');
});

test('v2 theme conflict: a v2 extension does not disable a loaded v1 theme', async () => {
  const { sandbox, loadedPlugins, disabledCalls } = makeSandbox(['legacy-theme']);
  const extensionManifest = { ...manifest, slug: 'new-extension', name: 'New Extension', type: 'extension', slots: [] };
  const rec = normalizeV2Manifest(extensionManifest);
  const input = { adapterVersion: '0.1.0-alpha.18', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, code, manifest: extensionManifest, config: {}, blockedError: null }] };
  const out = await run(input, sandbox);
  assert.equal(out.pluginResults[0].state, 'loaded');
  assert.deepEqual(out.themesDisabled, []);
  assert.deepEqual(disabledCalls, []);
  assert.ok(loadedPlugins['legacy-theme']);
});

test('v2 theme conflict: a v1 theme enabled most recently wins and the v2 theme is persisted disabled', async () => {
  const { sandbox, loadedPlugins, disabledCalls } = makeSandbox(['legacy-theme']);
  sandbox.localStorage.setItem('bnm-compat.themeEnableOrder', JSON.stringify(['new-theme', 'legacy-theme']));
  const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.2.0-alpha.2', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, code, manifest, config: {}, blockedError: null }] };
  const out = await run(input, sandbox);
  assert.equal(out.pluginResults[0].state, 'disabled');
  assert.equal(out.pluginResults[0].conflictWinner, 'legacy-theme');
  assert.ok(out.themesDisabled.includes('new-theme'));
  assert.ok(!out.themesDisabled.includes('legacy-theme'));
  assert.deepEqual(disabledCalls, []);
  assert.ok(loadedPlugins['legacy-theme']);
  assert.deepEqual(out.loadedPluginsAfter, []);
  assert.ok(sandbox.__bnmCompatV2.getDisabledPlugins().includes('new-theme'));
  assert.equal(sandbox.__themeLoaded, undefined);
});

test('v2 theme conflict: explicit v2 enable order is remembered and v2 wins over v1', async () => {
  const { sandbox, loadedPlugins, disabledCalls } = makeSandbox(['legacy-theme']);
  sandbox.localStorage.setItem('bnm-compat.themeEnableOrder', JSON.stringify(['legacy-theme']));
  const rec = normalizeV2Manifest(manifest);
  // Bypass load first to initialize state, then record the explicit enable action (as the manager does before reload).
  const input = { adapterVersion: '0.2.0-alpha.2', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, code, manifest, config: {}, blockedError: null }] };
  const out = await run(input, sandbox);
  assert.equal(out.pluginResults[0].state, 'disabled');
  sandbox.__bnmCompatV2.enablePlugin('new-theme');
  assert.deepEqual(JSON.parse(sandbox.localStorage.getItem('bnm-compat.themeEnableOrder')), ['legacy-theme', 'new-theme']);
  // Next page load (fresh state but same localStorage) makes the newly-enabled v2 theme win.
  sandbox.__bnmCompatV2 = undefined; // simulate page reload replacing state
  const out2 = await run(input, sandbox);
  assert.equal(out2.pluginResults[0].state, 'loaded');
  assert.deepEqual(out2.themesDisabled, ['legacy-theme']);
  assert.deepEqual(disabledCalls, ['legacy-theme']);
  assert.deepEqual(out2.loadedPluginsAfter, ['new-theme']);
  assert.equal(loadedPlugins['legacy-theme'], undefined);
});

test('v2 theme conflict: no enable order falls back to a deterministic name/slug ordering', async () => {
  const { sandbox, loadedPlugins } = makeSandbox(['zeta-theme']);
  const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.2.0-alpha.2', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, code, manifest, config: {}, blockedError: null }] };
  const out = await run(input, sandbox);
  // new-theme sorts before zeta-theme, so the zeta-theme (name/slug fallback winner) keeps the slot.
  assert.equal(out.pluginResults[0].state, 'disabled');
  assert.equal(out.pluginResults[0].conflictWinner, 'zeta-theme');
  assert.ok(loadedPlugins['zeta-theme']);
  assert.equal(loadedPlugins['new-theme'], undefined);
});

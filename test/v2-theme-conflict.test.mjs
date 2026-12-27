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
  return { sandbox, loadedPlugins, disabledCalls };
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

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { normalizeV2Manifest } from '../plugin/v2-manifest.mjs';

const bootstrap = readFileSync(new URL('../plugin/bootstrap-v2.js', import.meta.url), 'utf8');
const layers = readFileSync(new URL('../plugin/v2-layers.js', import.meta.url), 'utf8');
const manifest = { manifest_version: 2, api_version: '2.0', slug: 'layers-test', name: 'Layers Test', version: '1.0.0', injects: { Main: [{ file: 'main.js' }] } };

class FakeStyle {
  constructor() { this._p = {}; this.cssText = ''; }
  setProperty(k, v) { this._p[k] = String(v); }
  getPropertyValue(k) { return this._p[k] || ''; }
  getPropertyPriority() { return ''; }
  removeProperty(k) { delete this._p[k]; }
}
class FakeEl {
  constructor(tag) { this.tagName = String(tag || 'div').toUpperCase(); this.id = ''; this.nodeType = 1; this.style = new FakeStyle(); this.children = []; this.parentNode = null; this.attrs = {}; this.className = ''; this.isConnected = false; }
  appendChild(child) { if (child.parentNode) child.parentNode.removeChild(child); this.children.push(child); child.parentNode = this; child.isConnected = true; return child; }
  removeChild(child) { const i = this.children.indexOf(child); if (i >= 0) this.children.splice(i, 1); child.parentNode = null; return child; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k); }
  removeAttribute(k) { delete this.attrs[k]; if (k === 'id') this.id = ''; }
  all() { const out = [this]; for (const c of this.children) out.push(...c.all()); return out; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) { const all = this.all().slice(1); if (sel === '*') return all; if (sel.startsWith('#')) return all.filter((x) => x.id === sel.slice(1)); if (sel.includes('id^="page_pc_"')) return all.filter((x) => x.id.indexOf('page_pc_') === 0); return []; }
}
function makeSandbox() {
  const store = new Map(); const localStorage = { getItem: (k) => store.has(String(k)) ? store.get(String(k)) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: (k) => store.delete(String(k)) };
  const html = new FakeEl('html'); const body = new FakeEl('body'); html.appendChild(body);
  const document = { body, documentElement: html, createElement: (t) => new FakeEl(t), getElementById: (id) => html.all().find((x) => x.id === id) || null, querySelectorAll: (sel) => html.querySelectorAll(sel) };
  const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, EventTarget, document, location: { pathname: '/pub/app.html' }, localStorage };
  sandbox.window = sandbox; sandbox.top = sandbox;
  return { sandbox, document, body, html };
}
async function run(input, sandbox) { vm.createContext(sandbox); return JSON.parse(await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + layers + '\n' + bootstrap, sandbox)); }

test('v2 layers: mount creates fixed layer roots, z lookup, unload cleanup and unknown layer throws', async () => {
  const { sandbox, document, body } = makeSandbox();
  const code = "plugin.onLoad(function(ctx){ var el=document.createElement('div'); el.id='layer-node'; window.__layerZ=ctx.layers.z('overlay'); window.__layerBefore=!!document.getElementById('extrancm-layer-overlay'); window.__layerOff=ctx.layers.mount('overlay', el); window.__layerAfter=!!document.getElementById('layer-node'); window.__layerParent=el.parentNode&&el.parentNode.id; window.__layerPE=el.style.pointerEvents; window.__underline=document.createElement('div'); ctx.layers.mount('underlay', window.__underline); window.__underlinePE=window.__underline.style.pointerEvents; try { ctx.layers.mount('nope', el); } catch(e) { window.__badLayer=String(e.message); } });";
  const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.1.0-alpha.18', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, code, manifest, config: {}, blockedError: null }] };
  const out = await run(input, sandbox);
  assert.equal(out.pluginResults[0].state, 'loaded');
  assert.equal(sandbox.__layerZ, 20000);
  assert.equal(sandbox.__layerBefore, false); // z() does not create roots; mount() does
  assert.equal(sandbox.__layerAfter, true);
  assert.equal(sandbox.__layerParent, 'extrancm-layer-overlay');
  assert.equal(sandbox.__layerPE, 'auto');
  assert.equal(sandbox.__underlinePE, 'none');
  assert.match(sandbox.__badLayer, /未知 UI 层级/);
  const overlayRoot = document.getElementById('extrancm-layer-overlay');
  assert.match(overlayRoot.style.cssText, /z-index:20000/);
  assert.ok(body.children.includes(overlayRoot));
  await sandbox.window.__bnmCompatV2.unloadPlugin('layers-test');
  assert.equal(document.getElementById('layer-node'), null);
  assert.equal(sandbox.window.__bnmCompatV2.loadedPlugins['layers-test'], undefined);
});

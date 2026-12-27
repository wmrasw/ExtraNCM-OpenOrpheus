import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { normalizeV2Manifest } from '../plugin/v2-manifest.mjs';

const bootstrap = readFileSync(new URL('../plugin/bootstrap-v2.js', import.meta.url), 'utf8');
const layers = readFileSync(new URL('../plugin/v2-layers.js', import.meta.url), 'utf8');
const pages = readFileSync(new URL('../plugin/v2-pages.js', import.meta.url), 'utf8');
const manifest = { manifest_version: 2, api_version: '2.0', slug: 'pages-test', name: 'Pages Test', version: '1.0.0', injects: { Main: [{ file: 'main.js' }] } };

class FakeStyle { constructor() { this._p = {}; this.cssText = ''; } setProperty(k, v) { this._p[k] = String(v); } getPropertyValue(k) { return this._p[k] || ''; } getPropertyPriority() { return ''; } removeProperty(k) { delete this._p[k]; } }
class FakeEl {
  constructor(tag, id) { this.tagName = String(tag || 'div').toUpperCase(); this.id = id || ''; this.nodeType = 1; this.style = new FakeStyle(); this.children = []; this.parentNode = null; this.attrs = {}; this.className = ''; this.isConnected = false; this.classList = { _s: new Set(), contains: (c) => this.classList._s.has(c), remove: (c) => this.classList._s.delete(c), add: (c) => this.classList._s.add(c) }; }
  appendChild(child) { if (child.parentNode) child.parentNode.removeChild(child); this.children.push(child); child.parentNode = this; child.isConnected = true; return child; }
  removeChild(child) { const i = this.children.indexOf(child); if (i >= 0) this.children.splice(i, 1); child.parentNode = null; return child; }
  insertBefore(child, ref) { if (child.parentNode) child.parentNode.removeChild(child); const i = this.children.indexOf(ref); if (i < 0) return this.appendChild(child); this.children.splice(i, 0, child); child.parentNode = this; child.isConnected = true; return child; }
  contains(el) { if (el === this) return true; return this.children.some((c) => c.contains(el)); }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k); }
  removeAttribute(k) { delete this.attrs[k]; if (k === 'id') this.id = ''; }
  all() { const out = [this]; for (const c of this.children) out.push(...c.all()); return out; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) {
    const all = this.all().slice(1);
    if (sel === '*') return all;
    if (sel.startsWith('#')) return all.filter((x) => x.id === sel.slice(1));
    if (sel.startsWith('.')) return all.filter((x) => String(x.className).split(/\s+/).includes(sel.slice(1)));
    if (sel === '[id^="page_pc_"]') return all.filter((x) => x.id.indexOf('page_pc_') === 0);
    if (sel === 'footer') return all.filter((x) => x.tagName === 'FOOTER');
    return [];
  }
}
function makeSandbox() {
  const html = new FakeEl('html'); const body = new FakeEl('body'); html.appendChild(body);
  const vinyl = new FakeEl('div', 'vinyl-page-container'); const songplay = new FakeEl('div', 'page_pc_songplay'); vinyl.appendChild(songplay);
  const rects = { page_pc_main_tab: [0, 0, 200, 800], page_pc_main_nav: [200, 0, 1000, 72], page_pc_home: [204, 72, 853, 489], page_pc_mini_bar: [200, 700, 1000, 100] };
  for (const id of Object.keys(rects)) { const el = new FakeEl('div', id); const [l, t, w, h] = rects[id]; el.getBoundingClientRect = () => ({ left: l, top: t, width: w, height: h, right: l + w, bottom: t + h }); body.appendChild(el); }
  body.appendChild(vinyl);
  const allEls = () => html.all();
  const document = { body, documentElement: html, createElement: (t) => new FakeEl(t), getElementById: (id) => allEls().find((x) => x.id === id) || null,
    querySelector: (sel) => document.querySelectorAll(sel)[0] || null,
    querySelectorAll: (sel) => allEls().slice(1).filter((x) => { if (sel === '*') return true; if (sel === '[id^="page_pc_"]') return x.id.indexOf('page_pc_') === 0; if (sel.startsWith('#')) return x.id === sel.slice(1); if (sel.startsWith('.')) return String(x.className).split(/\s+/).includes(sel.slice(1)); if (sel === 'footer') return x.tagName === 'FOOTER'; return false; }),
    addEventListener: () => {} };
  const win = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, EventTarget, document, location: { pathname: '/', search: '', hash: '' }, innerWidth: 1200, innerHeight: 800,
    getComputedStyle: (el) => ({ display: el && el.style && el.style.display === 'none' ? 'none' : 'block', visibility: el && el.style ? (el.style.visibility || el.style.getPropertyValue('visibility') || 'visible') : 'visible' }) };
  win.window = win; win.top = win;
  // Fake store is not needed: pages falls back to DOM snapshot with state={} (vinyl closed).
  return { sandbox: win, document, body, vinyl, songplay };
}
async function run(input, sandbox) { vm.createContext(sandbox); return JSON.parse(await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + layers + '\n' + pages + '\n' + bootstrap, sandbox)); }

test('v2 pages: current/region/watchRegion/mount/share layer + player-content isolation and unload cleanup', async () => {
  const { sandbox, document, vinyl, songplay } = makeSandbox();
  const code = "plugin.onLoad(function(ctx){ var d={}; d.cur=ctx.pages.current(); d.region=ctx.pages.region('content'); var hits=[]; ctx.pages.watchRegion('content', function(r){hits.push(r);}); d.watch=hits[0]||null; var cn=document.createElement('div'); cn.id='pages-test-content'; ctx.pages.mount(cn,{area:'content'}); d.contentParent=cn.parentNode&&cn.parentNode.id; d.contentRect={left:cn.style.left,top:cn.style.top,width:cn.style.width,height:cn.style.height}; var pn=document.createElement('div'); pn.id='pages-test-player'; ctx.pages.mount(pn,{slot:'player-content'}); d.playerParent=pn.parentNode&&pn.parentNode.id; d.songplayHidden=getComputedStyle(document.getElementById('page_pc_songplay')).visibility; window.__pagesTest=d; });";
  const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.1.0-alpha.18', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, code, manifest, config: {}, blockedError: null }] };
  const out = await run(input, sandbox);
  try {
    assert.equal(out.pluginResults[0].state, 'loaded');
    const d = JSON.parse(JSON.stringify(sandbox.__pagesTest));
    assert.equal(d.cur.kind, 'main');
    assert.equal(d.cur.main.id, 'page_pc_home');
    assert.equal(d.region.left, 200);
    assert.equal(d.region.top, 72);
    assert.deepEqual(d.watch, d.region);
    assert.equal(d.contentParent, 'extrancm-layer-content');
    assert.equal(d.contentRect.left, '200px');
    assert.equal(d.playerParent, 'vinyl-page-container');
    assert.equal(d.songplayHidden, 'hidden');
    await sandbox.window.__bnmCompatV2.unloadPlugin('pages-test');
    assert.equal(document.getElementById('pages-test-content'), null);
    assert.equal(document.getElementById('pages-test-player'), null);
    assert.notEqual(songplay.style.visibility, 'hidden');
    sandbox.window.__extrancmV2Pages.stop();
  
  } finally { try { sandbox.window.__extrancmV2Pages.stop(); } catch (e) {} }
});

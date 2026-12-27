import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { normalizeOverlayBounds, createV2OverlayService } from '../plugin/v2-overlay.mjs';
import { normalizeV2Manifest } from '../plugin/v2-manifest.mjs';

const bootstrap = readFileSync(new URL('../plugin/bootstrap-v2.js', import.meta.url), 'utf8');
const fakeScreen = { getPrimaryDisplay: () => ({ workArea: { x: 0, y: 0, width: 1920, height: 1080 } }), getDisplayNearestPoint: () => ({ workArea: { x: 0, y: 0, width: 1920, height: 1080 } }) };

class FakeWebContents extends EventEmitter {
  constructor() { super(); this.sent = []; this.openHandler = null; }
  send(channel, ...args) { this.sent.push([channel, ...args]); }
  setWindowOpenHandler(fn) { this.openHandler = fn; }
}
class FakeWindow extends EventEmitter {
  static instances = [];
  constructor(opts) {
    super(); this.opts = opts; this.webContents = new FakeWebContents(); this.bounds = { x: opts.x, y: opts.y, width: opts.width, height: opts.height };
    this.destroyed = false; this.visible = false; this.opacity = opts.opacity; this.alwaysOnTopArgs = null; this.ignoreMouse = null; this.loadedURL = '';
    FakeWindow.instances.push(this);
  }
  async loadURL(url) { this.loadedURL = url; return true; }
  showInactive() { this.visible = true; }
  show() { this.visible = true; }
  hide() { this.visible = false; }
  isVisible() { return this.visible; }
  setAlwaysOnTop(...args) { this.alwaysOnTopArgs = args; }
  setOpacity(v) { this.opacity = v; }
  setIgnoreMouseEvents(v, opts) { this.ignoreMouse = { v, opts }; }
  getBounds() { return this.bounds; }
  setBounds(b) { this.bounds = b; }
  isDestroyed() { return this.destroyed; }
  destroy() { if (this.destroyed) return; this.destroyed = true; this.emit('closed'); }
  getNativeWindowHandle() { return Buffer.alloc(8); }
}

test('v2 overlay: bounds default/clamp to the selected display work area', () => {
  let b = normalizeOverlayBounds({}, null, fakeScreen);
  assert.equal(b.width, 480); assert.equal(b.height, 140); assert.equal(b.y, 1080 - 140 - 60);
  assert.ok(b.x >= 0 && b.x + b.width <= 1920);
  b = normalizeOverlayBounds({ x: 5000, y: -50, width: 99999, height: 1 }, null, fakeScreen);
  assert.equal(b.width, 1920); assert.equal(b.height, 60); assert.equal(b.x, 0); assert.equal(b.y, 0);
});

test('v2 overlay: Electron service opens a sandboxed transparent frameless window and supports window controls', async () => {
  FakeWindow.instances = [];
  const svc = createV2OverlayService({ BrowserWindow: FakeWindow, screen: fakeScreen, preloadPath: 'overlay-preload.cjs' });
  const info = await svc.showPage('probe', 'http://127.0.0.1:1/v1/assets/cap/overlay.html', 'overlay.html', { x: 100, y: 200, width: 300, height: 120, opacity: 0.7, clickThrough: true, data: { a: 1 } });
  assert.equal(info.kind, 'page'); assert.equal(info.open, true); assert.equal(info.visible, true); assert.equal(info.clickThrough, true);
  const w = FakeWindow.instances[0];
  assert.equal(w.opts.frame, false); assert.equal(w.opts.transparent, true); assert.equal(w.opts.hasShadow, false); assert.equal(w.opts.skipTaskbar, true); assert.equal(w.opts.alwaysOnTop, true); assert.equal(w.opts.show, false);
  assert.equal(w.opts.webPreferences.sandbox, true); assert.equal(w.opts.webPreferences.contextIsolation, true); assert.equal(w.opts.webPreferences.nodeIntegration, false); assert.equal(w.opts.webPreferences.preload, 'overlay-preload.cjs');
  assert.equal(w.loadedURL, 'http://127.0.0.1:1/v1/assets/cap/overlay.html');
  assert.deepEqual(w.alwaysOnTopArgs, [true, 'screen-saver']);
  assert.equal(w.opacity, 0.7); assert.equal(w.ignoreMouse.v, true); assert.equal(w.ignoreMouse.opts.forward, true);
  assert.deepEqual(w.webContents.sent.at(-1), ['extrancm-overlay:data', { a: 1 }]);
  await svc.updatePage('probe', { b: 2 });
  assert.deepEqual(w.webContents.sent.at(-1), ['extrancm-overlay:data', { b: 2 }]);
  svc.setBounds('probe', { x: 200, y: 300, width: 320 });
  assert.deepEqual(w.getBounds(), { x: 200, y: 300, width: 320, height: 120 });
  svc.setOpacity('probe', 0.4); assert.equal(w.opacity, 0.4);
  svc.setClickThrough('probe', false); assert.equal(w.ignoreMouse.v, false);
  await assert.rejects(() => svc.showPage('other', 'http://x/overlay.html', 'overlay.html', {}), /已在打开状态|占用/);
  svc.close('probe'); assert.equal(w.destroyed, true); assert.equal(svc.state().open, false);
});

test('v2 overlay: legacy showText uses the text template and update/send stays on the text data channel', async () => {
  FakeWindow.instances = [];
  const svc = createV2OverlayService({ BrowserWindow: FakeWindow, screen: fakeScreen, preloadPath: 'overlay-preload.cjs' });
  const info = await svc.showText('probe', 'hello', { x: 10, y: 20, width: 400, height: 80, fontSize: 30, opacity: 0.8 });
  assert.equal(info.kind, 'text'); assert.equal(info.visible, true);
  const w = FakeWindow.instances[0];
  assert.ok(w.loadedURL.startsWith('data:text/html'));
  assert.deepEqual(w.webContents.sent.at(-1), ['extrancm-overlay:data', { text: 'hello', fontSize: 30 }]);
  svc.updateText('probe', 'next', { fontSize: 26 });
  assert.deepEqual(w.webContents.sent.at(-1), ['extrancm-overlay:data', { text: 'next', fontSize: 26 }]);
  assert.equal(w.opacity, 0.8);
});

test('v2 overlay: bootstrap ctx.host.overlay bridges showPage handle methods and legacy text methods', async () => {
  const calls = []; const store = new Map();
  const manifest = { manifest_version: 2, api_version: '2.0', slug: 'overlay-probe', name: 'Overlay Probe', version: '1.0.0', permissions: ['helper.overlay'], injects: { Main: [{ file: 'main.js' }] } };
  const code = "plugin.onLoad(async function(ctx){ var h=await ctx.host.overlay.showPage({page:'overlay.html',width:300,height:100,data:{a:1}}); await h.update({b:2}); await h.setBounds({width:320}); await h.setOpacity(0.5); await h.setClickThrough(true); await h.hide(); await h.show(); await h.close(); window.__overlayOut=h.state; });";
  const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, EventTarget, document: { querySelectorAll: () => [] }, location: { pathname: '/pub/app.html' }, localStorage: { getItem: (k) => store.has(String(k)) ? store.get(String(k)) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: (k) => store.delete(String(k)) } };
  sandbox.window = sandbox; sandbox.top = sandbox;
  sandbox.__bnmCompatBridge = { request: (op, args) => { calls.push([op, ...args]); if (op !== 'v2Overlay') return Promise.reject(new Error('unexpected op ' + op)); if (args[1] === 'showPage') return Promise.resolve({ ok: true, open: true, visible: true, kind: 'page', page: 'overlay.html' }); return Promise.resolve({ ok: true }); } };
  const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.2.0-alpha.3', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, capability: 'cap-overlay', code, manifest, config: {}, blockedError: null }] };
  vm.createContext(sandbox); const out = JSON.parse(await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + bootstrap, sandbox));
  assert.equal(out.pluginResults[0].state, 'loaded');
  assert.deepEqual(calls.map((c) => c[2]), ['showPage', 'updatePage', 'setBounds', 'setOpacity', 'setClickThrough', 'hide', 'show', 'close']);
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0][3])), { page: 'overlay.html', width: 300, height: 100, data: { a: 1 } });
  assert.deepEqual(JSON.parse(JSON.stringify(calls[1][3])), { data: { b: 2 } });
});

test('v2 overlay: page postMessage reaches the service onMessage callback with parsed data', async () => {
  FakeWindow.instances = [];
  const got = [];
  const svc = createV2OverlayService({ BrowserWindow: FakeWindow, screen: fakeScreen, preloadPath: 'overlay-preload.cjs', onMessage: (slug, data) => got.push([slug, data]) });
  await svc.showPage('probe', 'http://127.0.0.1:1/v1/assets/cap/overlay.html', 'overlay.html', {});
  const w = FakeWindow.instances[0];
  w.webContents.emit('ipc-message', {}, 'extrancm-overlay:message', JSON.stringify({ click: 1, nested: { a: 2 } }));
  assert.deepEqual(got, [['probe', { click: 1, nested: { a: 2 } }]]);
  w.webContents.emit('ipc-message', {}, 'other-channel', 'ignored');
  w.webContents.emit('ipc-message', {}, 'extrancm-overlay:message', 'not-json');
  assert.equal(got.length, 1);
  svc.close('probe');
});

test('v2 overlay: bootstrap handle.onMessage queues early messages and returns an unsubscribe', async () => {
  const store = new Map();
  const code = "plugin.onLoad(async function(ctx){ window.__h=await ctx.host.overlay.showPage({page:'overlay.html'}); window.__msgs=[]; window.__off=window.__h.onMessage(function(d){ window.__msgs.push(d); }); });";
  const manifest = { manifest_version: 2, api_version: '2.0', slug: 'overlay-msg-probe', name: 'Overlay Msg Probe', version: '1.0.0', permissions: ['helper.overlay'], injects: { Main: [{ file: 'main.js' }] } };
  const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, EventTarget, document: { querySelectorAll: () => [] }, location: { pathname: '/pub/app.html' }, localStorage: { getItem: (k) => store.has(String(k)) ? store.get(String(k)) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: (k) => store.delete(String(k)) } };
  sandbox.window = sandbox; sandbox.top = sandbox;
  sandbox.__bnmCompatBridge = { request: (op, args) => Promise.resolve({ ok: true, open: true, visible: true, kind: 'page', page: 'overlay.html' }) };
  const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.2.0-alpha.3', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, capability: 'cap-msg', code, manifest, config: {}, blockedError: null }] };
  vm.createContext(sandbox); await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + bootstrap, sandbox);
  vm.runInContext("window.__extrancmV2OverlayDispatch['overlay-msg-probe']({ early: true });", sandbox);
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext('window.__msgs', sandbox))), [{ early: true }]);
  vm.runInContext("window.__extrancmV2OverlayDispatch['overlay-msg-probe']({ later: 2 });", sandbox);
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext('window.__msgs', sandbox))), [{ early: true }, { later: 2 }]);
  vm.runInContext('window.__off(); window.__extrancmV2OverlayDispatch["overlay-msg-probe"]({ ignored: true });', sandbox);
  assert.equal(vm.runInContext('window.__msgs.length', sandbox), 2);
});

test('v2 overlay: lifecycle ready/closed/error and page close request', async () => {
  FakeWindow.instances = [];
  const life = [];
  const svc = createV2OverlayService({ BrowserWindow: FakeWindow, screen: fakeScreen, preloadPath: 'overlay-preload.cjs', onLifecycle: (slug, event, data) => life.push([slug, event, data]) });
  await svc.showPage('probe', 'http://127.0.0.1:1/v1/assets/cap/overlay.html', 'overlay.html', {});
  const w = FakeWindow.instances[0];
  w.webContents.emit('ipc-message', {}, 'extrancm-overlay:ready');
  assert.deepEqual(life, [['probe', 'ready', {}]]);
  w.webContents.emit('ipc-message', {}, 'extrancm-overlay:close-request');
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(w.destroyed, true);
  assert.deepEqual(life.at(-1), ['probe', 'closed', { reason: 'page' }]);

  await svc.showPage('probe', 'http://127.0.0.1:1/v1/assets/cap/overlay.html', 'overlay.html', {});
  svc.close('probe');
  assert.deepEqual(life.at(-1), ['probe', 'closed', { reason: 'plugin' }]);

  await svc.showPage('probe', 'http://127.0.0.1:1/v1/assets/cap/overlay.html', 'overlay.html', {});
  FakeWindow.instances.at(-1).webContents.emit('render-process-gone');
  assert.deepEqual(life.at(-2), ['probe', 'error', { message: 'render-process-gone' }]);
  assert.deepEqual(life.at(-1), ['probe', 'closed', { reason: 'crashed' }]);
});

test('v2 overlay: bootstrap lifecycle state queues early events and fires late listeners', async () => {
  const store = new Map();
  const code = "plugin.onLoad(async function(ctx){ var h=await ctx.host.overlay.showPage({page:'overlay.html'}); window.__s={ready:[],closed:[],error:[]}; h.onReady(function(){window.__s.ready.push(1)}); h.onClosed(function(r){window.__s.closed.push(r)}); h.onError(function(e){window.__s.error.push(e.message)}); });";
  const manifest = { manifest_version: 2, api_version: '2.0', slug: 'overlay-life-probe', name: 'Overlay Life Probe', version: '1.0.0', permissions: ['helper.overlay'], injects: { Main: [{ file: 'main.js' }] } };
  const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, EventTarget, document: { querySelectorAll: () => [] }, location: { pathname: '/pub/app.html' }, localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } };
  sandbox.window = sandbox; sandbox.top = sandbox;
  sandbox.__bnmCompatBridge = { request: () => Promise.resolve({ ok: true, open: true, visible: true, kind: 'page', page: 'overlay.html' }) };
  const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.2.0-alpha.3', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, capability: 'cap-life', code, manifest, config: {}, blockedError: null }] };
  vm.createContext(sandbox); await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + bootstrap, sandbox);
  vm.runInContext("window.__extrancmV2OverlayDispatch['overlay-life-probe'](null, 'ready'); window.__extrancmV2OverlayDispatch['overlay-life-probe']({reason:'page'}, 'closed'); window.__extrancmV2OverlayDispatch['overlay-life-probe']({message:'boom'}, 'error');", sandbox);
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext('window.__s', sandbox))), { ready: [1], closed: ['page'], error: ['boom'] });
});

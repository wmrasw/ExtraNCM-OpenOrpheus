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
  svc.setClickThrough('probe', false, info.id); assert.equal(w.ignoreMouse.v, false);
  const other = await svc.showPage('other', 'http://x/overlay.html', 'overlay.html', {});
  assert.equal(other.open, true); assert.equal(other.windowCount, 2); assert.equal(other.ownerWindowCount, 1);
  assert.throws(() => svc.setOpacity('probe', 0.2, other.id), /不存在或不属于当前插件/);
  svc.close('other'); assert.equal(svc.state().open, true);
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
  await svc.updateText('probe', 'next', { fontSize: 26 });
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
  const input = { adapterVersion: '0.2.4', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, capability: 'cap-overlay', code, manifest, config: {}, blockedError: null }] };
  vm.createContext(sandbox); const out = JSON.parse(await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + bootstrap, sandbox));
  assert.equal(out.pluginResults[0].state, 'loaded');
  assert.deepEqual(calls.map((c) => c[2]), ['showPage', 'updatePage', 'setBounds', 'setOpacity', 'setClickThrough', 'hide', 'show', 'close']);
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0][3])), { page: 'overlay.html', width: 300, height: 100, data: { a: 1 } });
  assert.deepEqual(JSON.parse(JSON.stringify(calls[1][3])), { data: { b: 2 } });
});

test('v2 overlay: page postMessage reaches the service onMessage callback with parsed data', async () => {
  FakeWindow.instances = [];
  const got = [];
  const svc = createV2OverlayService({ BrowserWindow: FakeWindow, screen: fakeScreen, preloadPath: 'overlay-preload.cjs', onMessage: (slug, windowId, data) => got.push([slug, windowId, data]) });
  await svc.showPage('probe', 'http://127.0.0.1:1/v1/assets/cap/overlay.html', 'overlay.html', {});
  const w = FakeWindow.instances[0];
  w.webContents.emit('ipc-message', {}, 'extrancm-overlay:message', JSON.stringify({ click: 1, nested: { a: 2 } }));
  assert.deepEqual(got, [['probe', 'w1', { click: 1, nested: { a: 2 } }]]);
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
  sandbox.__bnmCompatBridge = { request: (op, args) => Promise.resolve(args[1] === 'showPage' ? { ok: true, open: true, visible: true, kind: 'page', page: 'overlay.html', id: 'w-msg' } : { ok: true }) };
  const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.2.4', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, capability: 'cap-msg', code, manifest, config: {}, blockedError: null }] };
  vm.createContext(sandbox); await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + bootstrap, sandbox);
  vm.runInContext("window.__extrancmV2OverlayDispatch['overlay-msg-probe']('w-msg', { early: true });", sandbox);
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext('window.__msgs', sandbox))), [{ early: true }]);
  vm.runInContext("window.__extrancmV2OverlayDispatch['overlay-msg-probe']('w-msg', { later: 2 });", sandbox);
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext('window.__msgs', sandbox))), [{ early: true }, { later: 2 }]);
  vm.runInContext('window.__off(); window.__extrancmV2OverlayDispatch["overlay-msg-probe"]("w-msg", { ignored: true });', sandbox);
  assert.equal(vm.runInContext('window.__msgs.length', sandbox), 2);
});

test('v2 overlay: lifecycle ready/closed/error and page close request', async () => {
  FakeWindow.instances = [];
  const life = [];
  const svc = createV2OverlayService({ BrowserWindow: FakeWindow, screen: fakeScreen, preloadPath: 'overlay-preload.cjs', onLifecycle: (slug, windowId, event, data) => life.push([slug, windowId, event, data]) });
  await svc.showPage('probe', 'http://127.0.0.1:1/v1/assets/cap/overlay.html', 'overlay.html', {});
  const w = FakeWindow.instances[0];
  w.webContents.emit('ipc-message', {}, 'extrancm-overlay:ready');
  assert.deepEqual(life[0], ['probe', 'w1', 'ready', {}]);
  w.webContents.emit('ipc-message', {}, 'extrancm-overlay:close-request');
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(w.destroyed, true);
  assert.equal(life.at(-1)[2], 'closed'); assert.equal(life.at(-1)[3].reason, 'page'); assert.equal(life.at(-1)[3].remaining, 0);

  await svc.showPage('probe', 'http://127.0.0.1:1/v1/assets/cap/overlay.html', 'overlay.html', {});
  svc.close('probe');
  assert.equal(life.at(-1)[2], 'closed'); assert.equal(life.at(-1)[3].reason, 'plugin');

  await svc.showPage('probe', 'http://127.0.0.1:1/v1/assets/cap/overlay.html', 'overlay.html', {});
  FakeWindow.instances.at(-1).webContents.emit('render-process-gone');
  assert.equal(life.at(-2)[2], 'error'); assert.equal(life.at(-2)[3].message, 'render-process-gone');
  assert.equal(life.at(-1)[2], 'closed'); assert.equal(life.at(-1)[3].reason, 'crashed');
});

test('v2 overlay: bootstrap lifecycle state queues early events and fires late listeners', async () => {
  const store = new Map();
  const code = "plugin.onLoad(async function(ctx){ var h=await ctx.host.overlay.showPage({page:'overlay.html'}); window.__s={ready:[],closed:[],error:[]}; h.onReady(function(){window.__s.ready.push(1)}); h.onClosed(function(r){window.__s.closed.push(r)}); h.onError(function(e){window.__s.error.push(e.message)}); });";
  const manifest = { manifest_version: 2, api_version: '2.0', slug: 'overlay-life-probe', name: 'Overlay Life Probe', version: '1.0.0', permissions: ['helper.overlay'], injects: { Main: [{ file: 'main.js' }] } };
  const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, EventTarget, document: { querySelectorAll: () => [] }, location: { pathname: '/pub/app.html' }, localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } };
  sandbox.window = sandbox; sandbox.top = sandbox;
  sandbox.__bnmCompatBridge = { request: (op, args) => Promise.resolve(args[1] === 'showPage' ? { ok: true, open: true, visible: true, kind: 'page', page: 'overlay.html', id: 'w-life' } : { ok: true }) };
  const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.2.4', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, capability: 'cap-life', code, manifest, config: {}, blockedError: null }] };
  vm.createContext(sandbox); await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + bootstrap, sandbox);
  vm.runInContext("window.__extrancmV2OverlayDispatch['overlay-life-probe']('w-life', null, 'ready'); window.__extrancmV2OverlayDispatch['overlay-life-probe']('w-life', {reason:'page'}, 'closed'); window.__extrancmV2OverlayDispatch['overlay-life-probe']('w-life', {message:'boom'}, 'error');", sandbox);
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext('window.__s', sandbox))), { ready: [1], closed: ['page'], error: ['boom'] });
});

test('v2 overlay: multiple page windows get ids, isolated messages/lifecycle and close-one/all', async () => {
  FakeWindow.instances = [];
  const msgs = []; const life = [];
  const svc = createV2OverlayService({ BrowserWindow: FakeWindow, screen: fakeScreen, preloadPath: 'overlay-preload.cjs', onMessage: (slug, id, data) => msgs.push([slug, id, data]), onLifecycle: (slug, id, ev, data) => life.push([slug, id, ev, data]) });
  const a = await svc.showPage('probe', 'http://127.0.0.1:1/v1/assets/cap/a.html', 'a.html', { x: 10, y: 10, width: 300, height: 100, data: { n: 1 } });
  const b = await svc.showPage('probe', 'http://127.0.0.1:1/v1/assets/cap/b.html', 'b.html', { x: 40, y: 40, width: 320, height: 120 });
  assert.notEqual(a.id, b.id); assert.equal(a.windowCount, 1); assert.equal(b.windowCount, 2);
  assert.equal(FakeWindow.instances.length, 2);
  await svc.updatePage('probe', { n: 2 }, a.id);
  assert.deepEqual(FakeWindow.instances[0].webContents.sent.at(-1), ['extrancm-overlay:data', { n: 2 }]);
  assert.equal(FakeWindow.instances[1].webContents.sent.filter((x) => x[0] === 'extrancm-overlay:data').length, 0);
  svc.setOpacity('probe', 0.5, b.id); assert.equal(FakeWindow.instances[0].opacity, 1); assert.equal(FakeWindow.instances[1].opacity, 0.5);
  assert.throws(() => svc.updatePage('probe', { n: 9 }), /多个 overlay|handle/);
  FakeWindow.instances[0].webContents.emit('ipc-message', {}, 'extrancm-overlay:message', JSON.stringify({ from: 'a' }));
  assert.deepEqual(msgs, [['probe', a.id, { from: 'a' }]]);
  FakeWindow.instances[0].webContents.emit('ipc-message', {}, 'extrancm-overlay:ready');
  assert.equal(life.at(-1)[1], a.id); assert.equal(life.at(-1)[2], 'ready');
  svc.close('probe', a.id);
  assert.equal(FakeWindow.instances[0].destroyed, true); assert.equal(FakeWindow.instances[1].destroyed, false);
  assert.equal(svc.state().windowCount, 1);
  assert.equal(life.at(-1)[3].reason, 'plugin'); assert.equal(life.at(-1)[3].remaining, 1); assert.equal(life.at(-1)[3].ownerRemaining, 1);
  svc.close('probe', b.id);
  assert.equal(life.at(-1)[3].remaining, 0); assert.equal(life.at(-1)[3].ownerRemaining, 0);
  assert.equal(svc.state().open, false);
});

test('v2 overlay: page windows are capped at 4 per owner and 8 globally, and coexist with legacy text', async () => {
  FakeWindow.instances = [];
  const svc = createV2OverlayService({ BrowserWindow: FakeWindow, screen: fakeScreen, preloadPath: 'overlay-preload.cjs' });
  const text = await svc.showText('probe', 'legacy');
  assert.equal(text.kind, 'text');
  // page 与 legacy 文本共存（不再互斥）
  for (let i = 0; i < 4; i++) await svc.showPage('probe', 'http://127.0.0.1:1/x.html', 'x.html', {});
  await assert.rejects(() => svc.showPage('probe', 'http://127.0.0.1:1/x.html', 'x.html', {}), /最多.*4/);
  for (let i = 0; i < 4; i++) await svc.showPage('other', 'http://127.0.0.1:1/x.html', 'x.html', {});
  await assert.rejects(() => svc.showPage('third', 'http://127.0.0.1:1/x.html', 'x.html', {}), /总数已达上限.*8/);
  // 其它 owner 可共用 page，但 legacy 文本仍单实例：其它 owner 的文本方法被拒
  await assert.rejects(() => svc.showText('other', 'nope'), /正被插件 probe 占用/);
  await assert.rejects(() => svc.updateText('other', 'nope'), /正被插件 probe 占用/);
  assert.throws(() => svc.hide('other'), /正被插件 probe 占用/);
  assert.throws(() => svc.setClickThrough('other', true), /正被插件 probe 占用/);
  // owner 自己的 close 只关闭自己的文本 + 4 个 page，不触碰 other 的 4 个 page
  const closed = svc.close('probe');
  assert.equal(closed.closedCount, 5); assert.equal(closed.closedText, true); assert.equal(closed.remaining, 4); assert.equal(closed.ownerRemaining, 0);
  assert.equal(svc.state().windowCount, 4);
  // other 仍可取得文本槽
  await svc.showText('other', 'legacy now other');
  svc.close('other');
  assert.equal(svc.state().open, false);
});

test('v2 overlay: bootstrap multiple handles send their own id and filter callbacks per window', async () => {
  const calls = []; let seq = 0;
  const code = "plugin.onLoad(async function(ctx){ window.__h1=await ctx.host.overlay.showPage({page:'overlay.html'}); window.__h2=await ctx.host.overlay.showPage({page:'overlay.html'}); window.__arr=[]; window.__h1.onMessage(function(d){window.__arr.push(['one',d])}); window.__h2.onMessage(function(d){window.__arr.push(['two',d])}); window.__h1.onReady(function(){window.__arr.push(['one-ready'])}); window.__h2.onReady(function(){window.__arr.push(['two-ready'])}); });";
  const manifest = { manifest_version: 2, api_version: '2.0', slug: 'overlay-multi-probe', name: 'Overlay Multi Probe', version: '1.0.0', permissions: ['helper.overlay'], injects: { Main: [{ file: 'main.js' }] } };
  const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, EventTarget, document: { querySelectorAll: () => [] }, location: { pathname: '/pub/app.html' }, localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } };
  sandbox.window = sandbox; sandbox.top = sandbox;
  sandbox.__bnmCompatBridge = { request: (op, args) => { calls.push([op, ...args]); if (args[1] === 'showPage') return Promise.resolve({ ok: true, open: true, visible: true, kind: 'page', page: 'overlay.html', id: 'w-multi-' + (++seq) }); return Promise.resolve({ ok: true }); } };
  const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.2.4', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, capability: 'cap-multi', code, manifest, config: {}, blockedError: null }] };
  vm.createContext(sandbox); await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + bootstrap, sandbox);
  assert.equal(vm.runInContext('window.__h1.id', sandbox), 'w-multi-1'); assert.equal(vm.runInContext('window.__h2.id', sandbox), 'w-multi-2');
  vm.runInContext("window.__extrancmV2OverlayDispatch['overlay-multi-probe']('w-multi-1', {only:'one'}, undefined); window.__extrancmV2OverlayDispatch['overlay-multi-probe']('w-multi-2', {only:'two'}, undefined); window.__extrancmV2OverlayDispatch['overlay-multi-probe']('w-multi-1', null, 'ready');", sandbox);
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext('window.__arr', sandbox))), [['one', { only: 'one' }], ['two', { only: 'two' }], ['one-ready']]);
  await vm.runInContext('window.__h2.setBounds({x:1}); window.__h1.hide();', sandbox);
  const acts = calls.filter((c) => c[0] === 'v2Overlay').map((c) => [c[2], c[3] && c[3].id]);
  assert.ok(acts.some((a) => a[0] === 'setBounds' && a[1] === 'w-multi-2'));
  assert.ok(acts.some((a) => a[0] === 'hide' && a[1] === 'w-multi-1'));
});

test('v2 overlay: repeated partial setBounds keeps DIP size stable even if win.getBounds drifts', async () => {
  FakeWindow.instances = [];
  const svc = createV2OverlayService({ BrowserWindow: FakeWindow, screen: fakeScreen, preloadPath: 'overlay-preload.cjs' });
  await svc.showPage('probe', 'http://127.0.0.1:1/x.html', 'x.html', { width: 500, height: 110 });
  const w = FakeWindow.instances[0];
  assert.equal(w.bounds.width, 500); assert.equal(w.bounds.height, 110);
  // Windows 150% Electron can report a drifted getBounds after a move; partial x/y setBounds must not grow from it.
  w.bounds = { ...w.bounds, width: w.bounds.width + 2, height: w.bounds.height + 4 };
  const s = svc.setBounds('probe', { x: 120, y: 130 });
  assert.equal(s.width, 500); assert.equal(s.height, 110);
  assert.equal(w.bounds.x, 120); assert.equal(w.bounds.y, 130);
  assert.equal(w.bounds.width, 500); assert.equal(w.bounds.height, 110);
  svc.close('probe');
});

test('v2 overlay: bootstrap rememberPosition opts in via ctx.storage; default uses requested x/y', async () => {
  const store = new Map();
  const manifest = { manifest_version: 2, api_version: '2.0', slug: 'overlay-memory', name: 'Overlay Memory', version: '1.0.0', permissions: ['helper.overlay'], injects: { Main: [{ file: 'main.js' }] } };
  function bridge(calls) {
    return { request: (op, args) => {
      if (op !== 'v2Overlay') return Promise.reject(new Error('unexpected op ' + op));
      const action = args[1]; const payload = JSON.parse(JSON.stringify(args[2] || {})); calls.push([action, payload]);
      if (action === 'showPage') return Promise.resolve({ ok: true, open: true, visible: true, id: 'w1', page: 'overlay.html', x: payload.x, y: payload.y, width: payload.width || 300, height: payload.height || 100 });
      if (action === 'setBounds') return Promise.resolve({ ok: true, id: 'w1', x: payload.x, y: payload.y, width: 300, height: 100 });
      return Promise.resolve({ ok: true });
    } };
  }
  async function boot(code) {
    const calls = [];
    const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, EventTarget, document: { querySelectorAll: () => [] }, location: { pathname: '/pub/app.html' }, localStorage: { getItem: (k) => store.has(String(k)) ? store.get(String(k)) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: (k) => store.delete(String(k)) } };
    sandbox.window = sandbox; sandbox.top = sandbox; sandbox.__bnmCompatBridge = bridge(calls);
    const rec = normalizeV2Manifest(manifest);
    const input = { adapterVersion: '0.2.4', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, capability: 'cap-memory', code, manifest, config: {}, blockedError: null }] };
    vm.createContext(sandbox);
    JSON.parse(await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + bootstrap, sandbox));
    return calls;
  }
  let calls = await boot("plugin.onLoad(async function(ctx){ var h=await ctx.host.overlay.showPage({page:'overlay.html',x:10,y:20,width:300,height:100,rememberPosition:true}); await h.setBounds({x:444,y:333}); window.__mem=h.state; });");
  assert.deepEqual(calls.map(c => c[0]), ['showPage', 'setBounds']);
  assert.equal(calls[0][1].x, 10); assert.equal(calls[0][1].y, 20);
  assert.equal(calls[1][1].x, 444); assert.equal(calls[1][1].y, 333);
  calls = await boot("plugin.onLoad(async function(ctx){ var h=await ctx.host.overlay.showPage({page:'overlay.html',x:10,y:20,width:300,height:100,rememberPosition:true}); window.__mem=h.state; });");
  assert.equal(calls[0][1].x, 444, 'rememberPosition:true restores last setBounds x');
  assert.equal(calls[0][1].y, 333, 'rememberPosition:true restores last setBounds y');
  calls = await boot("plugin.onLoad(async function(ctx){ var h=await ctx.host.overlay.showPage({page:'overlay.html',x:10,y:20,width:300,height:100}); window.__mem=h.state; });");
  assert.equal(calls[0][1].x, 10, 'without opt-in requested x is used');
  assert.equal(calls[0][1].y, 20, 'without opt-in requested y is used');
});

test('v2 overlay: 多 owner page 并存、跨 owner 控制被拒、owner 精确关闭与 stopSlug', async () => {
  FakeWindow.instances = [];
  const svc = createV2OverlayService({ BrowserWindow: FakeWindow, screen: fakeScreen, preloadPath: 'overlay-preload.cjs' });
  const a1 = await svc.showPage('alpha', 'http://x/a1.html', 'a1.html', { data: { n: 1 } });
  const a2 = await svc.showPage('alpha', 'http://x/a2.html', 'a2.html', {});
  const b1 = await svc.showPage('beta', 'http://x/b1.html', 'b1.html', {});
  assert.equal(a1.windowCount, 1); assert.equal(a1.ownerWindowCount, 1);
  assert.equal(a2.windowCount, 2); assert.equal(a2.ownerWindowCount, 2);
  assert.equal(b1.windowCount, 3); assert.equal(b1.ownerWindowCount, 1);
  assert.equal(FakeWindow.instances.length, 3);
  // 跨 owner 控制/关闭被拒
  assert.throws(() => svc.updatePage('beta', { hacked: true }, a1.id), /不存在或不属于当前插件/);
  assert.throws(() => svc.setOpacity('beta', 0.2, a1.id), /不存在或不属于当前插件/);
  assert.throws(() => svc.hide('beta', a1.id), /不存在或不属于当前插件/);
  assert.throws(() => svc.close('beta', a1.id), /不存在或不属于当前插件/);
  // 各 owner 控制自己的窗口
  svc.setOpacity('alpha', 0.6, a2.id); assert.equal(FakeWindow.instances[1].opacity, 0.6); assert.equal(FakeWindow.instances[2].opacity, 1);
  svc.hide('beta', b1.id); assert.equal(FakeWindow.instances[2].visible, false);
  await svc.show('beta', b1.id); assert.equal(FakeWindow.instances[2].visible, true);
  // alpha no-id close 只关自己的两个 page，不触碰 beta
  const closed = svc.close('alpha');
  assert.deepEqual(JSON.parse(JSON.stringify(closed)), { ok: true, closed: true, closedCount: 2, remaining: 1, ownerRemaining: 0, closedText: false });
  assert.equal(FakeWindow.instances[0].destroyed, true); assert.equal(FakeWindow.instances[1].destroyed, true); assert.equal(FakeWindow.instances[2].destroyed, false);
  assert.equal(svc.state().windowCount, 1); assert.equal(svc.state().open, true);
  await svc.updatePage('beta', { still: 'alive' }, b1.id);
  assert.equal(FakeWindow.instances[2].webContents.sent.at(-1)[1].still, 'alive');
  // stopSlug 只关闭指定 owner 的窗口
  await svc.showPage('gamma', 'http://x/g.html', 'g.html', {});
  assert.equal(svc.stopSlug('beta', 'host'), true);
  assert.equal(FakeWindow.instances[2].destroyed, true); assert.equal(svc.state().windowCount, 1);
  svc.close('gamma');
  assert.equal(svc.state().open, false);
});

test('v2 overlay: 无文本 hide/setClickThrough 不创建不占槽；update/show 可创建并占用；旧文本单实例与 owner 隔离', async () => {
  FakeWindow.instances = [];
  const svc = createV2OverlayService({ BrowserWindow: FakeWindow, screen: fakeScreen, preloadPath: 'overlay-preload.cjs' });
  // 无文本时 no-op，不创建窗口、不占文本槽
  assert.deepEqual(JSON.parse(JSON.stringify(svc.hide('alpha'))), { ok: true, hidden: true });
  assert.deepEqual(JSON.parse(JSON.stringify(svc.setClickThrough('alpha', true))), { ok: true, clickThrough: true });
  assert.deepEqual(JSON.parse(JSON.stringify(svc.close('alpha'))), { ok: true, closed: true, closedCount: 0, remaining: 0, ownerRemaining: 0, closedText: false });
  assert.equal(svc.state().open, false); assert.equal(FakeWindow.instances.length, 0);
  // page 多 owner 可并存；仅 page 的插件 hide/setClickThrough 仍为 no-op，不影响 page 也不占文本槽
  await svc.showPage('alpha', 'http://x/a.html', 'a.html', {});
  await svc.showPage('beta', 'http://x/b.html', 'b.html', {});
  assert.deepEqual(JSON.parse(JSON.stringify(svc.hide('beta'))), { ok: true, hidden: true });
  assert.deepEqual(JSON.parse(JSON.stringify(svc.setClickThrough('beta', true))), { ok: true, clickThrough: true });
  assert.equal(FakeWindow.instances.length, 2);
  assert.equal(FakeWindow.instances[1].visible, true);
  // beta update() 无文本时可创建并占用文本槽，与自己的 page 共存
  const bt = await svc.updateText('beta', 'beta text', { fontSize: 20 });
  assert.equal(bt.kind, 'text'); assert.equal(bt.ownerWindowCount, 1); assert.equal(bt.windowCount, 2);
  assert.equal(FakeWindow.instances.length, 3);
  const ct = svc.setClickThrough('beta', true);
  assert.equal(ct.clickThrough, true); assert.equal(FakeWindow.instances[2].ignoreMouse.v, true);
  // 其它 owner 的无 id 文本方法被拒（含仅 page 的 alpha）；自己 page 仍可用
  await assert.rejects(() => svc.showText('alpha', 'alpha nope'), /正被插件 beta 占用/);
  await assert.rejects(() => svc.updateText('alpha', 'alpha nope'), /正被插件 beta 占用/);
  assert.throws(() => svc.hide('alpha'), /正被插件 beta 占用/);
  assert.throws(() => svc.setClickThrough('alpha', true), /正被插件 beta 占用/);
  assert.equal(FakeWindow.instances[0].visible, true);
  // beta hide/show 无 id 只作用于自己的文本
  const hb = svc.hide('beta');
  assert.equal(hb.hidden, true); assert.equal(hb.kind, 'text'); assert.equal(FakeWindow.instances[2].visible, false);
  assert.equal(FakeWindow.instances[1].visible, true);
  const sb = await svc.show('beta');
  assert.equal(sb.kind, 'text'); assert.equal(FakeWindow.instances[2].visible, true);
  // beta close 只关自己的文本 + page；alpha page 保留并释放文本槽
  const cb = svc.close('beta');
  assert.deepEqual(JSON.parse(JSON.stringify(cb)), { ok: true, closed: true, closedCount: 2, remaining: 1, ownerRemaining: 0, closedText: true });
  assert.equal(FakeWindow.instances[0].destroyed, false); assert.equal(FakeWindow.instances[1].destroyed, true); assert.equal(FakeWindow.instances[2].destroyed, true);
  const at = await svc.showText('alpha', 'alpha text', { fontSize: 18 });
  assert.equal(at.kind, 'text');
  // 关闭 alpha 后，无文本 show() 也可创建并占用文本槽
  svc.close('alpha');
  const s = await svc.show('gamma');
  assert.equal(s.kind, 'text'); assert.equal(FakeWindow.instances.at(-1).visible, true);
  svc.close('gamma');
  assert.equal(svc.state().open, false);
});

test('v2 overlay: bootstrap legacy overlay actions bridge showText/update/hide/close', async () => {
  const calls = []; const store = new Map();
  const manifest = { manifest_version: 2, api_version: '2.0', slug: 'overlay-legacy-probe', name: 'Overlay Legacy Probe', version: '1.0.0', permissions: ['helper.overlay'], injects: { Main: [{ file: 'main.js' }] } };
  const code = "plugin.onLoad(async function(ctx){ await ctx.host.overlay.showText('hello',{x:1,y:2,fontSize:20}); await ctx.host.overlay.update('next',{fontSize:24}); await ctx.host.overlay.hide(); await ctx.host.overlay.close(); });";
  const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, EventTarget, document: { querySelectorAll: () => [] }, location: { pathname: '/pub/app.html' }, localStorage: { getItem: (k) => store.has(String(k)) ? store.get(String(k)) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: (k) => store.delete(String(k)) } };
  sandbox.window = sandbox; sandbox.top = sandbox;
  sandbox.__bnmCompatBridge = { request: (op, args) => { calls.push([op, ...args]); if (op === 'v2Overlay') return Promise.resolve({ ok: true }); return Promise.reject(new Error('unexpected op ' + op)); } };
  const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.2.4', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, capability: 'cap-legacy', code, manifest, config: {}, blockedError: null }] };
  vm.createContext(sandbox); const out = JSON.parse(await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + bootstrap, sandbox));
  assert.equal(out.pluginResults[0].state, 'loaded');
  const overlayCalls = calls.filter((c) => c[0] === 'v2Overlay');
  assert.deepEqual(overlayCalls.map((c) => c[2]), ['showText', 'updateText', 'hide', 'close']);
  assert.equal(overlayCalls[0][3].text, 'hello'); assert.equal(overlayCalls[0][3].x, 1);
  assert.equal(overlayCalls[1][3].text, 'next'); assert.equal(overlayCalls[1][3].fontSize, 24);
});

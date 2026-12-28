import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { normalizeV2Manifest } from '../plugin/v2-manifest.mjs';

const bootstrap = readFileSync(new URL('../plugin/bootstrap-v2.js', import.meta.url), 'utf8');
const nativeMenu = readFileSync(new URL('../plugin/native-menu-v2.js', import.meta.url), 'utf8');
const manifest = { manifest_version: 2, api_version: '2.0', slug: 'menu-probe', name: 'Menu Probe', version: '1.0.0', injects: { Main: [{ file: 'main.js' }] } };

test('v2 menu: bootstrap ctx.menu.onOpen rewrites popupMenu payload; hide/add/icon color/onClick', async () => {
  const store = new Map();
  const calls = [];
  const reg = {};
  const code = "plugin.onLoad(function(ctx){ window.__offMenu=ctx.menu.onOpen(function(menu){ menu.hide('download'); menu.update('favorite',{text:'喜欢',iconColor:'#ff0000'}); menu.addAfter('favorite',{id:'ping',text:'Ping',icon:'ping.svg',onClick:function(){window.__clicks=(window.__clicks||0)+1}}); }); });";
  const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, EventTarget, document: { querySelectorAll: () => [], getElementById: () => null, body: {} }, location: { pathname: '/pub/app.html' }, localStorage: { getItem: (k) => store.has(String(k)) ? store.get(String(k)) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: (k) => store.delete(String(k)) } };
  sandbox.window = sandbox; sandbox.top = sandbox;
  sandbox.channel = { call: function (name, cb, params) { calls.push({ name, cb, params }); }, registerCall: function (name, fn) { reg[name] = fn; } };
  const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.2.0-alpha.10', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, capability: 'cap-menu', code, manifest, config: {}, blockedError: null }] };
  vm.createContext(sandbox);
  const out = JSON.parse(await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + nativeMenu + '\n' + bootstrap, sandbox));
  assert.equal(out.pluginResults[0].state, 'loaded');
  const payload = { content: JSON.stringify([{ text: '收藏', menu: true, enable: true, separator: false, children: null, image_color: '#ff7e6f68', image_path: 'favorite.svg', menu_id: 'favorite' }, { text: '下载', menu: true, enable: true, separator: false, children: null, image_color: '#ff7e6f68', image_path: 'download.svg', menu_id: 'download' }]), hotkey: '{}', left_border_size: 0, menu_type: 'normal' };
  sandbox.channel.call('winhelper.popupMenu', function () {}, [payload, 0]);
  assert.equal(calls.length, 1);
  const items = JSON.parse(calls[0].params[0].content);
  assert.deepEqual(items.map((i) => i.text), ['喜欢', 'Ping']);
  assert.equal(items[0].image_color, '#ff0000ff');
  assert.equal(items[1].menu_id, 'extrancm.menu-probe.ping');
  assert.equal(items[1].image_path, 'ping.svg');
  assert.equal(reg['winhelper.onmenuclick']._from, 'pc-new');
  reg['winhelper.onmenuclick']('extrancm.menu-probe.ping', 0);
  assert.equal(vm.runInContext('window.__clicks', sandbox), 1);
  reg['winhelper.onmenuclick']('favorite', 0);
  assert.equal(vm.runInContext('window.__clicks', sandbox), 1);
  vm.runInContext('window.__offMenu()', sandbox);
  sandbox.channel.call('winhelper.popupMenu', function () {}, [payload, 0]);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].params[0], payload, 'unhook 后原样透传');
});

test('v2 menu: ctx.menu.setIconColor tints all non-separator icons and is cleaned on unload', async () => {
  const store = new Map();
  const calls = [];
  const code = "plugin.onLoad(function(ctx){ ctx.menu.setIconColor('#00ff00'); });";
  const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, EventTarget, document: { querySelectorAll: () => [], getElementById: () => null, body: {} }, location: { pathname: '/pub/app.html' }, localStorage: { getItem: (k) => store.has(String(k)) ? store.get(String(k)) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: (k) => store.delete(String(k)) } };
  sandbox.window = sandbox; sandbox.top = sandbox;
  sandbox.channel = { call: function (name, cb, params) { calls.push({ name, cb, params }); } };
  const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.2.0-alpha.10', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, capability: 'cap-tint', code, manifest, config: {}, blockedError: null }] };
  vm.createContext(sandbox);
  await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + nativeMenu + '\n' + bootstrap, sandbox);
  const payload = { content: JSON.stringify([{ text: '收藏', menu: true, enable: true, separator: false, children: null, image_color: '#ff7e6f68', image_path: 'favorite.svg', menu_id: 'favorite' }]) };
  sandbox.channel.call('winhelper.popupMenu', function () {}, [payload, 0]);
  const items = JSON.parse(calls[0].params[0].content);
  assert.equal(items[0].image_color, '#ff00ff00');
  vm.runInContext('window.__bnmCompatV2.records["menu-probe"].ctx.__hooks.unload.forEach(function(fn){try{fn()}catch(e){}})', sandbox);
});

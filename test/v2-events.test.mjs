import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { normalizeV2Manifest } from '../plugin/v2-manifest.mjs';

const bootstrap = readFileSync(new URL('../plugin/bootstrap-v2.js', import.meta.url), 'utf8');
const manifest = { manifest_version: 2, api_version: '2.0', slug: 'events-test', name: 'Events Test', version: '1.0.0', injects: { Main: [{ file: 'main.js' }] } };
const code = "plugin.onLoad(function(ctx){ window.__ev=[]; window.__offs=[]; window.__offs.push(ctx.events.on('song-changed', function(p){ window.__ev.push(['song', p && p.data && p.data.id]); })); window.__offs.push(ctx.events.on('playback-state', function(p){ window.__ev.push(['state', p.state, p.playingState]); })); window.__offs.push(ctx.events.on('progress', function(p){ window.__ev.push(['progress', p.position, p.duration, p.ratio, p.playId]); })); window.__ncmHas=typeof ctx.ncm.getPlaybackState; });";

function makeSandbox() {
  const store = new Map(); const localStorage = { getItem: (k) => store.has(String(k)) ? store.get(String(k)) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: (k) => store.delete(String(k)) };
  const state = { song: { data: { id: 'song-1' } }, status: { state: 'playing', playingState: 2 }, progress: { playId: 'p1', current: 1, position: 1, duration: 100, ratio: 0.01 } };
  const ncm = { getPlayingSong: () => state.song, getPlaybackState: () => state.status, getPlayingProgress: () => state.progress };
  const timers = []; let nextTimer = 1; const cleared = [];
  const sandbox = { console, setTimeout, clearTimeout, setInterval: (fn, ms) => { timers.push({ id: nextTimer, fn, ms }); return nextTimer++; }, clearInterval: (id) => { cleared.push(id); const i = timers.findIndex((x) => x.id === id); if (i >= 0) timers.splice(i, 1); }, Promise, EventTarget,
    document: { querySelectorAll: () => [] }, location: { pathname: '/pub/app.html' }, localStorage, betterncm: { ncm } };
  sandbox.window = sandbox; sandbox.top = sandbox;
  return { sandbox, state, timers, cleared };
}
async function run(input, sandbox) { vm.createContext(sandbox); return JSON.parse(await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + bootstrap, sandbox)); }

test('v2 events: song-changed/playback-state/progress are emitted from v1 ncm snapshots and cleaned on unload', async () => {
  const { sandbox, state, timers, cleared } = makeSandbox();
  const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.1.0-alpha.18', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, code, manifest, config: {}, blockedError: null }] };
  const out = await run(input, sandbox);
  assert.equal(out.pluginResults[0].state, 'loaded');
  assert.equal(sandbox.__ncmHas, 'function');
  assert.equal(timers.length, 1);
  assert.equal(timers[0].ms, 500);
  // Initial event tick happened during subscription before later listeners existed; drive one more after all listeners are set.
  timers[0].fn();
  assert.ok(sandbox.__ev.some((e) => e[0] === 'song' && e[1] === 'song-1'));
  assert.ok(sandbox.__ev.some((e) => e[0] === 'state' && e[1] === 'playing' && e[2] === 2));
  assert.ok(sandbox.__ev.some((e) => e[0] === 'progress' && e[1] === 1));
  const before = sandbox.__ev.length;
  timers[0].fn();
  assert.equal(sandbox.__ev.length, before); // unchanged snapshots do not re-emit
  state.song = { data: { id: 'song-2' } }; state.status = { state: 'paused', playingState: 1 }; state.progress = { playId: 'p2', current: 5, position: 5, duration: 200, ratio: 0.025 };
  timers[0].fn();
  assert.ok(sandbox.__ev.some((e) => e[0] === 'song' && e[1] === 'song-2'));
  assert.ok(sandbox.__ev.some((e) => e[0] === 'state' && e[1] === 'paused' && e[2] === 1));
  assert.ok(sandbox.__ev.some((e) => e[0] === 'progress' && e[1] === 5 && e[2] === 200 && e[3] === 0.025 && e[4] === 'p2'));
  await sandbox.window.__bnmCompatV2.unloadPlugin('events-test');
  assert.equal(timers.length, 0);
  assert.equal(cleared.length, 1);
  state.song = { data: { id: 'song-3' } };
  assert.equal(sandbox.__ev.filter((e) => e[0] === 'song' && e[1] === 'song-3').length, 0);
});

test('v2 events: invalid event names and non-functions throw', async () => {
  const { sandbox } = makeSandbox();
  const rec = normalizeV2Manifest(manifest);
  const badCode = "plugin.onLoad(function(ctx){ try { ctx.events.on('nope', function(){}); } catch(e) { window.__badEvent=String(e.message); } try { ctx.events.on('progress', 1); } catch(e) { window.__badFn=String(e.message); } });";
  const input = { adapterVersion: '0.1.0-alpha.18', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, code: badCode, manifest, config: {}, blockedError: null }] };
  await run(input, sandbox);
  assert.match(sandbox.__badEvent, /未知播放事件/);
  assert.match(sandbox.__badFn, /事件回调必须是函数/);
});

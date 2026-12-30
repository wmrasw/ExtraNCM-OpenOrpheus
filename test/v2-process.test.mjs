import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { normalizeV2Manifest } from '../plugin/v2-manifest.mjs';
import { createV2ProcessService, resolveV2Binary, normalizeV2ProcessArgs } from '../plugin/v2-process.mjs';

const bootstrap = readFileSync(new URL('../plugin/bootstrap-v2.js', import.meta.url), 'utf8');
const main = readFileSync(new URL('../plugin/main.mjs', import.meta.url), 'utf8');
const pack = readFileSync(new URL('../scripts/pack.mjs', import.meta.url), 'utf8');

function tempDir() { return mkdtempSync(join(tmpdir(), 'extrancm-v2-process-')); }
function sha(buf) { return createHash('sha256').update(buf).digest('hex'); }
function fixture() {
  const root = tempDir(); const pluginRoot = join(root, 'unpacked'); const dataDir = join(root, 'plugin-data');
  mkdirSync(join(pluginRoot, 'bin'), { recursive: true });
  const bytes = Buffer.from('MZ-fake-probe-binary');
  writeFileSync(join(pluginRoot, 'bin', 'probe.exe'), bytes);
  const binary = { id: 'probe', path: 'bin/probe.exe', sha256: sha(bytes), platform: 'win32-x64', purpose: 'unit' };
  return { root, pluginRoot, dataDir, binary };
}
function fakeSpawn(calls, { pid = 5000, fail = false } = {}) {
  return (file, args, options) => {
    calls.push({ file, args, options });
    const child = new EventEmitter(); child.pid = pid; child.killed = false; child.kill = () => { child.killed = true; };
    if (fail) process.nextTick(() => child.emit('error', new Error('spawn EACCES')));
    else process.nextTick(() => child.emit('spawn'));
    return child;
  };
}

test('v2 process: binary path guard rejects traversal/absolute/missing; args are bounded', () => {
  const f = fixture();
  try {
    assert.equal(resolveV2Binary(f.pluginRoot, f.binary).rel, 'bin/probe.exe');
    assert.throws(() => resolveV2Binary(f.pluginRoot, { path: '../outside.exe' }), /越界/);
    assert.throws(() => resolveV2Binary(f.pluginRoot, { path: 'C:/Windows/system32/cmd.exe' }), /非法二进制路径/);
    assert.throws(() => resolveV2Binary(f.pluginRoot, { path: '/etc/passwd' }), /非法二进制路径/);
    assert.throws(() => resolveV2Binary(f.pluginRoot, { path: 'bin/missing.exe' }), /不存在/);
    assert.deepEqual(normalizeV2ProcessArgs(Array.from({ length: 40 }, (_, i) => 'a' + i)).length, 32);
    assert.throws(() => normalizeV2ProcessArgs(['x'.repeat(2049)]), /参数过长/);
    assert.deepEqual(normalizeV2ProcessArgs(null), []);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('v2 process: spawn validates manifest binary/platform/sha, uses cwd/env/windowsHide and tracks ownership', async () => {
  const f = fixture(); const calls = []; const taskkills = [];
  let svc = null;
  try {
    svc = createV2ProcessService({ dataDir: f.dataDir, platform: 'win32', arch: 'x64', env: { SystemRoot: 'C:\\Windows', SystemDrive: 'C:', ProgramData: 'C:\\ProgramData', PATH: 'C:\\Windows\\System32', SECRET_TOKEN: 'must-not-leak', BETTERNCM_PROFILE: 'C:\\betterncm' }, spawnImpl: fakeSpawn(calls), execFileImpl: (cmd, args, opts, cb) => { taskkills.push({ cmd, args, opts }); if (cb) cb(null); } });
    const good = { ...f.binary };
    const r = await svc.spawn('plug-a', f.pluginRoot, [good], { binary: 'probe', args: ['--hello', 'world'] });
    assert.deepEqual(r, { pid: 5000, binary: 'probe', path: 'bin/probe.exe' });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].file, join(f.pluginRoot, 'bin', 'probe.exe'));
    assert.deepEqual(calls[0].args, ['--hello', 'world']);
    assert.equal(calls[0].options.cwd, join(f.dataDir, 'plug-a'));
    assert.equal(calls[0].options.shell, false);
    assert.equal(calls[0].options.windowsHide, true);
    assert.equal(calls[0].options.stdio, 'ignore');
    assert.equal(calls[0].options.env.SECRET_TOKEN, undefined);
    assert.equal(calls[0].options.env.BETTERNCM_PROFILE, undefined);
    assert.equal(calls[0].options.env.SYSTEMROOT, 'C:\\Windows');
    assert.equal(calls[0].options.env.SYSTEMDRIVE, 'C:');
    assert.equal(calls[0].options.env.PROGRAMDATA, 'C:\\ProgramData');
    assert.equal(existsSync(join(f.dataDir, 'plug-a')), true);
    assert.equal(svc.kill('other', 5000), false);
    assert.equal(svc.kill('plug-a', 5000), true);
    assert.equal(taskkills.length, 1);
    assert.deepEqual(taskkills[0].args, ['/PID', '5000', '/T', '/F']);
    assert.equal(svc.kill('plug-a', 5000), false);
    await assert.rejects(() => svc.spawn('plug-a', f.pluginRoot, [good], { binary: 'missing' }), /未声明的二进制/);
    await assert.rejects(() => svc.spawn('plug-a', f.pluginRoot, [{ ...good, platform: 'linux-x64' }], { binary: 'probe' }), /平台不匹配/);
    await assert.rejects(() => svc.spawn('plug-a', f.pluginRoot, [{ ...good, sha256: '0'.repeat(64) }], { binary: 'probe' }), /sha256 校验失败/);
    await assert.rejects(() => svc.spawn('plug-a', f.pluginRoot, [{ ...good, path: '../evil.exe' }], { binary: 'probe' }), /越界/);
    await assert.rejects(() => svc.spawn('plug-a', f.pluginRoot, [good], { binary: 'probe', args: ['x'.repeat(2049)] }), /参数过长/);
    assert.equal(svc.stopAll(), 0);
    const badSvc = createV2ProcessService({ dataDir: f.dataDir, platform: 'win32', arch: 'x64', env: {}, spawnImpl: fakeSpawn([], { fail: true }), execFileImpl: () => {} });
    await assert.rejects(() => badSvc.spawn('plug-b', f.pluginRoot, [good], { binary: 'probe' }), /进程启动失败/);
    assert.equal(badSvc.stopAll(), 0);
  } finally { if (svc) svc.stopAll(); rmSync(f.root, { recursive: true, force: true }); }
});

test('v2 process: Windows env restores SystemRoot/SystemDrive/ProgramData when OO plugin env is stripped', async () => {
  const f = fixture(); const calls = []; let svc = null;
  try {
    svc = createV2ProcessService({ dataDir: f.dataDir, platform: 'win32', arch: 'x64', env: { WINDIR: 'C:\\WINDOWS', PATH: 'C:\\Windows\\System32' }, spawnImpl: fakeSpawn(calls), execFileImpl: (cmd, args, opts, cb) => { if (cb) cb(null); } });
    await svc.spawn('plug-strip', f.pluginRoot, [f.binary], { binary: 'probe' });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].options.env.WINDIR, 'C:\\WINDOWS');
    assert.equal(calls[0].options.env.SystemRoot, 'C:\\WINDOWS');
    assert.equal(calls[0].options.env.SystemDrive, 'C:');
    assert.equal(calls[0].options.env.ProgramData, 'C:\\ProgramData');
  } finally { if (svc) svc.stopAll(); rmSync(f.root, { recursive: true, force: true }); }
});

test('v2 process: bootstrap ctx.process.spawn/kill call capability bridge with expected shapes', async () => {
  const calls = []; const store = new Map();
  const manifest = { manifest_version: 2, api_version: '2.0', slug: 'proc-probe', name: 'Process Probe', version: '1.0.0', permissions: ['process.spawn'], binaries: [{ id: 'probe', path: 'bin/probe.exe', sha256: 'a'.repeat(64), platform: 'win32-x64' }], injects: { Main: [{ file: 'main.js' }] } };
  const code = "plugin.onLoad(async function(ctx){ var s=await ctx.process.spawn({binary:'probe',args:['--x']}); var k=await ctx.process.kill(s.pid); window.__procOut={s:s,k:k}; });";
  const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, EventTarget, document: { querySelectorAll: () => [] }, location: { pathname: '/pub/app.html' }, localStorage: { getItem: (k) => store.has(String(k)) ? store.get(String(k)) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: (k) => store.delete(String(k)) } };
  sandbox.window = sandbox; sandbox.top = sandbox;
  sandbox.__bnmCompatBridge = { request: (op, args) => { calls.push([op, ...args]); if (op === 'v2ProcessSpawn') return Promise.resolve({ pid: 44, binary: 'probe', path: 'bin/probe.exe' }); if (op === 'v2ProcessKill') return Promise.resolve({ killed: true }); return Promise.reject(new Error('unexpected op ' + op)); } };
  const rec = normalizeV2Manifest(manifest);
  const input = { adapterVersion: '0.2.0-alpha.2', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [{ ...rec, capability: 'cap-proc', code, manifest, config: {}, blockedError: null }] };
  vm.createContext(sandbox); const out = JSON.parse(await vm.runInContext('window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + bootstrap, sandbox));
  assert.equal(out.pluginResults[0].state, 'loaded');
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.__procOut)), { s: { pid: 44, binary: 'probe', path: 'bin/probe.exe' }, k: { killed: true } });
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0])), ['v2ProcessSpawn', 'cap-proc', { binary: 'probe', args: ['--x'] }]);
  assert.deepEqual(JSON.parse(JSON.stringify(calls[1])), ['v2ProcessKill', 'cap-proc', 44]);
});


test('v2 process: main gates spawn/kill by capability and stops processes on disable/uninstall/restart', () => {
  assert.match(main, /if \(op === 'v2ProcessSpawn'\)/);
  assert.match(main, /resolveV2Capability\(args\[0\], 'process\.spawn'\)/);
  assert.match(main, /if \(op === 'v2ProcessKill'\)/);
  assert.match(main, /if \(enabled !== true\) \{ stopV2PluginProcesses\(slug\); stopV2OverlayForSlug\(slug\); \}/);
  assert.match(main, /stopV2PluginProcesses\(slug\);\n  stopV2OverlayForSlug\(slug\);\n  const wc = findMainWebContents\(\);/);
  assert.match(main, /stopAllV2PluginProcesses\(\);/);
  assert.match(pack, /v2-process\.mjs/);
});

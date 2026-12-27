import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readManagerHotkey, createManagerHotkeyFallback, DEFAULT_MANAGER_HOTKEY } from '../plugin/manager-hotkey.mjs';

function fakeShortcut() {
  const registered = new Map();
  let registerCalls = 0;
  let hostOwns = false;
  return {
    registered, get registerCalls() { return registerCalls; },
    setHostOwns(v) { hostOwns = v; },
    register(acc, cb) { registerCalls++; if (hostOwns || registered.has(acc)) return false; registered.set(acc, cb); return true; },
    unregister(acc) { registered.delete(acc); },
    fire(acc) { const cb = registered.get(acc); if (cb) cb(); }
  };
}

test('manager hotkey: reads app.managerHotkey and falls back to default when missing/blank', () => {
  const root = mkdtempSync(join(tmpdir(), 'extrancm-hotkey-'));
  try {
    const file = join(root, 'config.json');
    writeFileSync(file, JSON.stringify({ 'app.managerHotkey': 'Ctrl+Alt+Shift+M' }));
    assert.equal(readManagerHotkey(file), 'Ctrl+Alt+Shift+M');
    writeFileSync(file, JSON.stringify({ 'app.managerHotkey': '  Alt+Shift+M  ' }));
    assert.equal(readManagerHotkey(file), 'Alt+Shift+M');
    writeFileSync(file, JSON.stringify({ 'app.managerHotkey': '   ' }));
    assert.equal(readManagerHotkey(file), DEFAULT_MANAGER_HOTKEY);
    assert.equal(readManagerHotkey(join(root, 'nope.json')), DEFAULT_MANAGER_HOTKEY);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('manager hotkey: OO-only activation registers globalShortcut, callback opens manager, host arrival hands off', async () => {
  const gs = fakeShortcut();
  const calls = [];
  let runtime = null;
  const c = createManagerHotkeyFallback({
    globalShortcut: gs,
    getAccelerator: () => 'Ctrl+Alt+Shift+M',
    getHostRuntime: async () => runtime,
    openManager: async () => { calls.push('open'); return { ok: true, via: 'launcher' }; },
    handoff: async (acc, rt) => { calls.push('handoff:' + acc + ':' + rt.hostPort); gs.setHostOwns(true); return true; },
    log: () => {}, intervalMs: 100000,
    setIntervalFn: () => 1, clearIntervalFn: () => {}
  });
  await c.start();
  assert.equal(gs.registered.size, 1);
  assert.equal(typeof gs.registered.get('Ctrl+Alt+Shift+M'), 'function');
  gs.fire('Ctrl+Alt+Shift+M');
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(calls, ['open']);
  runtime = { hostPort: 45678, token: 't' };
  await c.tick();
  assert.deepEqual(calls, ['open', 'handoff:Ctrl+Alt+Shift+M:45678']);
  assert.equal(gs.registered.size, 0);
  assert.equal(c.state().status, 'handed-off');
  c.stop();
});

test('manager hotkey: host-present activation does not steal, config change rebinds, stop releases', async () => {
  const gs = fakeShortcut();
  let runtime = { hostPort: 45678, token: 't' };
  let acc = 'Ctrl+Alt+Shift+M';
  const c = createManagerHotkeyFallback({
    globalShortcut: gs,
    getAccelerator: () => acc,
    getHostRuntime: async () => runtime,
    openManager: async () => ({ ok: true }),
    handoff: async () => true,
    log: () => {}, intervalMs: 100000,
    setIntervalFn: () => 1, clearIntervalFn: () => {}
  });
  await c.start();
  assert.equal(gs.registerCalls, 0, 'host-active state should not call globalShortcut.register');
  assert.equal(c.state().status, 'host-active');
  runtime = null;
  acc = 'Alt+Shift+M';
  await c.tick();
  assert.equal(gs.registered.has('Alt+Shift+M'), true);
  assert.equal(gs.registered.has('Ctrl+Alt+Shift+M'), false);
  c.stop();
  assert.equal(gs.registered.size, 0);
});

test('manager hotkey: handoff failure re-arms, and host disappearance after handoff re-arms after grace', async () => {
  const gs = fakeShortcut();
  let runtime = null;
  let nowValue = 1000;
  const c = createManagerHotkeyFallback({
    globalShortcut: gs,
    getAccelerator: () => 'Ctrl+Alt+Shift+M',
    getHostRuntime: async () => runtime,
    openManager: async () => ({ ok: true }),
    handoff: async () => false,
    log: () => {}, intervalMs: 100000, retryAfterHandoffMs: 10,
    now: () => nowValue, setIntervalFn: () => 1, clearIntervalFn: () => {}
  });
  await c.start();
  assert.equal(gs.registered.size, 1);
  runtime = { hostPort: 45678, token: 't' };
  await c.tick();
  assert.equal(gs.registered.size, 1, 'failed handoff must restore fallback');
  runtime = null;
  gs.setHostOwns(false);
  nowValue += 100;
  await c.tick();
  assert.equal(gs.registered.size, 1);
  c.stop();
});

test('manager hotkey source wiring: globalShortcut import, activate/deactivate calls, pack file', () => {
  const main = readFileSync(new URL('../plugin/main.mjs', import.meta.url), 'utf8');
  const pack = readFileSync(new URL('../scripts/pack.mjs', import.meta.url), 'utf8');
  assert.match(main, /import \{ app, BrowserWindow, ipcMain, dialog, shell, webContents, globalShortcut, screen \} from 'electron';/);
  assert.match(main, /startManagerHotkeyFallback\(\);/);
  assert.match(main, /stopManagerHotkeyFallback\(\);/);
  assert.match(main, /createManagerHotkeyFallback\(\{/);
  assert.match(pack, /'manager-hotkey\.mjs'/);
});

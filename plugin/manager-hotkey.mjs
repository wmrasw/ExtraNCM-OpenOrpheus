// Manager hotkey fallback for Open Orpheus-only sessions.
// ExtraNCM host registers app.managerHotkey through its helper only while the host runs.
// If OO starts without a host, nothing listens; this module owns the same accelerator via
// Electron globalShortcut and opens the manager. Once a host is reachable, ownership is
// handed back by writing the same setting through the host (onConfigWrite -> applyGlobalHotkey).
import { readFileSync } from 'node:fs';

export const DEFAULT_MANAGER_HOTKEY = 'Ctrl+Alt+Shift+M';

export function readManagerHotkey(configFile) {
  try {
    const cfg = JSON.parse(readFileSync(configFile, 'utf8'));
    const value = cfg && typeof cfg === 'object' ? cfg['app.managerHotkey'] : '';
    const acc = typeof value === 'string' ? value.trim() : '';
    return acc || DEFAULT_MANAGER_HOTKEY;
  } catch (e) {
    return DEFAULT_MANAGER_HOTKEY;
  }
}

export function createManagerHotkeyFallback(options) {
  const opts = options || {};
  const gs = opts.globalShortcut;
  if (!gs || typeof gs.register !== 'function' || typeof gs.unregister !== 'function') throw new Error('globalShortcut unavailable');
  const getAccelerator = opts.getAccelerator;
  const getHostRuntime = opts.getHostRuntime;
  const openManager = opts.openManager;
  const handoff = opts.handoff;
  const log = typeof opts.log === 'function' ? opts.log : function () {};
  const intervalMs = Number(opts.intervalMs) > 0 ? Number(opts.intervalMs) : 5000;
  const retryAfterHandoffMs = Number(opts.retryAfterHandoffMs) >= 0 ? Number(opts.retryAfterHandoffMs) : 15000;
  const now = typeof opts.now === 'function' ? opts.now : Date.now;
  const setIntervalFn = opts.setIntervalFn || setInterval;
  const clearIntervalFn = opts.clearIntervalFn || clearInterval;

  let running = false;
  let timer = null;
  let owned = null;
  let busy = false;
  let lastStatus = '';
  let handoffUntil = 0;

  function emit(status, detail) {
    const info = detail || {};
    const key = status + '|' + String(info.accelerator || '') + '|' + String(info.reason || '');
    if (key === lastStatus) return;
    lastStatus = key;
    try { log('manager hotkey fallback: ' + status, info); } catch (e) {}
  }

  function arm(acc) {
    try { return gs.register(acc, onHotkey) === true; }
    catch (e) { emit('register-error', { accelerator: acc, reason: String((e && e.message) || e) }); return false; }
  }

  function disarm(acc) {
    try { gs.unregister(acc); } catch (e) {}
  }

  function onHotkey() {
    const acc = owned;
    if (!acc || !running) return;
    emit('triggered', { accelerator: acc });
    Promise.resolve().then(function () { return openManager(); }).then(function (res) {
      try { log('manager hotkey fallback open result', res || null); } catch (e) {}
      if (running) { try { Promise.resolve(tick()).catch(function () {}); } catch (e) {} }
    }).catch(function (e) {
      try { log('manager hotkey fallback open error', String((e && e.message) || e)); } catch (x) {}
    });
  }

  async function tick() {
    if (!running || busy) return;
    busy = true;
    try {
      let acc = '';
      try { acc = String(getAccelerator() || '').trim(); } catch (e) {}
      if (!acc) { emit('no-accelerator', {}); return; }
      if (owned && owned !== acc) {
        disarm(owned);
        emit('rebinding', { accelerator: acc, reason: owned });
        owned = null;
      }
      if (owned) {
        let host = null;
        try { host = await getHostRuntime(); } catch (e) {}
        if (!running) return;
        if (host) {
          disarm(owned);
          owned = null;
          let ok = false;
          try { ok = !!(await handoff(acc, host)); } catch (e) {}
          if (!running) return;
          if (ok) {
            handoffUntil = now() + retryAfterHandoffMs;
            emit('handed-off', { accelerator: acc });
          } else {
            emit('handoff-failed', { accelerator: acc });
            if (arm(acc)) { owned = acc; emit('armed', { accelerator: acc }); }
          }
        }
        return;
      }
      if (handoffUntil && now() < handoffUntil) return;
      let host = null;
      try { host = await getHostRuntime(); } catch (e) {}
      if (!running) return;
      if (host) { emit('host-active', { accelerator: acc }); return; }
      if (arm(acc)) { owned = acc; emit('armed', { accelerator: acc }); }
      else emit('unavailable', { accelerator: acc });
    } catch (e) {
      emit('error', { reason: String((e && e.message) || e) });
    } finally {
      busy = false;
    }
  }

  return {
    start: function () {
      if (running) return Promise.resolve();
      running = true;
      lastStatus = '';
      timer = setIntervalFn(function () { Promise.resolve(tick()).catch(function () {}); }, intervalMs);
      if (timer && typeof timer.unref === 'function') timer.unref();
      return tick();
    },
    stop: function () {
      running = false;
      if (timer) { try { clearIntervalFn(timer); } catch (e) {} timer = null; }
      if (owned) { disarm(owned); owned = null; }
      lastStatus = '';
    },
    tick: tick,
    state: function () { return { running: running, owned: owned, status: lastStatus ? lastStatus.split('|')[0] : '', handoffUntil: handoffUntil }; }
  };
}

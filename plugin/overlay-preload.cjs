// Sandboxed preload for v2 custom overlay pages. Exposes only a data listener.
const { contextBridge, ipcRenderer } = require('electron');

const listeners = new Set();
let pending = null;
let hasPending = false;

ipcRenderer.on('extrancm-overlay:data', (_event, data) => {
  pending = data;
  hasPending = true;
  for (const fn of Array.from(listeners)) {
    hasPending = false;
    try { fn(data); } catch (e) { try { console.error('extrancm overlay onData error', e); } catch (e2) {} }
  }
});

contextBridge.exposeInMainWorld('extrancmOverlay', {
  onData: function (fn) {
    if (typeof fn !== 'function') return function () {};
    listeners.add(fn);
    if (hasPending) { const d = pending; hasPending = false; try { fn(d); } catch (e) {} }
    return function () { listeners.delete(fn); };
  },
  ready: function () { try { ipcRenderer.send('extrancm-overlay:ready'); } catch (e) {} },
  postMessage: function (payload) {
    try { var text = JSON.stringify(payload === undefined ? null : payload); ipcRenderer.send('extrancm-overlay:message', text); return true; } catch (e) { return false; }
  },
  close: function () {
    try { ipcRenderer.send('extrancm-overlay:close-request'); return true; } catch (e) { return false; }
  }
});

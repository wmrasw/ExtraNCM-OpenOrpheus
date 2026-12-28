// v2 custom overlay page window (Electron BrowserWindow, OO-side).
// The same high-level API is proposed to be implemented by the main helper via WebView2.
const MAX_TEXT=2048;
const DEFAULT_WIDTH=480, DEFAULT_HEIGHT=140;
const MIN_WIDTH=120, MIN_HEIGHT=60, MAX_WIDTH=4096, MAX_HEIGHT=4096;

function num(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}
function clamp(value, lo, hi) { return Math.max(lo, Math.min(hi, value)); }
function parseOpacity(value, fallback) { return value == null ? fallback : clamp(num(value, fallback), 0.05, 1); }

export function normalizeOverlayBounds(input, previous, screen) {
  const raw = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const prev = previous && typeof previous === 'object' ? previous : {};
  let area = null;
  try {
    area = screen.getPrimaryDisplay().workArea;
    if (raw.x != null || raw.y != null) {
      const display = screen.getDisplayNearestPoint({ x: num(raw.x, prev.x || 0), y: num(raw.y, prev.y || 0) });
      if (display && display.workArea) area = display.workArea;
    }
  } catch (e) { area = null; }
  if (!area) area = { x: 0, y: 0, width: 1920, height: 1080 };
  const width = Math.round(clamp(num(raw.width, num(prev.width, DEFAULT_WIDTH)), MIN_WIDTH, Math.min(MAX_WIDTH, area.width)));
  const height = Math.round(clamp(num(raw.height, num(prev.height, DEFAULT_HEIGHT)), MIN_HEIGHT, Math.min(MAX_HEIGHT, area.height)));
  let x = raw.x == null ? (prev.x == null ? area.x + Math.round((area.width - width) / 2) : num(prev.x, area.x)) : num(raw.x, area.x);
  let y = raw.y == null ? (prev.y == null ? area.y + area.height - height - 60 : num(prev.y, area.y)) : num(raw.y, area.y);
  x = Math.round(clamp(x, area.x, area.x + Math.max(0, area.width - width)));
  y = Math.round(clamp(y, area.y, area.y + Math.max(0, area.height - height)));
  return { x, y, width, height };
}

export function overlayTextPageUrl() {
  const html = '<!doctype html><html><head><meta charset="utf-8"><style>' +
    'html,body{margin:0;width:100%;height:100%;background:transparent;overflow:hidden}' +
    '#panel{box-sizing:border-box;width:100%;height:100%;display:flex;align-items:center;justify-content:center;padding:0 24px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;background:#18181c;color:#fff;font-family:"Microsoft YaHei UI","Segoe UI",sans-serif;font-size:22px;font-weight:700}' +
    '</style></head><body><div id="panel"></div><script>' +
    '(function(){var p=document.getElementById("panel");function render(d){if(!d)return;if(d.text!=null)p.textContent=String(d.text);if(d.fontSize)p.style.fontSize=Math.max(8,Math.min(72,Number(d.fontSize)))+"px";}' +
    'if(window.extrancmOverlay&&typeof window.extrancmOverlay.onData==="function")window.extrancmOverlay.onData(render);else window.addEventListener("extrancm-overlay-data",function(e){render(e.detail);});' +
    '})();</script></body></html>';
  return 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
}

export function createV2OverlayService(options = {}) {
  const BrowserWindow = options.BrowserWindow;
  const screen = options.screen;
  const preloadPath = options.preloadPath;
  const log = typeof options.log === 'function' ? options.log : () => {};
  const onMessage = typeof options.onMessage === 'function' ? options.onMessage : null;
  const onLifecycle = typeof options.onLifecycle === 'function' ? options.onLifecycle : null;
  if (!BrowserWindow || !screen) throw new Error('overlay service requires BrowserWindow and screen');
  const MAX_PAGE_WINDOWS = 4;
  let windows = new Map();
  let seq = 0;

  function liveWindows() { return Array.from(windows.values()).filter((w) => w.win && !w.win.isDestroyed()); }
  function ownedWindows(slug) { const safe = String(slug || ''); return liveWindows().filter((w) => w.slug === safe); }
  function pageCount(slug) { return ownedWindows(slug).filter((w) => w.kind === 'page').length; }
  function snapshotOf(cur, extra) {
    if (!cur || !cur.win || cur.win.isDestroyed()) return Object.assign({ ok: true, open: false, visible: false }, extra || {});
    let b = cur.bounds;
    try { b = cur.win.getBounds(); } catch (e) {}
    return Object.assign({ ok: true, open: true, id: cur.id, windowId: cur.id, page: cur.kind === 'page' ? cur.page : '', kind: cur.kind, visible: cur.win.isVisible(), x: b.x, y: b.y, width: b.width, height: b.height, opacity: cur.opacity, clickThrough: cur.clickThrough, hwnd: hwndOf(cur.win), windowCount: ownedWindows(cur.slug).length }, extra || {});
  }
  function snapshot(extra) {
    const list = liveWindows();
    if (!list.length) return Object.assign({ ok: true, open: false, visible: false }, extra || {});
    if (list.length === 1) return snapshotOf(list[0], extra);
    return Object.assign({ ok: true, open: true, windowCount: list.length }, extra || {});
  }
  function hwndOf(win) {
    try {
      const buf = win.getNativeWindowHandle();
      if (!buf || !buf.length) return null;
      return buf.length >= 8 ? Number(buf.readBigUInt64LE(0)) : buf.readUInt32LE(0);
    } catch (e) { return null; }
  }
  function ensureOwnerAvailable(slug) {
    const safe = String(slug || '');
    for (const w of liveWindows()) if (w.slug !== safe) throw new Error('helper.overlay 正被插件 ' + w.slug + ' 占用；请等待其关闭');
  }
  function resolveWindow(slug, id, kind) {
    const safe = String(slug || '');
    const list = ownedWindows(safe).filter((w) => !kind || w.kind === kind);
    if (id != null && String(id) !== '') {
      const cur = windows.get(String(id));
      if (!cur || !cur.win || cur.win.isDestroyed()) throw new Error('overlay 窗口不存在或已关闭: ' + String(id));
      if (cur.slug !== safe) throw new Error('helper.overlay 正被插件 ' + cur.slug + ' 占用');
      if (kind && cur.kind !== kind) throw new Error('overlay 类型不匹配');
      return cur;
    }
    if (!list.length) throw new Error('没有已打开的 overlay');
    if (list.length > 1) throw new Error('有 ' + list.length + ' 个 overlay 窗口，请使用 handle（id）指定窗口');
    return list[0];
  }
  function sendData(cur, data) {
    if (!cur || !cur.win || cur.win.isDestroyed()) return;
    try { cur.win.webContents.send('extrancm-overlay:data', data == null ? null : data); } catch (e) { log('overlay data send error', String(e && e.message || e)); }
  }
  function emitLifecycle(cur, event, data) {
    try { if (onLifecycle) onLifecycle(cur.slug, cur.id, event, data || {}); } catch (e) { log('v2 overlay lifecycle error', String(e && e.message || e)); }
  }
  function attachWindow(win, cur) {
    windows.set(cur.id, cur);
    win.on('closed', () => {
      if (windows.get(cur.id) === cur) windows.delete(cur.id);
      const remaining = ownedWindows(cur.slug).length;
      emitLifecycle(cur, 'closed', { reason: cur.closeReason || 'host', remaining: remaining });
    });
    try { win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); } catch (e) {}
    try { win.webContents.on('will-navigate', (event, url) => { if (cur.kind === 'page' && url !== cur.pageUrl) event.preventDefault(); }); } catch (e) {}
    try { win.webContents.on('render-process-gone', () => {
      emitLifecycle(cur, 'error', { message: 'render-process-gone', windowId: cur.id });
      cur.closeReason = 'crashed';
      try { win.destroy(); } catch (e) {}
    }); } catch (e) {}
    try {
      win.webContents.on('ipc-message', (event, channel, ...args) => {
        if (windows.get(cur.id) !== cur) return;
        if (channel === 'extrancm-overlay:ready') {
          if (!cur.ready) { cur.ready = true; emitLifecycle(cur, 'ready', {}); }
          return;
        }
        if (channel === 'extrancm-overlay:close-request') { setImmediate(() => { try { close(cur.slug, cur.id, 'page'); } catch (e) { log('v2 overlay page close error', String(e && e.message || e)); } }); return; }
        if (channel !== 'extrancm-overlay:message') return;
        let data = null;
        try { data = JSON.parse(String(args[0] == null ? 'null' : args[0])); } catch (e) { return; }
        try { if (onMessage) onMessage(cur.slug, cur.id, data); } catch (e) { log('v2 overlay message handler error', String(e && e.message || e)); }
      });
    } catch (e) {}
  }

  async function create(slug, url, kind, page, rawOptions, initialData) {
    const raw = rawOptions && typeof rawOptions === 'object' && !Array.isArray(rawOptions) ? rawOptions : {};
    const bounds = normalizeOverlayBounds(raw, null, screen);
    const opacity = parseOpacity(raw.opacity, kind === 'text' ? 0.88 : 1);
    const clickThrough = raw.clickThrough === true;
    const id = 'w' + (++seq);
    const win = new BrowserWindow({
      x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height,
      minWidth: MIN_WIDTH, minHeight: MIN_HEIGHT, frame: false, transparent: true, hasShadow: false,
      skipTaskbar: true, alwaysOnTop: true, show: false, resizable: true, maximizable: false, minimizable: false,
      fullscreenable: false, backgroundColor: '#00000000',
      webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, preload: preloadPath, backgroundThrottling: false }
    });
    try { win.setBounds(bounds); } catch (e) {} // Windows frameless can add 1–2px on first construction; normalize content=requested DIP
    const cur = { id, slug, win, kind, page, opacity, clickThrough, bounds, lastData: null, closeReason: null, ready: false, pageUrl: url };
    attachWindow(win, cur);
    try { win.setAlwaysOnTop(true, 'screen-saver'); } catch (e) {}
    try { win.setOpacity(opacity); } catch (e) {}
    if (clickThrough) { try { win.setIgnoreMouseEvents(true, { forward: true }); } catch (e) {} }
    try {
      await win.loadURL(url);
    } catch (e) {
      try { win.destroy(); } catch (e2) {}
      throw new Error('overlay 页面加载失败: ' + String(e && e.message || e));
    }
    if (!windows.has(cur.id) || win.isDestroyed()) throw new Error('overlay 窗口已关闭');
    try { win.showInactive(); } catch (e) { try { win.show(); } catch (e2) {} }
    if (initialData != null) { cur.lastData = initialData; sendData(cur, initialData); }
    log('v2 overlay opened', { slug, id, kind, page: cur.page || '', width: bounds.width, height: bounds.height, opacity, clickThrough });
    return snapshotOf(cur);
  }

  async function showPage(slug, url, page, options) {
    const safe = String(slug || '');
    ensureOwnerAvailable(safe);
    if (ownedWindows(safe).some((w) => w.kind === 'text')) throw new Error('文本 overlay 已打开；请先 close()');
    if (pageCount(safe) >= MAX_PAGE_WINDOWS) throw new Error('每个插件最多同时打开 ' + MAX_PAGE_WINDOWS + ' 个 page overlay 窗口');
    const opts = options && typeof options === 'object' ? options : {};
    const data = Object.prototype.hasOwnProperty.call(opts, 'data') ? opts.data : null;
    const info = await create(safe, url, 'page', String(page || ''), opts, data);
    return Object.assign(info, { page: String(page || ''), kind: 'page' });
  }

  async function showText(slug, text, options) {
    const opts = options && typeof options === 'object' ? options : {};
    const safe = String(slug || '');
    ensureOwnerAvailable(safe);
    const lw = ownedWindows(safe).find((w) => w.kind === 'text');
    if (lw) return updateText(safe, text, opts);
    if (ownedWindows(safe).length) throw new Error('页面 overlay 已打开；请先 close()');
    const payload = { text: String(text == null ? '' : text).slice(0, MAX_TEXT), fontSize: num(opts.fontSize, 22) };
    const info = await create(safe, overlayTextPageUrl(), 'text', '', opts, payload);
    const cur = windows.get(info.id);
    if (cur) { cur.text = payload.text; cur.fontSize = payload.fontSize; }
    return info;
  }

  function updateText(slug, text, options) {
    const cur = resolveWindow(slug, null, 'text'); const opts = options && typeof options === 'object' ? options : {};
    if (text != null) cur.text = String(text).slice(0, MAX_TEXT);
    if (opts.fontSize != null) cur.fontSize = num(opts.fontSize, 22);
    applyLayoutOptions(cur, opts);
    sendData(cur, { text: cur.text == null ? '' : cur.text, fontSize: cur.fontSize == null ? 22 : cur.fontSize });
    return snapshotOf(cur);
  }
  function updatePage(slug, data, id) {
    const cur = resolveWindow(slug, id, 'page');
    if (data !== undefined) cur.lastData = data;
    if (data !== undefined) sendData(cur, data);
    return snapshotOf(cur);
  }
  function applyLayoutOptions(cur, raw) {
    if (!cur || !cur.win || cur.win.isDestroyed()) return;
    const r = raw && typeof raw === 'object' ? raw : {};
    if (r.x != null || r.y != null || r.width != null || r.height != null) setBounds(cur.slug, r, cur.id);
    if (r.opacity != null) setOpacity(cur.slug, r.opacity, cur.id);
    if (r.clickThrough != null) setClickThrough(cur.slug, r.clickThrough === true, cur.id);
  }
  function setBounds(slug, input, id) {
    const cur = resolveWindow(slug, id);
    // Use the last requested DIP bounds for partial setBounds; win.getBounds() can drift by 1-2px
    // per move on Windows 150% scaling and would make repeated x/y-only moves grow the window.
    const prev = cur.bounds && Number.isFinite(Number(cur.bounds.width)) ? cur.bounds : cur.win.getBounds();
    const b = normalizeOverlayBounds(input, prev, screen); cur.win.setBounds(b); cur.bounds = b; return snapshotOf(cur);
  }
  function setOpacity(slug, value, id) {
    const cur = resolveWindow(slug, id); const op = parseOpacity(value, cur.opacity); cur.opacity = op; cur.win.setOpacity(op); return snapshotOf(cur);
  }
  function setClickThrough(slug, enabled, id) {
    const cur = resolveWindow(slug, id); cur.clickThrough = enabled === true; cur.win.setIgnoreMouseEvents(cur.clickThrough, cur.clickThrough ? { forward: true } : undefined); return snapshotOf(cur);
  }
  function targets(slug, id) { if (id != null && String(id) !== '') return [resolveWindow(slug, id)]; const list = ownedWindows(slug); if (!list.length) throw new Error('没有已打开的 overlay'); return list; }
  function hide(slug, id) { const list = targets(slug, id); for (const cur of list) cur.win.hide(); return list.length === 1 ? snapshotOf(list[0], { hidden: true }) : Object.assign(snapshot(), { hidden: true }); }
  function show(slug, id) { const list = targets(slug, id); for (const cur of list) { try { cur.win.showInactive(); } catch (e) { cur.win.show(); } } return list.length === 1 ? snapshotOf(list[0]) : snapshot(); }
  function close(slug, id, reason) {
    const list = targets(slug, id);
    for (const cur of list) { cur.closeReason = reason || 'plugin'; try { cur.win.destroy(); } catch (e) {} }
    return { ok: true, closed: true, closedCount: list.length };
  }
  function stopSlug(slug, reason) { const s = String(slug || ''); const list = ownedWindows(s); if (!list.length) return false; for (const cur of list) { cur.closeReason = reason || 'host'; try { cur.win.destroy(); } catch (e) {} } return true; }
  function stopAll(reason) { const list = liveWindows(); if (!list.length) return false; for (const cur of list) { cur.closeReason = reason || 'host'; try { cur.win.destroy(); } catch (e) {} } return true; }
  function state() { return snapshot(); }
  return { showPage, showText, updateText, updatePage, setBounds, setOpacity, setClickThrough, hide, show, close, stopSlug, stopAll, state };
}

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
  let current = null;

  function ensureNoWindow() {
    if (current && current.win && !current.win.isDestroyed()) throw new Error('helper.overlay 已在打开状态（' + current.slug + '）；请先 close()');
    current = null;
  }
  function ensureOwned(slug) {
    const safe = String(slug || '');
    if (!current || !current.win || current.win.isDestroyed()) throw new Error('没有已打开的 overlay');
    if (current.slug !== safe) throw new Error('helper.overlay 正被插件 ' + current.slug + ' 占用');
    return current;
  }
  function snapshot(extra) {
    if (!current || !current.win || current.win.isDestroyed()) return Object.assign({ ok: true, open: false, visible: false }, extra || {});
    let b = current.bounds;
    try { b = current.win.getBounds(); } catch (e) {}
    return Object.assign({ ok: true, open: true, page: current.kind === 'page' ? current.page : '', kind: current.kind, visible: current.win.isVisible(), x: b.x, y: b.y, width: b.width, height: b.height, opacity: current.opacity, clickThrough: current.clickThrough, hwnd: hwndOf(current.win) }, extra || {});
  }
  function hwndOf(win) {
    try {
      const buf = win.getNativeWindowHandle();
      if (!buf || !buf.length) return null;
      return buf.length >= 8 ? Number(buf.readBigUInt64LE(0)) : buf.readUInt32LE(0);
    } catch (e) { return null; }
  }
  function sendData(data) {
    if (!current || !current.win || current.win.isDestroyed()) return;
    try { current.win.webContents.send('extrancm-overlay:data', data == null ? null : data); } catch (e) { log('overlay data send error', String(e && e.message || e)); }
  }
  function attachWindow(win, slug, kind, page) {
    current = { slug, win, kind, page, opacity: 1, clickThrough: false, bounds: win.getBounds(), lastData: null, closeReason: null, ready: false };
    win.on('closed', () => {
      if (current && current.win === win) { const ended = current; current = null; try { if (onLifecycle) onLifecycle(ended.slug, 'closed', { reason: ended.closeReason || 'host' }); } catch (e) { log('v2 overlay lifecycle closed error', String(e && e.message || e)); } }
    });
    try { win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); } catch (e) {}
    try { win.webContents.on('will-navigate', (event, url) => { if (current && current.win === win && kind === 'page' && url !== current.pageUrl) event.preventDefault(); }); } catch (e) {}
    try { win.webContents.on('render-process-gone', () => {
      try { if (onLifecycle) onLifecycle(slug, 'error', { message: 'render-process-gone' }); } catch (e) {}
      if (current && current.win === win) current.closeReason = 'crashed';
      try { win.destroy(); } catch (e) {}
    }); } catch (e) {}
    try {
      win.webContents.on('ipc-message', (event, channel, ...args) => {
        if (!current || current.win !== win) return;
        if (channel === 'extrancm-overlay:ready') {
          if (!current.ready) { current.ready = true; try { if (onLifecycle) onLifecycle(slug, 'ready', {}); } catch (e) { log('v2 overlay lifecycle ready error', String(e && e.message || e)); } }
          return;
        }
        if (channel === 'extrancm-overlay:close-request') { setImmediate(() => { try { close(slug, 'page'); } catch (e) { log('v2 overlay page close error', String(e && e.message || e)); } }); return; }
        if (channel !== 'extrancm-overlay:message') return;
        let data = null;
        try { data = JSON.parse(String(args[0] == null ? 'null' : args[0])); } catch (e) { return; }
        try { if (onMessage) onMessage(slug, data); } catch (e) { log('v2 overlay message handler error', String(e && e.message || e)); }
      });
    } catch (e) {}
  }

  async function create(slug, url, kind, page, rawOptions, initialData) {
    ensureNoWindow();
    const raw = rawOptions && typeof rawOptions === 'object' && !Array.isArray(rawOptions) ? rawOptions : {};
    const bounds = normalizeOverlayBounds(raw, null, screen);
    const opacity = parseOpacity(raw.opacity, kind === 'text' ? 0.88 : 1);
    const clickThrough = raw.clickThrough === true;
    const win = new BrowserWindow({
      x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height,
      minWidth: MIN_WIDTH, minHeight: MIN_HEIGHT, frame: false, transparent: true, hasShadow: false,
      skipTaskbar: true, alwaysOnTop: true, show: false, resizable: true, maximizable: false, minimizable: false,
      fullscreenable: false, backgroundColor: '#00000000',
      webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, preload: preloadPath, backgroundThrottling: false }
    });
    try { win.setBounds(bounds); } catch (e) {} // Windows frameless can add 1–2px on first construction; normalize content=requested DIP
    attachWindow(win, slug, kind, page);
    current.pageUrl = url; current.opacity = opacity; current.clickThrough = clickThrough; current.bounds = bounds;
    try { win.setAlwaysOnTop(true, 'screen-saver'); } catch (e) {}
    try { win.setOpacity(opacity); } catch (e) {}
    if (clickThrough) { try { win.setIgnoreMouseEvents(true, { forward: true }); } catch (e) {} }
    try {
      await win.loadURL(url);
    } catch (e) {
      try { win.destroy(); } catch (e2) {}
      if (current && current.win === win) current = null;
      throw new Error('overlay 页面加载失败: ' + String(e && e.message || e));
    }
    if (!current || current.win !== win || win.isDestroyed()) throw new Error('overlay 窗口已关闭');
    try { win.showInactive(); } catch (e) { try { win.show(); } catch (e2) {} }
    if (initialData != null) { current.lastData = initialData; sendData(initialData); }
    log('v2 overlay opened', { slug, kind, page: current.page || '', width: bounds.width, height: bounds.height, opacity, clickThrough });
    return snapshot();
  }

  async function showPage(slug, url, page, options) {
    const opts = options && typeof options === 'object' ? options : {};
    if (current && current.win && !current.win.isDestroyed() && current.kind === 'text' && current.slug === String(slug || '')) throw new Error('文本 overlay 已打开；请先 close()');
    const data = Object.prototype.hasOwnProperty.call(opts, 'data') ? opts.data : null;
    const info = await create(slug, url, 'page', String(page || ''), opts, data);
    return Object.assign(info, { page: String(page || ''), kind: 'page' });
  }

  async function showText(slug, text, options) {
    const opts = options && typeof options === 'object' ? options : {};
    const safe = String(slug || '');
    if (current && current.win && !current.win.isDestroyed()) {
      if (current.kind === 'text' && current.slug === safe) return updateText(safe, text, opts);
      throw new Error('helper.overlay 正被插件 ' + (current.slug || 'other') + ' 占用；请先 close()');
    }
    const payload = { text: String(text == null ? '' : text).slice(0, MAX_TEXT), fontSize: num(opts.fontSize, 22) };
    const info = await create(safe, overlayTextPageUrl(), 'text', '', opts, payload);
    current.text = payload.text;
    if (opts.fontSize != null) current.fontSize = payload.fontSize;
    return info;
  }

  function requireCurrent(slug) { return ensureOwned(slug); }
  function updateText(slug, text, options) {
    const cur = requireCurrent(slug); if (cur.kind !== 'text') throw new Error('当前不是文本 overlay；页面 overlay 请使用 update(data)');
    const opts = options && typeof options === 'object' ? options : {};
    if (text != null) cur.text = String(text).slice(0, MAX_TEXT);
    if (opts.fontSize != null) cur.fontSize = num(opts.fontSize, 22);
    applyLayoutOptions(cur, opts);
    sendData({ text: cur.text == null ? '' : cur.text, fontSize: cur.fontSize == null ? 22 : cur.fontSize });
    return snapshot();
  }
  function updatePage(slug, data) {
    const cur = requireCurrent(slug); if (cur.kind !== 'page') throw new Error('当前不是页面 overlay；文本 overlay 请使用 update(text)');
    if (data !== undefined) cur.lastData = data;
    if (data !== undefined) sendData(data);
    return Object.assign(snapshot(), { ok: true });
  }
  function applyLayoutOptions(cur, raw) {
    if (!cur || !cur.win || cur.win.isDestroyed()) return;
    const r = raw && typeof raw === 'object' ? raw : {};
    if (r.x != null || r.y != null || r.width != null || r.height != null) setBounds(cur.slug, r);
    if (r.opacity != null) setOpacity(cur.slug, r.opacity);
    if (r.clickThrough != null) setClickThrough(cur.slug, r.clickThrough === true);
  }
  function setBounds(slug, input) {
    const cur = requireCurrent(slug); const b = normalizeOverlayBounds(input, cur.win.getBounds(), screen); cur.win.setBounds(b); cur.bounds = b; return snapshot();
  }
  function setOpacity(slug, value) {
    const cur = requireCurrent(slug); const op = parseOpacity(value, cur.opacity); cur.opacity = op; cur.win.setOpacity(op); return snapshot();
  }
  function setClickThrough(slug, enabled) {
    const cur = requireCurrent(slug); cur.clickThrough = enabled === true; cur.win.setIgnoreMouseEvents(cur.clickThrough, cur.clickThrough ? { forward: true } : undefined); return snapshot();
  }
  function hide(slug) { const cur = requireCurrent(slug); cur.win.hide(); return snapshot({ hidden: true }); }
  function show(slug) { const cur = requireCurrent(slug); try { cur.win.showInactive(); } catch (e) { cur.win.show(); } return snapshot(); }
  function close(slug, reason) { const cur = requireCurrent(slug); cur.closeReason = reason || 'plugin'; try { cur.win.destroy(); } catch (e) {} if (current === cur) current = null; return { ok: true, closed: true }; }
  function stopSlug(slug, reason) { const s = String(slug || ''); if (!current || current.slug !== s) return false; current.closeReason = reason || 'host'; try { current.win.destroy(); } catch (e) {} current = null; return true; }
  function stopAll(reason) { if (!current) return false; current.closeReason = reason || 'host'; try { current.win.destroy(); } catch (e) {} current = null; return true; }
  function state() { return snapshot(); }
  return { showPage, showText, updateText, updatePage, setBounds, setOpacity, setClickThrough, hide, show, close, stopSlug, stopAll, state };
}

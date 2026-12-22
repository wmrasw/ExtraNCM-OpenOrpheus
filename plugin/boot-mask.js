// OO main-page bootstrap mask. Executed before page scripts via Page.addScriptToEvaluateOnNewDocument
// (and idempotently before bootstrap when startup-hijack is not active). Never used on extra pages.
(function () {
  'use strict';
  try {
    if (window.__OO_BOOT_MASK__) { window.__OO_BOOT_MASK__.show(); return; }
    var DEFAULT_TEXT = '正在加载插件…';
    var state = { mask: null, label: null, bg: null, text: DEFAULT_TEXT, shownAt: 0, hiddenAt: 0, hideReason: '', history: [], observer: null, safetyTimer: null, fadeTimer: null };
    function settings() { try { var s = window.__OO_BOOT_MASK_SETTINGS__; return s && typeof s === 'object' ? s : {}; } catch (e) { return {}; } }

    function textNow() { try { return String(state.text || DEFAULT_TEXT); } catch (e) { return DEFAULT_TEXT; } }
    function ensureStyle() {
      if (state.bg) return;
      try {
        var bg = document.createElement('style');
        bg.id = '__oo_boot_bg__';
        bg.textContent = 'html,body{background:' + String(settings().backgroundColor || '#17181b') + ' !important}';
        (document.head || document.documentElement).appendChild(bg);
        state.bg = bg;
      } catch (e) {}
    }
    function create() {
      if (state.mask) return;
      try {
        if (!document.documentElement) {
          if (!state.observer && typeof MutationObserver !== 'undefined') {
            state.observer = new MutationObserver(function () {
              if (document.documentElement) { try { state.observer.disconnect(); } catch (e) {} state.observer = null; create(); }
            });
            state.observer.observe(document, { childList: true, subtree: true });
          }
          return;
        }
        ensureStyle();
        var opts = settings();
        var background = String(opts.backgroundColor || '#17181b');
        var textColor = String(opts.textColor || '#cfd2d6');
        var spinnerColor = String(opts.spinnerColor || '#1db954');
        var mask = document.createElement('div');
        mask.id = '__oo_boot_mask__';
        mask.style.cssText = 'position:fixed;inset:0;overflow:hidden;z-index:2147483647;background:' + background + ';display:flex;align-items:center;justify-content:center;flex-direction:column;gap:14px;color:' + textColor + ';font:13px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Microsoft YaHei,sans-serif;pointer-events:auto;opacity:1;transition:opacity .22s ease;';
        if (opts.backgroundImage) { try { var bgLayer = document.createElement('div'); bgLayer.id = '__oo_boot_mask_bg__'; bgLayer.style.cssText = 'position:absolute;inset:0;background-image:url("' + String(opts.backgroundImage).replace(/["\\\r\n]/g, '') + '");background-size:cover;background-position:center;pointer-events:none;z-index:0;'; if (opts.backgroundBlur) { bgLayer.style.filter = 'blur(14px)'; bgLayer.style.transform = 'scale(1.08)'; } mask.appendChild(bgLayer); } catch (e) {} }
        if (opts.backgroundImage && opts.backgroundDim) { try { var dimLayer = document.createElement('div'); dimLayer.id = '__oo_boot_mask_dim__'; dimLayer.style.cssText = 'position:absolute;inset:0;background:rgba(0,0,0,0.35);pointer-events:none;z-index:0;'; mask.appendChild(dimLayer); } catch (e) {} }
        if (opts.fontFamily) { try { mask.style.fontFamily = String(opts.fontFamily); } catch (e) {} }
        var scaleRaw = Number(opts.scalePercent);
        var scale = isFinite(scaleRaw) && scaleRaw > 0 ? Math.min(2, Math.max(0.5, scaleRaw / 100)) : 1;
        if (opts.position === 'bottom-right') { try { mask.style.justifyContent = 'flex-end'; mask.style.alignItems = 'flex-end'; mask.style.padding = '0 28px 26px'; mask.style.boxSizing = 'border-box'; mask.style.textAlign = 'right'; } catch (e) {} }
        try { mask.style.fontSize = (13 * scale) + 'px'; } catch (e) {}
        var spinner = null;
        if (opts.showSpinner !== false) {
          if (opts.spinnerImage) {
            spinner = document.createElement('img'); spinner.alt = ''; spinner.src = String(opts.spinnerImage); spinner.style.cssText = 'width:' + Math.round(42 * scale) + 'px;height:' + Math.round(42 * scale) + 'px;object-fit:contain;display:block;';
          } else {
            spinner = document.createElement('div');
            spinner.style.cssText = 'width:' + Math.round(28 * scale) + 'px;height:' + Math.round(28 * scale) + 'px;border:3px solid #2c2d33;border-top-color:' + spinnerColor + ';border-radius:50%;animation:__oo_boot_spin .9s linear infinite';
          }
        }
        var style = document.createElement('style');
        style.textContent = '@keyframes __oo_boot_spin{to{transform:rotate(360deg)}}';
        var label = document.createElement('div');
        label.textContent = textNow();
        try {
          var content = document.createElement('div'); content.id = '__oo_boot_mask_content__';
          content.style.cssText = 'display:flex;align-items:center;position:relative;z-index:1;gap:' + ((opts.position === 'bottom-right' ? 10 : 14) * scale) + 'px;flex-direction:' + (opts.position === 'bottom-right' ? 'row-reverse' : 'column') + ';';
          if (spinner) content.appendChild(spinner);
          content.appendChild(label);
          mask.appendChild(style);
          mask.appendChild(content);
        } catch (e) {}
        document.documentElement.appendChild(mask);
        state.mask = mask; state.label = label;
        if (!state.shownAt) state.shownAt = Date.now();
        state.hiddenAt = 0; state.hideReason = '';
        state.safetyTimer = setTimeout(function () { hide('timeout'); }, 20000);
      } catch (e) { try { window.__OO_BOOT_MASK_ERROR__ = String(e && e.stack || e); } catch (e2) {} }
    }
    function show() {
      if (settings().enabled === false) return;
      state.hiddenAt = 0; state.hideReason = '';
      create();
      if (state.mask) { try { state.mask.style.display = 'flex'; state.mask.style.opacity = '1'; } catch (e) {} }
    }
    function setLabel(text) {
      state.text = String(text || DEFAULT_TEXT);
      try { state.history.push({ text: state.text, at: Date.now() }); if (state.history.length > 50) state.history.shift(); } catch (e) {}
      try { if (state.label) state.label.textContent = state.text; } catch (e) {}
    }
    function progress(loaded, total) {
      var n = Number(loaded), t = Number(total);
      setLabel(t > 0 ? '正在加载插件 ' + (isFinite(n) ? Math.max(0, Math.min(t, n)) : 0) + '/' + t + '…' : DEFAULT_TEXT);
    }
    function hide(reason) {
      if (!state.mask) return;
      if (state.hiddenAt) return;
      state.hiddenAt = Date.now(); state.hideReason = String(reason || 'done');
      if (state.safetyTimer) { clearTimeout(state.safetyTimer); state.safetyTimer = null; }
      try { state.mask.style.opacity = '0'; } catch (e) {}
      state.fadeTimer = setTimeout(function () {
        try { if (state.mask && state.mask.parentNode) state.mask.parentNode.removeChild(state.mask); } catch (e) {}
        try { if (state.bg && state.bg.parentNode) state.bg.parentNode.removeChild(state.bg); } catch (e) {}
        state.mask = null; state.label = null; state.bg = null;
      }, 260);
    }
    function getState() { return { visible: !!(state.mask && !state.hiddenAt), created: !!state.mask, label: textNow(), shownAt: state.shownAt || 0, hiddenAt: state.hiddenAt || 0, hideReason: state.hideReason || '', history: state.history.slice(-20) }; }
    window.__OO_BOOT_MASK__ = { show: show, setLabel: setLabel, progress: progress, hide: hide, getState: getState };
    show();
  } catch (e) { try { window.__OO_BOOT_MASK_ERROR__ = String(e && e.stack || e); } catch (e2) {} }
})();

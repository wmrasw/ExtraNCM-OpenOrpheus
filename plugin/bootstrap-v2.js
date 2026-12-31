// Open Orpheus v2 page bootstrap (M1).
// Runs after the existing v1 bootstrap (same page, same plugin). v1 globals and result files stay untouched.
(async function () {
  'use strict';
  try { if (window.top !== window) return JSON.stringify({ skipped: 'not-top' }); } catch (e) { return JSON.stringify({ skipped: 'not-top' }); }

  var input = window.__EXTRANCM_V2_INPUT__ || { plugins: [] };
  try { delete window.__EXTRANCM_V2_INPUT__; } catch (e) { try { window.__EXTRANCM_V2_INPUT__ = undefined; } catch (e2) {} }
  var state = window.__bnmCompatV2;
  if (!state || state.__inputEpoch !== input.epoch) state = window.__bnmCompatV2 = { loadedPlugins: {}, records: {}, __inputEpoch: input.epoch };
  var DISABLED_KEY = 'bnm-compat.disabledPlugins.v2';
  var THEME_ORDER_KEY = 'bnm-compat.themeEnableOrder';
  var CONFIG_PREFIX = 'config.betterncm.';
  var STORAGE_PREFIX = 'storage.betterncm.';
  var pluginInputs = Array.isArray(input.plugins) ? input.plugins : [];
  var bootInfo = window.__EXTRANCM_V2_BOOT__ || null;
  try { delete window.__EXTRANCM_V2_BOOT__; } catch (e) { try { window.__EXTRANCM_V2_BOOT__ = undefined; } catch (e2) {} }
  function bootMaskProgress(done) {
    try {
      if (!bootInfo || typeof bootInfo !== 'object') return;
      var base = Number(bootInfo.base) || 0, total = Number(bootInfo.total) || 0;
      if (total <= 0) return;
      var mask = window.__OO_BOOT_MASK__;
      if (mask && typeof mask.progress === 'function') mask.progress(Math.min(total, base + done), total);
    } catch (e) {}
  }
  var audioService = null;
  // One audio capture manager per page: FFT/PCM subscriptions from all plugins share it.
  function getAudioService() {
    if (audioService) return audioService;
    var runtime = window.__extrancmV2Audio;
    if (!runtime || typeof runtime.createAudioService !== 'function') return null;
    try { audioService = runtime.createAudioService({ window: window }); } catch (e) { audioService = null; }
    return audioService;
  }

  function loadJson(key, fallback) { try { var t = localStorage.getItem(key); if (!t) return fallback; var v = JSON.parse(t); return v == null ? fallback : v; } catch (e) { return fallback; } }
  function saveJson(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } }
  function persistConfig(slug, config) {
    try {
      var b = window.__bnmCompatBridge;
      if (b && typeof b.request === 'function') Promise.resolve(b.request('appConfigWrite', ['plugin.' + slug, config])).catch(function () {});
    } catch (e) {}
  }
  function readDisabled() { var v = loadJson(DISABLED_KEY, []); return Array.isArray(v) ? v.map(String) : []; }
  function writeDisabled(list) { saveJson(DISABLED_KEY, Array.from(new Set(list))); }
  function readThemeOrder() { var v = loadJson(THEME_ORDER_KEY, []); return Array.isArray(v) ? v.map(String) : []; }
  function rememberThemeEnable(slug) { var order = readThemeOrder().filter(function (x) { return x !== slug; }); order.push(String(slug)); saveJson(THEME_ORDER_KEY, order.slice(-200)); }
  function errText(e) { return String(e && e.stack || e && e.message || e); }
  // v2 ctx.events over OO v1 ncm helpers (500ms polling; same event names/payload shapes as main).
  var playbackEventListeners = new Map();
  var playbackEventTimer = null;
  var playbackEventLastSong = null;
  var playbackEventLastState = null;
  var playbackEventLastProgress = '';
  function eventStateName(value) { return value === 2 ? 'playing' : value === 1 ? 'paused' : value === -1 ? 'ended' : value === 0 ? 'stopped' : 'unknown'; }
  function emitPlaybackEvent(type, payload) {
    var set = playbackEventListeners.get(type); if (!set) return;
    Array.from(set).forEach(function (fn) { try { fn(payload); } catch (e) { try { console.warn('playback event handler failed', type, e); } catch (e2) {} } });
  }
  function playbackEventTick() {
    if (!playbackEventListeners.size) return;
    try {
      var ncm = window.betterncm && window.betterncm.ncm;
      if (!ncm) return;
      if (playbackEventListeners.has('song-changed') && typeof ncm.getPlayingSong === 'function') {
        var song = ncm.getPlayingSong();
        var sid = song && song.data && song.data.id != null ? String(song.data.id) : '';
        if (sid !== playbackEventLastSong) { playbackEventLastSong = sid; emitPlaybackEvent('song-changed', song); }
      }
      if (playbackEventListeners.has('playback-state') && typeof ncm.getPlaybackState === 'function') {
        var st = ncm.getPlaybackState() || {};
        var ps = st.playingState == null ? null : Number(st.playingState);
        if (ps !== playbackEventLastState) { playbackEventLastState = ps; emitPlaybackEvent('playback-state', { state: eventStateName(ps), playingState: ps }); }
      }
      if (playbackEventListeners.has('progress') && typeof ncm.getPlayingProgress === 'function') {
        var pg = ncm.getPlayingProgress();
        if (pg) {
          var pos = Number(pg.position != null ? pg.position : pg.current); if (!isFinite(pos)) pos = 0;
          var key = String(pg.playId || '') + ':' + String(pos);
          if (key !== playbackEventLastProgress) {
            playbackEventLastProgress = key;
            emitPlaybackEvent('progress', { position: pos, duration: Number(pg.duration) || 0, ratio: Number(pg.ratio) || 0, playId: pg.playId || null });
          }
        }
      }
    } catch (e) {}
  }
  function ensurePlaybackEventTimer() {
    if (playbackEventTimer) return;
    playbackEventTimer = setInterval(playbackEventTick, 500);
    playbackEventTick();
  }
  function maybeStopPlaybackEventTimer() {
    if (playbackEventListeners.size || !playbackEventTimer) return;
    clearInterval(playbackEventTimer); playbackEventTimer = null;
  }
  function addPlaybackEvent(type, fn) {
    type = String(type || '');
    if (['song-changed', 'playback-state', 'progress'].indexOf(type) < 0) throw new Error('未知播放事件: ' + type);
    if (typeof fn !== 'function') throw new Error('事件回调必须是函数');
    var set = playbackEventListeners.get(type); if (!set) { set = new Set(); playbackEventListeners.set(type, set); }
    set.add(fn);
    ensurePlaybackEventTimer();
    playbackEventTick();
    var off = function () { var s = playbackEventListeners.get(type); if (s) { s.delete(fn); if (!s.size) playbackEventListeners.delete(type); } maybeStopPlaybackEventTimer(); };
    return off;
  }

  var out = window.__EXTRANCM_V2_RESULTS__ = {
    pagePath: String(location.pathname || ''), pageTarget: 'main',
    epoch: input.epoch == null ? null : input.epoch,
    startedAt: Date.now(), pluginCount: pluginInputs.length, clientVersion: input.clientVersion || null,
    pluginResults: [], loadedPluginsAfter: [], runtimeErrors: [], themesDisabled: [],
    errors: Array.isArray(input.errors) ? input.errors : []
  };
  state.setConfig = function (slug, patch) {
    var rec = state.records[slug]; if (!rec) return false;
    var next = Object.assign({}, rec.ctx.config || {}, patch || {});
    rec.ctx.config = next; saveJson(CONFIG_PREFIX + slug, next); persistConfig(slug, next);
    (rec.hooks.configChanged || []).forEach(function (cb) { try { cb.call(rec.ctx, rec.ctx, next); } catch (e) { out.runtimeErrors.push('onConfigChange: ' + errText(e)); } });
    return true;
  };
  state.unloadPlugin = function (slug) {
    var rec = state.records[slug]; if (!rec) return false;
    if (rec.unloaded) return true;
    rec.unloaded = true;
    var offs = rec.hooks && Array.isArray(rec.hooks.unload) ? rec.hooks.unload.slice() : [];
    for (var i = 0; i < offs.length; i++) { try { offs[i].call(rec.ctx, rec.ctx); } catch (e) { out.runtimeErrors.push('dispose: ' + errText(e)); } }
    try { delete state.loadedPlugins[slug]; } catch (e) {}
    return true;
  };
  state.disablePlugin = function (slug) { var list = readDisabled(); if (list.indexOf(slug) < 0) list.push(slug); writeDisabled(list); state.unloadPlugin(slug); return true; };
  state.enablePlugin = function (slug) { rememberThemeEnable(slug); writeDisabled(readDisabled().filter(function (x) { return x !== slug; })); return true; };
  state.getDisabledPlugins = function () { return readDisabled(); };
  state.uninstallPlugin = async function (slug, keepData) {
    var rec = state.records[slug] || null;
    var hookResults = [];
    if (rec) {
      var uhs = rec.hooks && Array.isArray(rec.hooks.uninstall) ? rec.hooks.uninstall.slice() : [];
      for (var i = 0; i < uhs.length; i++) { try { await uhs[i].call(rec.ctx, rec.ctx); hookResults.push({ ok: true }); } catch (e) { hookResults.push({ ok: false, error: errText(e) }); } }
      state.unloadPlugin(slug);
    }
    var removed = [];
    if (!keepData) { try { if (localStorage.getItem(CONFIG_PREFIX + slug) != null) { localStorage.removeItem(CONFIG_PREFIX + slug); removed.push(CONFIG_PREFIX + slug); } } catch (e) {} try { if (localStorage.getItem(STORAGE_PREFIX + slug) != null) { localStorage.removeItem(STORAGE_PREFIX + slug); removed.push(STORAGE_PREFIX + slug); } } catch (e) {} }
    writeDisabled(readDisabled().filter(function (x) { return x !== slug; }));
    try { delete state.records[slug]; } catch (e) {}
    return { ok: true, slug: slug, uninstallHookCount: hookResults.length, hookResults: hookResults, unloaded: !!rec, removedKeys: removed };
  };

  function makeEnv() {
    return Object.freeze({ framework: 'extrancm', frameworkVersion: input.adapterVersion || null, host: 'open-orpheus', hostVersion: input.hostVersion || null, adapterVersion: input.adapterVersion || null });
  }
  function makeLogger(slug) {
    function call(level, args) { try { console[level].apply(console, ['[' + slug + ']'].concat(Array.prototype.slice.call(args))); } catch (e) {} }
    return { debug: function () { call('debug', arguments); }, info: function () { call('info', arguments); }, warn: function () { call('warn', arguments); }, error: function () { call('error', arguments); } };
  }
  function createContext(p) {
    var hooks = { load: [], allLoaded: [], unload: [], uninstall: [], configChanged: [] };
    var ctx = {};
    ctx.slug = p.slug;
    ctx.apiVersion = 2;
    ctx.ctx = ctx;
    ctx.target = 'main';
    ctx.manifest = Object.assign({}, p.manifest || {}, {
      name: p.name, version: p.version, slug: p.slug, manifest_version: 2, api_version: '2.0',
      permissions: Array.isArray(p.permissions) ? p.permissions : [], slots: Array.isArray(p.slots) ? p.slots : [],
      engines: p.engines || null, type: p.type || 'extension'
    });
    ctx.env = makeEnv();
    ctx.logger = makeLogger(p.slug);
    ctx.dispose = function (fn) { if (typeof fn === 'function') hooks.unload.push(fn); };
    ctx.onLoad = function (fn) { if (typeof fn === 'function') hooks.load.push(fn); };
    ctx.onAllPluginsLoaded = function (fn) { if (typeof fn === 'function') hooks.allLoaded.push(fn); };
    ctx.onConfigChange = function (fn) { if (typeof fn === 'function') hooks.configChanged.push(fn); };
    ctx.onUnload = function (fn) { if (typeof fn === 'function') hooks.unload.push(fn); };
    ctx.onDisable = ctx.onUnload;
    ctx.onUninstall = function (fn) { if (typeof fn === 'function') hooks.uninstall.push(fn); };
    var warned = false;
    ctx.onConfig = function () { if (!warned) { warned = true; try { ctx.logger.warn('[v2-compat] 旧版 onConfig 配置页已对 v2 禁用；请使用 config.schema 或 config.page'); } catch (e) {} } };
    ctx.config = p.config && typeof p.config === 'object' ? p.config : {};
    ctx.getConfig = function (key, def) { return Object.prototype.hasOwnProperty.call(ctx.config || {}, key) ? ctx.config[key] : def; };
    ctx.setConfig = function (key, val) { var next = Object.assign({}, ctx.config || {}); next[key] = val; ctx.config = next; saveJson(CONFIG_PREFIX + p.slug, next); persistConfig(p.slug, next); return true; };
    ctx.saveConfig = function (next) { ctx.config = next && typeof next === 'object' ? next : {}; saveJson(CONFIG_PREFIX + p.slug, ctx.config); persistConfig(p.slug, ctx.config); return true; };
    ctx.storage = {
      get: function (key, def) { var s = loadJson(STORAGE_PREFIX + p.slug, {}); return Object.prototype.hasOwnProperty.call(s, key) ? s[key] : def; },
      set: function (key, val) { var s = loadJson(STORAGE_PREFIX + p.slug, {}); s[key] = val; return saveJson(STORAGE_PREFIX + p.slug, s); },
      remove: function (key) { var s = loadJson(STORAGE_PREFIX + p.slug, {}); delete s[key]; return saveJson(STORAGE_PREFIX + p.slug, s); }
    };
    ctx.hasPermission = function (perm) { return Promise.resolve((ctx.manifest.permissions || []).indexOf(String(perm)) >= 0); };
    ctx.ncm = (window.betterncm && window.betterncm.ncm) || null;
    ctx.services = (window.betterncm && window.betterncm.services) || null;
    function v2BridgeCall(op, args) {
      try {
        var b = window.__bnmCompatBridge;
        if (!b || typeof b.request !== 'function') return Promise.reject(new Error('__bnmCompatBridge is not available'));
        return Promise.resolve(b.request(op, args || []));
      } catch (e) { return Promise.reject(e); }
    }
    function v2FsCall(op, payload) { return v2BridgeCall('v2Fs', [p.capability || '', op, payload || {}]); }
    function bytesToBase64(bytes) {
      var out = ''; var chunk = 0x8000;
      for (var i = 0; i < bytes.length; i += chunk) out += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
      return btoa(out);
    }
    ctx.fs = {
      readDir: function (path) { return v2FsCall('readDir', { path: path }); },
      readFileText: function (path) { return v2FsCall('readFileText', { path: path }); },
      writeFileText: function (path, text) { return v2FsCall('writeFileText', { path: path, content: text == null ? '' : String(text) }); },
      readFile: function (path) {
        return v2FsCall('readFileBase64', { path: path }).then(function (b64) {
          var bin = atob(String(b64 || '')); var bytes = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          return new Blob([bytes]);
        });
      },
      writeFile: function (path, data) {
        return Promise.resolve().then(async function () {
          var bytes = null;
          if (typeof Blob !== 'undefined' && data instanceof Blob) { var ab = await data.arrayBuffer(); bytes = new Uint8Array(ab); }
          else if (data instanceof ArrayBuffer) bytes = new Uint8Array(data);
          else if (ArrayBuffer.isView(data)) bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
          if (!bytes) return false;
          return v2FsCall('writeFileBase64', { path: path, base64: bytesToBase64(bytes) });
        });
      },
      exists: function (path) { return v2FsCall('exists', { path: path }); },
      mkdir: function (path) { return v2FsCall('mkdir', { path: path }); },
      remove: function (path) { return v2FsCall('remove', { path: path }); },
      unzip: function (zip, dest) { return v2FsCall('unzip', { zip: zip, dest: dest }); },
      rename: function (path, dest) { return v2FsCall('rename', { path: path, dest: dest }); },
      pickFile: function (options) { return v2BridgeCall('v2PickFile', [p.capability || '', options || {}]); }
    };
    ctx.http = { fetch: function (url, options) { return v2BridgeCall('v2NetFetch', [p.capability || '', Object.assign({}, options || {}, { url: String(url) })]); } };
    ctx.local = { fetch: function (url, options) { return v2BridgeCall('v2LocalFetch', [p.capability || '', Object.assign({}, options || {}, { url: String(url) })]); } };
    ctx.secrets = {
      get: function (name) { return v2BridgeCall('v2Secrets', [p.capability || '', 'get', String(name)]).then(function (v) { return v == null ? null : v; }).catch(function () { return null; }); },
      set: function (name, value) { return v2BridgeCall('v2Secrets', [p.capability || '', 'set', String(name), value == null ? null : String(value)]).then(function () { return true; }).catch(function () { return false; }); },
      remove: function (name) { return v2BridgeCall('v2Secrets', [p.capability || '', 'remove', String(name)]).then(function () { return true; }).catch(function () { return false; }); }
    };
    ctx.process = {
      spawn: function (options) {
        var o = options || {};
        return v2BridgeCall('v2ProcessSpawn', [p.capability || '', { binary: String(o.binary || ''), args: Array.isArray(o.args) ? o.args.map(String).slice(0, 32) : [] }]).then(function (r) { return { pid: r && r.pid, binary: r && r.binary, path: r && r.path }; });
      },
      kill: function (pid) { return v2BridgeCall('v2ProcessKill', [p.capability || '', Number(pid) || 0]).then(function (r) { return { killed: !!(r && r.killed) }; }); }
    };
    function v2AudioCall(kind, options) {
      var perm = kind === 'openFFT' ? 'audio.fft' : 'audio.stream';
      var perms = ctx.manifest && Array.isArray(ctx.manifest.permissions) ? ctx.manifest.permissions : [];
      if (perms.indexOf(perm) < 0) return Promise.reject(new Error('插件未声明权限: ' + perm));
      var svc = getAudioService();
      if (!svc || typeof svc[kind] !== 'function') return Promise.reject(new Error('audio 运行时未加载'));
      return kind === 'openFFT' ? svc.openFFT(p.slug, options || {}) : svc.openStream(p.slug, options || {});
    }
    ctx.audio = {
      openFFT: function (options) { return v2AudioCall('openFFT', options); },
      openStream: function (options) { return v2AudioCall('openStream', options); }
    };
    hooks.unload.push(function () { try { var svc = getAudioService(); if (svc && typeof svc.closeSlug === 'function') svc.closeSlug(p.slug); } catch (e) {} });
    function v2OverlayCall(action, payload) { return v2BridgeCall('v2Overlay', [p.capability || '', action, payload || {}]); }
    var overlayWindowStates = {};
    function overlayWindowState(id) {
      var key = String(id == null ? '' : id);
      var st = overlayWindowStates[key];
      if (!st) st = overlayWindowStates[key] = { messageListeners: [], messagePending: [], readyListeners: [], ready: false, closedListeners: [], closed: null, errorListeners: [], error: null };
      return st;
    }
    window.__extrancmV2OverlayDispatch = window.__extrancmV2OverlayDispatch || {};
    window.__extrancmV2OverlayDispatch[p.slug] = function (windowId, data, kind) {
      var st = overlayWindowState(windowId);
      if (kind === 'ready') {
        if (st.ready) return;
        st.ready = true;
        for (var ri = 0; ri < st.readyListeners.length; ri++) { try { st.readyListeners[ri](); } catch (e) {} }
        return;
      }
      if (kind === 'closed') {
        if (st.closed !== null) return;
        st.closed = data && data.reason ? String(data.reason) : String(data || 'host');
        for (var ci = 0; ci < st.closedListeners.length; ci++) { try { st.closedListeners[ci](st.closed); } catch (e) {} }
        return;
      }
      if (kind === 'error') {
        st.error = data || { message: 'error' };
        for (var ei = 0; ei < st.errorListeners.length; ei++) { try { st.errorListeners[ei](st.error); } catch (e) {} }
        return;
      }
      if (st.messageListeners.length) {
        for (var mi = 0; mi < st.messageListeners.length; mi++) { try { st.messageListeners[mi](data); } catch (e) {} }
      } else if (st.messagePending.length < 100) {
        st.messagePending.push(data);
      }
    };
    function makeOverlayPageHandle(initial) {
      var winId = initial && initial.id != null ? String(initial.id) : '';
      var st = overlayWindowState(winId);
      function withId(obj) { var out = Object.assign({}, obj || {}); if (winId) out.id = winId; return out; }
      return {
        state: initial,
        id: winId,
        update: function (data) { return v2OverlayCall('updatePage', withId({ data: data })); },
        setBounds: function (bounds) { return v2OverlayCall('setBounds', withId(bounds || {})); },
        setOpacity: function (opacity) { return v2OverlayCall('setOpacity', withId({ opacity: opacity })); },
        setClickThrough: function (enabled) { return v2OverlayCall('setClickThrough', withId({ enabled: enabled === true })); },
        hide: function () { return v2OverlayCall('hide', withId({})); },
        show: function () { return v2OverlayCall('show', withId({})); },
        close: function () { return v2OverlayCall('close', withId({ reason: 'plugin' })); },
        onMessage: function (fn) {
          if (typeof fn !== 'function') return function () {};
          st.messageListeners.push(fn);
          if (st.messagePending.length) { var q = st.messagePending.splice(0); for (var i = 0; i < q.length; i++) { try { fn(q[i]); } catch (e) {} } }
          return function () { var i = st.messageListeners.indexOf(fn); if (i >= 0) st.messageListeners.splice(i, 1); };
        },
        onReady: function (fn) {
          if (typeof fn !== 'function') return function () {};
          st.readyListeners.push(fn);
          if (st.ready) { try { fn(); } catch (e) {} }
          return function () { var i = st.readyListeners.indexOf(fn); if (i >= 0) st.readyListeners.splice(i, 1); };
        },
        onClosed: function (fn) {
          if (typeof fn !== 'function') return function () {};
          st.closedListeners.push(fn);
          if (st.closed !== null) { try { fn(st.closed); } catch (e) {} }
          return function () { var i = st.closedListeners.indexOf(fn); if (i >= 0) st.closedListeners.splice(i, 1); };
        },
        onError: function (fn) {
          if (typeof fn !== 'function') return function () {};
          st.errorListeners.push(fn);
          if (st.error !== null) { try { fn(st.error); } catch (e) {} }
          return function () { var i = st.errorListeners.indexOf(fn); if (i >= 0) st.errorListeners.splice(i, 1); };
        }
      };
    }
    var OVERLAY_POSITION_STORAGE_KEY = '__extrancm.overlayPositions';
    function overlayPositionKey(options) {
      var rp = options && options.rememberPosition;
      if (!rp) return '';
      if (typeof rp === 'string') return rp;
      return String((options && options.page) || '');
    }
    function readOverlayPosition(storage, options) {
      var key = overlayPositionKey(options);
      if (!key || !storage || typeof storage.get !== 'function') return null;
      try {
        var map = storage.get(OVERLAY_POSITION_STORAGE_KEY, {});
        var p = map && typeof map === 'object' && !Array.isArray(map) ? map[key] : null;
        if (p && isFinite(Number(p.x)) && isFinite(Number(p.y))) return { x: Math.round(Number(p.x)), y: Math.round(Number(p.y)) };
      } catch (e) {}
      return null;
    }
    function rememberOverlayPosition(storage, options, state) {
      var key = overlayPositionKey(options);
      if (!key || !storage || typeof storage.get !== 'function' || typeof storage.set !== 'function') return false;
      if (!state || !isFinite(Number(state.x)) || !isFinite(Number(state.y))) return false;
      try {
        var old = storage.get(OVERLAY_POSITION_STORAGE_KEY, {});
        var map = old && typeof old === 'object' && !Array.isArray(old) ? Object.assign({}, old) : {};
        map[key] = { x: Math.round(Number(state.x)), y: Math.round(Number(state.y)) };
        return storage.set(OVERLAY_POSITION_STORAGE_KEY, map) !== false;
      } catch (e) { return false; }
    }
    function rememberedOverlayOptions(storage, options) {
      var opts = Object.assign({}, options || {});
      var saved = readOverlayPosition(storage, opts);
      if (saved) { opts.x = saved.x; opts.y = saved.y; }
      return opts;
    }
    ctx.host = {
      overlay: {
        showText: function (text, options) { return v2OverlayCall('showText', Object.assign({}, options || {}, { text: String(text == null ? '' : text) })); },
        update: function (text, options) { return v2OverlayCall('updateText', Object.assign({}, options || {}, { text: String(text == null ? '' : text) })); },
        hide: function () { return v2OverlayCall('hide', {}); },
        close: function () { return v2OverlayCall('close', {}); },
        showPage: function (options) {
          var opts = rememberedOverlayOptions(ctx.storage, options);
          var posKey = overlayPositionKey(opts);
          return v2OverlayCall('showPage', opts).then(function (initial) {
            var handle = makeOverlayPageHandle(initial);
            if (posKey) {
              rememberOverlayPosition(ctx.storage, opts, initial);
              var originalSetBounds = handle.setBounds;
              handle.setBounds = function (bounds) {
                return originalSetBounds(bounds).then(function (state) {
                  if (state) rememberOverlayPosition(ctx.storage, opts, state);
                  return state;
                });
              };
            }
            return handle;
          });
        }
      }
    };
    ctx.assets = {
      url: function (file) {
        try {
          var base = input.assetBaseUrl || '';
          if (!base) return '';
          var rel = String(file == null ? '' : file).replace(/\\/g, '/').replace(/^\/+/, '');
          if (!rel) return '';
          var parts = rel.split('/').map(encodeURIComponent).join('/');
          return base + (p.capability || '') + '/' + parts;
        } catch (e) { return ''; }
      }
    };
    var eventOffs = [];
    ctx.events = {
      on: function (type, fn) { var off = addPlaybackEvent(type, fn); eventOffs.push(off); return off; },
      once: function (type, fn) { var off; off = ctx.events.on(type, function (payload) { try { off(); } catch (e) {} fn(payload); }); return off; }
    };
    hooks.unload.push(function () { while (eventOffs.length) { try { eventOffs.pop()(); } catch (e) {} } });
    var layerOffs = [];
    ctx.layers = {
      mount: function (name, node) {
        var layerApi = window.__extrancmV2Layers;
        if (!layerApi || typeof layerApi.mountLayer !== 'function') throw new Error('ctx.layers 未注入');
        var off = layerApi.mountLayer(String(name), node);
        layerOffs.push(off);
        return function () { try { off(); var i = layerOffs.indexOf(off); if (i >= 0) layerOffs.splice(i, 1); } catch (e) {} };
      },
      z: function (name) {
        var layerApi = window.__extrancmV2Layers;
        if (!layerApi || typeof layerApi.layerZ !== 'function') throw new Error('ctx.layers 未注入');
        return layerApi.layerZ(String(name));
      }
    };
    hooks.unload.push(function () { var list = layerOffs.splice(0); list.forEach(function (off) { try { off(); } catch (e) {} }); });
    var pagesApi = window.__extrancmV2Pages;
    if (pagesApi) {
      try { if (typeof pagesApi.start === 'function') pagesApi.start(); } catch (e) { out.runtimeErrors.push('pages start: ' + errText(e)); }
      var pageOffs = [];
      function trackPageOff(off) {
        pageOffs.push(off);
        return function () { try { off(); } catch (e) {} var i = pageOffs.indexOf(off); if (i >= 0) pageOffs.splice(i, 1); };
      }
      ctx.pages = {
        current: function () { return pagesApi.current(); },
        onChange: function (fn) { return trackPageOff(pagesApi.onChange(fn)); },
        region: function (kind) { return pagesApi.region(kind); },
        watchRegion: function (kind, fn) { return trackPageOff(pagesApi.watchRegion(kind, fn)); },
        mount: function (node, options) { return trackPageOff(pagesApi.mount(node, options)); },
        back: function () { return pagesApi.back(); }
      };
      hooks.unload.push(function () { var list = pageOffs.splice(0); list.forEach(function (off) { try { off(); } catch (e) {} }); });
    }
    ctx.__hooks = hooks;
    if (hasThemeSlot(ctx)) installThemeApi(ctx, function (fn) { if (typeof fn === 'function') hooks.unload.push(fn); });
    if (window.__extrancmNativeMenu && typeof window.__extrancmNativeMenu.install === 'function') {
      window.__extrancmNativeMenu.install(ctx, function (fn) { if (typeof fn === 'function') hooks.unload.push(fn); });
    }
    return ctx;
  }
  function createPlugin(p, ctx, hooks) {
    var plugin = new EventTarget();
    plugin.slug = p.slug; plugin.name = p.name; plugin.version = p.version; plugin.apiVersion = 2; plugin.manifest = ctx.manifest; plugin.target = 'main';
    plugin.onLoad = ctx.onLoad; plugin.onAllPluginsLoaded = ctx.onAllPluginsLoaded; plugin.onConfigChange = ctx.onConfigChange;
    plugin.onUnload = ctx.onUnload; plugin.onDisable = ctx.onUnload; plugin.onUninstall = ctx.onUninstall; plugin.dispose = ctx.dispose; plugin.onConfig = ctx.onConfig;
    plugin.config = ctx.config; plugin.getConfig = ctx.getConfig; plugin.setConfig = ctx.setConfig; plugin.saveConfig = ctx.saveConfig; plugin.storage = ctx.storage;
    plugin.unload = function () { return state.unloadPlugin(p.slug); };
    plugin.__hooks = hooks;
    return plugin;
  }
  // ctx.theme — ported from ExtraNCM main 1.1.21 src/page/runtime/theme.js (Apache-2.0).
// 页面运行时 - 主题样式注册（ctx.theme，v2 主题槽位专用）
// 由框架托管 <style> 节点：自动挂载、自动清理、替换旧节点；主题不再自己操作 head/id。


const STYLE_ID_RE = /^[a-z0-9][a-z0-9._-]{0,31}$/;
const ATTR_SLUG = 'data-extrancm-theme-style';
const ATTR_ID = 'data-extrancm-theme-style-id';

let ownerSlug = null;
const ownerListeners = new Set();

function notifyOwner() {
  Array.from(ownerListeners).forEach(function (entry) {
    try { entry.fn({ owner: ownerSlug, active: ownerSlug === entry.__slug }); } catch (e) { console.warn('theme: owner 事件处理失败', e); }
  });
}

function hasThemeSlot(ctx) {
  var slots = ctx && ctx.manifest && Array.isArray(ctx.manifest.slots) ? ctx.manifest.slots : [];
  return slots.indexOf('theme') >= 0;
}

function normalizeStyleId(options) {
  var id = options && options.id != null ? String(options.id) : 'main';
  if (!STYLE_ID_RE.test(id)) throw new Error('ctx.theme.registerStyle: id 只能使用小写字母、数字、点、下划线、横杠，长度 1–32');
  return id;
}

function findStyles(slug, id) {
  if (typeof document === 'undefined' || !document.querySelectorAll) return [];
  var list = document.querySelectorAll('style[' + ATTR_SLUG + ']');
  var out = [];
  for (var i = 0; i < list.length; i++) {
    var el = list[i];
    if (el.getAttribute(ATTR_SLUG) === slug && el.getAttribute(ATTR_ID) === id) out.push(el);
  }
  return out;
}

function installThemeApi(ctx, addCleanup) {
  if (!hasThemeSlot(ctx)) return null;
  var styles = new Map();
  var ownedListeners = new Set();

  function cleanupAll() {
    ownedListeners.forEach(function (entry) { ownerListeners.delete(entry.fn); });
    ownedListeners.clear();
    if (ownerSlug === ctx.slug) { ownerSlug = null; notifyOwner(); }
    Array.from(styles.keys()).forEach(function (id) {
      var entry = styles.get(id);
      if (!entry) return;
      entry.removed = true;
      try { if (entry.el && entry.el.parentNode) entry.el.parentNode.removeChild(entry.el); } catch (e) {}
    });
    styles.clear();
  }

  function registerStyle(css, options) {
    if (typeof css !== 'string') throw new Error('ctx.theme.registerStyle 需要 CSS 字符串');
    var id = normalizeStyleId(options);
    var stale = findStyles(ctx.slug, id);
    for (var s = 0; s < stale.length; s++) {
      try { if (stale[s].parentNode) stale[s].parentNode.removeChild(stale[s]); } catch (e) {}
    }
    var old = styles.get(id);
    if (old) {
      old.removed = true;
      try { if (old.el && old.el.parentNode) old.el.parentNode.removeChild(old.el); } catch (e) {}
      styles.delete(id);
    }
    var head = (typeof document !== 'undefined' && (document.head || document.documentElement)) || null;
    if (!head) throw new Error('ctx.theme.registerStyle: document.head 不可用');
    var el = document.createElement('style');
    el.setAttribute(ATTR_SLUG, ctx.slug);
    el.setAttribute(ATTR_ID, id);
    el.textContent = css;
    head.appendChild(el);
    var entry = { el: el, removed: false, id: id };
    var handle = {
      id: id,
      update: function (nextCss) {
        if (typeof nextCss !== 'string') throw new Error('ctx.theme.registerStyle: update 需要 CSS 字符串');
        if (entry.removed) {
          var again = findStyles(ctx.slug, id);
          var target = again.length ? again[again.length - 1] : null;
          if (!target) {
            var fresh = document.createElement('style');
            fresh.setAttribute(ATTR_SLUG, ctx.slug);
            fresh.setAttribute(ATTR_ID, id);
            head.appendChild(fresh);
            target = fresh;
          }
          entry.el = target;
          entry.removed = false;
          styles.set(id, entry);
        }
        entry.el.textContent = nextCss;
        return handle;
      },
      remove: function () {
        if (entry.removed) return;
        entry.removed = true;
        try { if (entry.el && entry.el.parentNode) entry.el.parentNode.removeChild(entry.el); } catch (e) {}
        if (styles.get(id) === entry) styles.delete(id);
      }
    };
    styles.set(id, entry);
    return handle;
  }

  ctx.theme = {
    registerStyle: registerStyle,
    isActive: function () { return ownerSlug === ctx.slug && (typeof window === 'undefined' || !window.__bnmCompatV2.loadedPlugins || window.__bnmCompatV2.loadedPlugins[ctx.slug] === ctx); },
    owner: function () { return ownerSlug; },
    onOwnerChange: function (fn) {
      if (typeof fn !== 'function') throw new Error('ctx.theme.onOwnerChange 需要函数');
      var entry = { fn: fn, __slug: ctx.slug };
      ownerListeners.add(entry);
      ownedListeners.add(entry);
      var off = function () { ownerListeners.delete(entry); ownedListeners.delete(entry); };
      return off;
    }
  };
  if (typeof addCleanup === 'function') addCleanup(cleanupAll);
  ownerSlug = ctx.slug;
  notifyOwner();
  // 清理上一个页面周期/开发热重载遗留的同 slug 样式。
  try {
    // 旧版本没有 id 的节点可能只有 slug；统一按 slug 清理。
    if (typeof document !== 'undefined' && document.querySelectorAll) {
      var all = document.querySelectorAll('style[' + ATTR_SLUG + ']');
      for (var i = 0; i < all.length; i++) {
        var node = all[i];
        if (node.getAttribute(ATTR_SLUG) !== ctx.slug) continue;
        var nodeId = node.getAttribute(ATTR_ID);
        if (!nodeId || !styles.has(nodeId)) {
          try { if (node.parentNode) node.parentNode.removeChild(node); } catch (e) {}
        }
      }
    }
  } catch (e) { console.warn('theme: 清理遗留样式失败', e); }
  return ctx.theme;
}

  var pendingLoads = [];
  // Theme slot conflict is resolved by enable order: the most recently enabled theme keeps the slot.
  // Explicit enable actions append to bnm-compat.themeEnableOrder in localStorage (set by the v1/v2
  // enablePlugin paths). Without a recorded order, a deterministic name/slug fallback picks one winner.
  function listLoadedThemes() {
    var list = [];
    try {
      var compat = window.__bnmCompat;
      var loadedV1 = window.loadedPlugins || (compat && compat.loadedPlugins) || {};
      if (compat && compat.records) {
        Object.keys(compat.records).forEach(function (slug) {
          var rec = compat.records[slug];
          if (!rec || (rec.summary && rec.summary.unloaded) || !loadedV1[slug]) return;
          var manifest = (rec.plugin && rec.plugin.manifest) || {};
          if (String(manifest.type || '').toLowerCase() !== 'theme') return;
          list.push({ slug: slug, kind: 'v1', name: String(manifest.name || (rec.plugin && rec.plugin.name) || slug) });
        });
      }
    } catch (e) {}
    Object.keys(state.loadedPlugins).forEach(function (slug) {
      var rec = state.records[slug];
      var manifest = rec && rec.ctx && rec.ctx.manifest;
      var isTheme = manifest && (Array.isArray(manifest.slots) ? manifest.slots.indexOf('theme') >= 0 : String(manifest.type || '').toLowerCase() === 'theme');
      if (!isTheme) return;
      list.push({ slug: slug, kind: 'v2', name: String(manifest.name || slug) });
    });
    return list;
  }
  function compareThemeName(a, b) {
    var an = String(a.name || a.slug).toLowerCase();
    var bn = String(b.name || b.slug).toLowerCase();
    if (an < bn) return -1;
    if (an > bn) return 1;
    return String(a.slug).localeCompare(String(b.slug));
  }
  function pickThemeWinner(candidates) {
    var order = readThemeOrder();
    var best = null, bestIndex = -1;
    for (var i = 0; i < candidates.length; i++) {
      var oi = order.lastIndexOf(String(candidates[i].slug));
      if (oi > bestIndex) { bestIndex = oi; best = candidates[i]; }
    }
    if (best && bestIndex >= 0) return best;
    var sorted = candidates.slice().sort(compareThemeName);
    return sorted[sorted.length - 1] || null;
  }
  async function disableThemeCandidate(candidate, result) {
    try {
      if (candidate.kind === 'v1') {
        var compat = window.__bnmCompat;
        if (typeof compat.disablePlugin !== 'function') throw new Error('v1 compat.disablePlugin 不可用');
        var disabled = await compat.disablePlugin(candidate.slug);
        if (disabled && disabled.ok === false) throw new Error('v1 disablePlugin 返回失败');
      } else {
        state.disablePlugin(candidate.slug);
      }
      if (out.themesDisabled.indexOf(candidate.slug) < 0) out.themesDisabled.push(candidate.slug);
      if (Array.isArray(result.themesDisabled) && result.themesDisabled.indexOf(candidate.slug) < 0) result.themesDisabled.push(candidate.slug);
    } catch (e) {
      out.runtimeErrors.push('theme conflict disable ' + candidate.slug + ': ' + errText(e));
    }
  }
  async function resolveThemeConflict(p, result) {
    var others = listLoadedThemes();
    if (!others.length) return false;
    var candidates = others.concat([{ slug: p.slug, kind: 'v2', name: String(p.name || p.slug) }]);
    var winner = pickThemeWinner(candidates);
    if (!winner) return false;
    if (winner.slug === p.slug) {
      for (var i = 0; i < others.length; i++) await disableThemeCandidate(others[i], result);
      return false;
    }
    // This newly-loaded theme is older than the active winner: persist its disable and leave the winner.
    for (var j = 0; j < others.length; j++) if (others[j].slug !== winner.slug) await disableThemeCandidate(others[j], result);
    await disableThemeCandidate({ slug: p.slug, kind: 'v2', name: String(p.name || p.slug) }, result);
    result.state = 'disabled'; result.conflictWinner = winner.slug;
    return true;
  }


  async function loadOne(p) {
    var result = {
      slug: p.slug, name: p.name, version: p.version, apiVersion: 2, manifestVersion: 2,
      type: p.type || 'extension', slots: Array.isArray(p.slots) ? p.slots.slice() : [],
      permissions: Array.isArray(p.permissions) ? p.permissions.slice() : [],
      author: p.manifest && p.manifest.author ? String(p.manifest.author) : '',
      description: p.manifest && p.manifest.description ? String(p.manifest.description) : '',
      homepage: p.manifest && p.manifest.homepage ? String(p.manifest.homepage) : '',
      repository: p.manifest && (p.manifest.repository || p.manifest.repo) ? String(p.manifest.repository || p.manifest.repo) : '',
      configSchema: p.configSchema || null, configPage: p.configPage || '', configPageUrl: p.configPageUrl || '', entry: p.entry || '',
      config: p.config && typeof p.config === 'object' ? p.config : {},
      themesDisabled: [],
      state: 'loaded', error: null
    };
    out.pluginResults.push(result);
    if (p.blockedError) { result.state = 'error'; result.error = String(p.blockedError); return; }
    if (readDisabled().indexOf(p.slug) >= 0) { result.state = 'disabled'; return; }
    if (state.loadedPlugins[p.slug]) { result.state = 'duplicate-slug'; return; }
    if (Array.isArray(p.slots) && p.slots.indexOf('theme') >= 0) {
      var blockedByThemeConflict = await resolveThemeConflict(p, result);
      if (blockedByThemeConflict) return;
    }
    var domBefore = document.querySelectorAll ? document.querySelectorAll('*').length : 0;
    var ctx = createContext(p), hooks = ctx.__hooks, plugin = createPlugin(p, ctx, hooks);
    var guard = null;
    try { guard = window.__extrancmV2CompatGuardFactory ? window.__extrancmV2CompatGuardFactory({ rawBetterncm: window.betterncm, rawNative: window.betterncm_native, logger: ctx.logger }) : null; } catch (e) { out.runtimeErrors.push('guard: ' + errText(e)); }
    function requireFn(name) { if (name === 'betterncm') return guard ? guard.betterncm : window.betterncm; throw new Error('require 只支持 betterncm: ' + name); }
    try {
      var AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
      var fn = new AsyncFunction('plugin', 'require', 'betterncm', 'betterncm_native', 'betterncmFetch', p.code);
      await fn(plugin, requireFn, guard ? guard.betterncm : window.betterncm, guard ? guard.betterncm_native : null, guard ? guard.betterncmFetch : undefined);
    } catch (e) { result.state = 'error'; result.error = 'eval: ' + errText(e); out.runtimeErrors.push(result.error); return; }
    state.records[p.slug] = { ctx: ctx, hooks: hooks, plugin: plugin, unloaded: false };
    state.loadedPlugins[p.slug] = ctx;
    try { window.plugin = plugin; } catch (e) {}
    for (var i = 0; i < hooks.load.length; i++) {
      try {
        var ret = hooks.load[i].call(ctx, ctx);
        if (ret && typeof ret.then === 'function') pendingLoads.push(Promise.resolve(ret).catch(function (e) { result.state = 'error'; result.error = 'onLoad: ' + errText(e); out.runtimeErrors.push(result.error); }));
      } catch (e) { result.state = 'error'; result.error = 'onLoad: ' + errText(e); out.runtimeErrors.push(result.error); }
    }
    try { result.domAdded = document.querySelectorAll ? Math.max(0, document.querySelectorAll('*').length - domBefore) : 0; } catch (e) {}
    try { result.config = ctx.config || result.config; } catch (e) {}
  }

  try {
    bootMaskProgress(0);
    for (var pi = 0; pi < pluginInputs.length; pi++) { await loadOne(pluginInputs[pi]); bootMaskProgress(pi + 1); }
    for (var li = 0; li < pluginInputs.length; li++) {
      var lrec = state.records[pluginInputs[li].slug]; if (!lrec) continue;
      for (var ai = 0; ai < lrec.hooks.allLoaded.length; ai++) { try { lrec.hooks.allLoaded[ai].call(lrec.ctx, lrec.ctx); } catch (e) { out.runtimeErrors.push('onAllPluginsLoaded: ' + errText(e)); } }
    }
    if (pendingLoads.length) await Promise.race([Promise.allSettled(pendingLoads), new Promise(function (resolve) { setTimeout(resolve, 3000); })]);
    out.loadedPluginsAfter = Object.keys(state.loadedPlugins);
    out.completedAt = Date.now();
    return JSON.stringify(out);
  } catch (e) {
    out.fatal = errText(e); out.completedAt = Date.now();
    return JSON.stringify(out);
  }
})();

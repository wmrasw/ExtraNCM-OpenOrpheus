// Open Orpheus v2 page bootstrap (M1).
// Runs after the existing v1 bootstrap (same page, same plugin). v1 globals and result files stay untouched.
(async function () {
  'use strict';
  try { if (window.top !== window) return JSON.stringify({ skipped: 'not-top' }); } catch (e) { return JSON.stringify({ skipped: 'not-top' }); }

  var input = window.__EXTRANCM_V2_INPUT__ || { plugins: [] };
  var state = window.__bnmCompatV2;
  if (!state || state.__inputEpoch !== input.epoch) state = window.__bnmCompatV2 = { loadedPlugins: {}, records: {}, __inputEpoch: input.epoch };
  var DISABLED_KEY = 'bnm-compat.disabledPlugins.v2';
  var CONFIG_PREFIX = 'config.betterncm.';
  var STORAGE_PREFIX = 'storage.betterncm.';
  var pluginInputs = Array.isArray(input.plugins) ? input.plugins : [];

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
  function errText(e) { return String(e && e.stack || e && e.message || e); }

  var out = window.__EXTRANCM_V2_RESULTS__ = {
    pagePath: String(location.pathname || ''), pageTarget: 'main',
    epoch: input.epoch == null ? null : input.epoch,
    startedAt: Date.now(), pluginCount: pluginInputs.length,
    pluginResults: [], loadedPluginsAfter: [], runtimeErrors: [],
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
  state.enablePlugin = function (slug) { writeDisabled(readDisabled().filter(function (x) { return x !== slug; })); return true; };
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
    ctx.__hooks = hooks;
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
  var pendingLoads = [];
  async function loadOne(p) {
    var result = { slug: p.slug, name: p.name, version: p.version, apiVersion: 2, state: 'loaded', error: null };
    out.pluginResults.push(result);
    if (p.blockedError) { result.state = 'error'; result.error = String(p.blockedError); return; }
    if (readDisabled().indexOf(p.slug) >= 0) { result.state = 'disabled'; return; }
    if (state.loadedPlugins[p.slug]) { result.state = 'duplicate-slug'; return; }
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
  }

  try {
    for (var pi = 0; pi < pluginInputs.length; pi++) await loadOne(pluginInputs[pi]);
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

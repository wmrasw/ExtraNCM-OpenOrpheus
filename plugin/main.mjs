import fs from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { exec as childProcessExec } from 'node:child_process';
import { readZipEntries, unzipToDirectory } from './zip-utils.mjs';
import { readV2PluginInput, configDefaultsFromSchema, engineErrorForV2 } from './v2-manifest.mjs';
import { pageInfo, isExtraPageUrl, isPetDesktopPageUrl, injectFilesForPage } from './page-injects.mjs';
import { createAppConfigStore } from './app-config.mjs';
import { fileURLToPath } from 'node:url';
import { app, BrowserWindow, ipcMain, dialog, shell, webContents, globalShortcut, screen } from 'electron';
import { checkEnvironment } from './version-guard.mjs';
import { userPluginsDir, adapterUnpackedDir, adapterDataRoot } from './adapter-paths.mjs';
import { createNetProxy, createLocalNetProxy } from './v2-net.mjs';
import { normalizeAccept, extensionAllowed, normalizeMaxBytes } from './v2-pick.mjs';
import { createV2FsService, createV2SecretStore, OO_V2_SUPPORTED_PERMISSIONS, unsupportedV2Permissions, assertV2Slug } from './v2-host-services.mjs';
import { resolvePluginAsset } from './v2-assets.mjs';
import { createV2ProcessService } from './v2-process.mjs';
import { createV2OverlayService } from './v2-overlay.mjs';
import { buildConfigStatus, resolveRepoUrl } from './config-status.mjs';
import { startControlServer } from './control-server.mjs';
import { openExtraNcmManager, MANAGER_HINT_FILE, readExtraNcmManagerHint, readExtraNcmRuntime } from './extra-ncm-link.mjs';
import { createManagerHotkeyFallback, readManagerHotkey } from './manager-hotkey.mjs';
import { normalizeBootMaskSettings, resolveBootMaskImages } from './boot-mask-config.mjs';
import { resolveV1BridgePath, buildV1ExecEnv } from './v1-bridge.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// app.readConfig/writeConfig → <userData>/config.json (same relative location as official host config.json).
const APP_CONFIG_FILE_NAME = 'config.json';
let appConfigStore = null;
let v2FsService = null;
let v2Secrets = null;
let v2NetFetch = null;
let v2LocalNetFetch = null;
let v2PermissionSnapshot = new Map();
let v2CapabilitySnapshot = new Map();
let v2CapabilityRoots = new Map();
let v2BinarySnapshot = new Map();
let v2ProcessService = null;
let v2OverlayService = null;
let v2PickerBusy = false;
let bootV1PluginCount = 0;
let bootV2PluginCount = 0;
function v2DataRoot() { return path.join(adapterDataRoot({ env: process.env, userData: path.dirname(app.getPath('userData')) }), 'extrancm-openorheus'); }
function getV2FsService() { if (!v2FsService) v2FsService = createV2FsService(path.join(v2DataRoot(), 'plugin-data')); return v2FsService; }
function getV2Secrets() { if (!v2Secrets) v2Secrets = createV2SecretStore(path.join(v2DataRoot(), 'secrets.json')); return v2Secrets; }
function getV2NetFetch() { if (!v2NetFetch) v2NetFetch = createNetProxy({}); return v2NetFetch; }
function getV2LocalNetFetch() { if (!v2LocalNetFetch) v2LocalNetFetch = createLocalNetProxy({}); return v2LocalNetFetch; }
function getV2ProcessService() { if (!v2ProcessService) v2ProcessService = createV2ProcessService({ dataDir: path.join(v2DataRoot(), 'plugin-data'), log }); return v2ProcessService; }
function v2OverlayMessageExpression(slug, windowId, data, kind) {
  return '(function(){try{var f=window.__extrancmV2OverlayDispatch&&window.__extrancmV2OverlayDispatch[' + JSON.stringify(String(slug || '')) + '];if(typeof f==="function")f(' + JSON.stringify(String(windowId || '')) + ', ' + JSON.stringify(data === undefined ? null : data) + (kind ? ', ' + JSON.stringify(String(kind)) : '') + ');}catch(e){}})()';
}
function deliverV2OverlayDispatch(slug, windowId, data, kind) {
  try {
    const wc = findMainWebContents();
    if (!wc) return false;
    const expr = v2OverlayMessageExpression(slug, windowId, data, kind);
    wc.executeJavaScript(expr, true).catch(function (e) { log('v2 overlay dispatch error', String(e && e.message || e)); });
    return true;
  } catch (e) { log('v2 overlay dispatch error', String(e && e.message || e)); return false; }
}
function deliverV2OverlayPageMessage(slug, windowId, data) { return deliverV2OverlayDispatch(slug, windowId, data); }
function deliverV2OverlayLifecycle(slug, windowId, event, data) { return deliverV2OverlayDispatch(slug, windowId, data === undefined ? null : data, event); }
function getV2OverlayService() { if (!v2OverlayService) v2OverlayService = createV2OverlayService({ BrowserWindow, screen, preloadPath: path.join(HERE, 'overlay-preload.cjs'), log, onMessage: deliverV2OverlayPageMessage, onLifecycle: deliverV2OverlayLifecycle }); return v2OverlayService; }
function stopV2OverlayForSlug(slug) { try { return v2OverlayService ? v2OverlayService.stopSlug(slug) : false; } catch (e) { log('v2 overlay cleanup error', String(e && e.stack || e)); return false; } }
function stopAllV2Overlays() { try { return v2OverlayService ? v2OverlayService.stopAll() : false; } catch (e) { log('v2 overlay cleanup all error', String(e && e.stack || e)); return false; } }
function stopV2PluginProcesses(slug) { try { return v2ProcessService ? v2ProcessService.stopSlug(slug) : 0; } catch (e) { log('v2 process cleanup error', String(e && e.stack || e)); return 0; } }
function stopAllV2PluginProcesses() { try { return v2ProcessService ? v2ProcessService.stopAll() : 0; } catch (e) { log('v2 process cleanup all error', String(e && e.stack || e)); return 0; } }
try { app.on('will-quit', () => { stopAllV2PluginProcesses(); stopAllV2Overlays(); }); } catch (e) {}
function requireV2Permission(slug, permission) {
  const safe = assertV2Slug(slug);
  const perms = v2PermissionSnapshot.get(safe);
  if (!perms) throw new Error('未知或未加载的 v2 插件: ' + safe);
  if (perms.indexOf(permission) < 0) throw new Error('v2 插件未声明权限 ' + permission + ': ' + safe);
  return safe;
}
function resolveV2Asset(capability, rel) {
  const cap = String(capability || '');
  const root = v2CapabilityRoots.get(cap);
  if (!root) throw new Error('v2 插件资源票据无效');
  return resolvePluginAsset(root, rel);
}

function resolveV2Capability(capability, permission) {
  const safe = String(capability == null ? '' : capability);
  const slug = safe ? v2CapabilitySnapshot.get(safe) : null;
  if (!slug) throw new Error('v2 插件能力票据无效');
  const perms = v2PermissionSnapshot.get(slug) || [];
  if (perms.indexOf(permission) < 0) throw new Error('v2 插件未声明权限 ' + permission + ': ' + slug);
  return slug;
}
function getAppConfigStore() { if (!appConfigStore) appConfigStore = createAppConfigStore(path.join(app.getPath('userData'), APP_CONFIG_FILE_NAME)); return appConfigStore; }
const LOG_FILE = path.join(HERE, 'alpha.log');
const RESULTS_FILE = path.join(HERE, 'alpha-results.json');
const RESULTS_V2_FILE = path.join(HERE, 'alpha-results-v2.json');
const GUARD_FILE = path.join(HERE, 'alpha-guard.json');
let timer = null;
let extraTimer = null;
let extraBusy = new Set();
let extraScanning = false;
let extraNoMatch = new Set();
let extraHijackBusy = new Set();
let pageEpoch = 0;
let injected = false;
let tickCount = 0;
let watchedWc = null;
let active = false;
let reloadListener = null;
let bridgeWaitSince = 0;
let bridgeReloadedForEpoch = false;
let injectionRun = 0;
let hijackConfig = null;
let hijackStarted = false;
let hijackBlocking = false;
let hijackPauseSeen = false;
let hijackState = null;
let hijackNoPauseTimer = null;
const BRIDGE_CHANNEL = 'bnm-compat:bridge';
let bridgeRegistered = false;
let bridgeCallCount = 0;
const SYNC_BRIDGE_CHANNEL = 'bnm-compat:bridge-sync';
let syncBridgeListener = null;
const CONFIG_STATUS_CHANNEL = 'extrancm-openorpleus:config-status';
const CONFIG_ACTION_CHANNEL = 'extrancm-openorpleus:config-action';
let configBridgeRegistered = false;
let activatedAt = null;
let controlServer = null;
let managerHotkeyFallback = null;

function log(...args) {
  const line = new Date().toISOString() + ' ' + args.map((a) => typeof a === 'string' ? a : JSON.stringify(a)).join(' ');
  try { fs.appendFileSync(LOG_FILE, line + '\n'); } catch {}
}

function writeHijackState() { if (!hijackState) return; try { fs.writeFileSync(path.join(HERE, 'alpha-hijack.json'), JSON.stringify(hijackState, null, 2)); } catch {} }
function readHijackConfig() {
  try {
    const collected = collectManifestHijackRules(readClientVersion());
    if (!collected.rules.length) { hijackConfig = null; log('hijack config', { mode: 'none', skipped: collected.skipped.length, pluginErrors: collected.pluginErrors.length }); return; }
    const startupSource = fs.readFileSync(path.join(HERE, 'startup-hijack-template.js'), 'utf8');
    hijackConfig = { enabled: true, mode: 'startup', manifestRules: true, clientVersion: readClientVersion(), startupSource };
    log('hijack config', { mode: 'startup', manifestRules: true, rules: collected.rules.length, skipped: collected.skipped.length, pluginErrors: collected.pluginErrors.length });
  } catch (e) { hijackConfig = null; log('hijack config error', String(e && e.stack || e)); }
}
function readBootMaskSettings() {
  try {
    const base = process.env.LOCALAPPDATA || path.join(process.env.USERPROFILE || '', 'AppData', 'Local');
    const configPath = path.join(base, 'ExtraNCM', 'config.json');
    const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    return resolveBootMaskImages(normalizeBootMaskSettings(cfg && cfg['app.bootMask']));
  } catch (e) { return normalizeBootMaskSettings(null); }
}
function readManagerHotkeySetting() {
  const base = process.env.LOCALAPPDATA || path.join(process.env.USERPROFILE || '', 'AppData', 'Local');
  return readManagerHotkey(path.join(base, 'ExtraNCM', 'config.json'));
}

async function getManagerHostRuntime() {
  try {
    const hint = readExtraNcmManagerHint(path.join(HERE, MANAGER_HINT_FILE));
    if (!hint || !hint.runtimeFile) return null;
    const rt = readExtraNcmRuntime(hint.runtimeFile);
    if (!rt) return null;
    const res = await fetch('http://127.0.0.1:' + rt.hostPort + '/api/health', { signal: AbortSignal.timeout(1000) });
    return res.ok ? rt : null;
  } catch (e) { return null; }
}

async function handoffManagerHotkey(acc, runtime) {
  try {
    const res = await fetch('http://127.0.0.1:' + runtime.hostPort + '/api/app/config', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-extrancm-token': runtime.token },
      body: JSON.stringify({ op: 'write', key: 'app.managerHotkey', value: acc }),
      signal: AbortSignal.timeout(2000)
    });
    if (!res.ok) return false;
    const data = await res.json().catch(() => null);
    return !!(data && data.ok);
  } catch (e) { return false; }
}

function startManagerHotkeyFallback() {
  if (managerHotkeyFallback) return;
  managerHotkeyFallback = createManagerHotkeyFallback({
    globalShortcut,
    getAccelerator: readManagerHotkeySetting,
    getHostRuntime: getManagerHostRuntime,
    openManager: () => openExtraNcmManager({ hintFile: path.join(HERE, MANAGER_HINT_FILE) }),
    handoff: handoffManagerHotkey,
    log: (event, detail) => log(event, detail)
  });
  Promise.resolve(managerHotkeyFallback.start()).catch((e) => log('manager hotkey fallback start error', String((e && e.message) || e)));
}

function stopManagerHotkeyFallback() {
  if (!managerHotkeyFallback) return;
  try { managerHotkeyFallback.stop(); } catch (e) {}
  managerHotkeyFallback = null;
}

function readBootMaskSource() {
  try { return 'window.__OO_BOOT_MASK_SETTINGS__ = ' + JSON.stringify(readBootMaskSettings()) + ';\n' + fs.readFileSync(path.join(HERE, 'boot-mask.js'), 'utf8'); }
  catch (e) { log('boot mask source read error', String(e && e.stack || e)); return ''; }
}
function hideBootMask(wc) {
  try { Promise.resolve(wc.executeJavaScript("window.__OO_BOOT_MASK__ && window.__OO_BOOT_MASK__.hide(); true", true)).catch(function () {}); } catch (e) {}
}
function hijackSend(wc, method, params, ms) {
  return Promise.race([
    wc.debugger.sendCommand(method, params),
    new Promise((_, reject) => setTimeout(() => reject(new Error('hijack command timeout: ' + method)), ms || 8000)),
  ]);
}
function noteHijackError(msg) { if (!hijackState) hijackState = {}; hijackState.errors = hijackState.errors || []; hijackState.errors.push(String(msg).slice(0, 1000)); writeHijackState(); log('hijack error', String(msg).slice(0, 800)); }

async function handleHijackPause(wc, params) {
  if (hijackPauseSeen) { try { await wc.debugger.sendCommand('Debugger.resume'); } catch (e) {} return; }
  hijackPauseSeen = true;
  if (hijackNoPauseTimer) { clearTimeout(hijackNoPauseTimer); hijackNoPauseTimer = null; }
  const st = hijackState = hijackState || {};
  st.pausedAt = Date.now(); st.pauseSeen = true;
  let wd = null;
  try {
    const frame = params && params.callFrames && params.callFrames[0] ? params.callFrames[0] : null;
    st.pausedUrl = frame ? String(frame.url || '') : null; st.pauseReason = params && params.reason || null; st.scriptId = frame ? frame.scriptId : null;
    st.pauseInfo = { reason: params && params.reason || null, hitBreakpoints: params && params.hitBreakpoints || null, callFrameCount: params && params.callFrames ? params.callFrames.length : null, frame0: frame ? { scriptId: frame.scriptId || null, url: String(frame.url || '').slice(0, 300), functionName: frame.functionName || null, location: frame.location || null } : null, dataKeys: params && params.data ? Object.keys(params.data) : null };
    if (st.scriptId == null && st.lastParsedScriptId != null) st.scriptId = st.lastParsedScriptId;
    writeHijackState(); log('hijack paused', { url: st.pausedUrl, reason: st.pauseReason, scriptId: st.scriptId, parsed: st.lastParsedScriptId || null, pauseInfo: st.pauseInfo });
    wd = setTimeout(function () { try { wc.debugger.sendCommand('Debugger.resume').catch(function () {}); } catch (e) {} noteHijackError('pause watchdog fired after 15000ms'); }, 15000);
    const src = await hijackSend(wc, 'Debugger.getScriptSource', { scriptId: st.scriptId }, 8000);
    const text = src && src.scriptSource ? src.scriptSource : '';
    st.sourceLength = text.length; st.sourceHead = text.slice(0, 200); writeHijackState();
    const marker = hijackConfig && hijackConfig.marker ? hijackConfig.marker : 'window.__OO_HIJACK_PROBE__ = (window.__OO_HIJACK_PROBE__ || 0) + 1;';
    const insertion = '\n;' + marker + '\n';
    const mapIdx = text.lastIndexOf('//# sourceMappingURL=');
    const patched = mapIdx >= 0 ? text.slice(0, mapIdx) + insertion + text.slice(mapIdx) : text + insertion;
    const setRes = await hijackSend(wc, 'Debugger.setScriptSource', { scriptId: st.scriptId, scriptSource: patched, dryRun: false }, 15000);
    st.setResult = setRes ? JSON.parse(JSON.stringify(setRes)) : null; writeHijackState();
    if (setRes && setRes.status && setRes.status !== 'Ok' && setRes.status !== 'ok') noteHijackError('setScriptSource status: ' + setRes.status);
    if (setRes && setRes.exceptionDetails) noteHijackError('setScriptSource exception: ' + JSON.stringify(setRes.exceptionDetails).slice(0, 500));
    st.applied = !(setRes && setRes.exceptionDetails) && st.applied !== false && (!setRes || !setRes.status || setRes.status === 'Ok' || setRes.status === 'ok');
    st.patchedLength = patched.length;
    await hijackSend(wc, 'Debugger.resume', {}, 5000); st.resumed = true; writeHijackState();
    log('hijack resume', { applied: st.applied, status: st.setResult && st.setResult.status || null });
  } catch (e) { noteHijackError('pause handling: ' + String(e && e.stack || e)); try { await wc.debugger.sendCommand('Debugger.resume'); } catch (e2) {} }
  if (wd) clearTimeout(wd);
  try { wc.debugger.detach(); st.detached = true; writeHijackState(); } catch (e) {}
  hijackBlocking = false;
}

async function startStartupProbe(wc) {
  hijackState = { enabled: true, mode: 'startup', startedAt: Date.now() }; writeHijackState(); log('startup probe start');
  try {
    wc.debugger.attach('1.3'); hijackState.attached = true; writeHijackState();
    await hijackSend(wc, 'Page.enable', {}, 5000); hijackState.pageEnabled = true; writeHijackState();
    let source = hijackConfig.startupSource || "window.__OO_STARTUP_PROBE__ = (window.__OO_STARTUP_PROBE__ || 0) + 1; window.__OO_STARTUP_READYSTATE__ = document.readyState;";
    if (hijackConfig.manifestRules) {
      try {
        let disabledForHijack = [];
        try {
          const disabledRaw = await wc.executeJavaScript("(function(){try{var v=JSON.parse(localStorage.getItem(\"bnm-compat.disabledPlugins.v1\")||\"[]\");return Array.isArray(v)?v.filter(function(x){return typeof x===\"string\"}):[]}catch(e){return []}})()", true);
          if (Array.isArray(disabledRaw)) disabledForHijack = disabledRaw;
        } catch (eDisabled) { log("hijack disabled list read failed", String(eDisabled && eDisabled.stack || eDisabled)); }
        const collected = collectManifestHijackRules(hijackConfig.clientVersion || readClientVersion(), disabledForHijack);
        if (disabledForHijack.length) log("hijack disabled plugins filtered", { disabled: disabledForHijack, rules: collected.rules.length, skipped: collected.skipped.length });
        hijackState.manifestRulesSelected = collected.rules.length;
        hijackState.manifestRules = collected.rules.map((r) => ({ key: r.key, id: r.id, plugin: r.plugin, versionRange: r.versionRange, urlPrefix: r.urlPrefix, type: r.type, builtin: r.builtin || null, fromLength: typeof r.from === "string" ? r.from.length : null, toLength: typeof r.to === "string" ? r.to.length : null, codeLength: typeof r.code === "string" ? r.code.length : null }));
        hijackState.manifestSkipped = collected.skipped;
        if (collected.pluginErrors.length) hijackState.manifestPluginErrors = collected.pluginErrors;
        source = source.split("__OO_HIJACK_RULES_JSON__").join(JSON.stringify(collected.rules));
        hijackState.manifestRulesInjected = true; writeHijackState(); log("manifest hijack rules selected", hijackState.manifestRules);
      } catch (eCollect) { noteHijackError("collect manifest rules: " + String(eCollect && eCollect.stack || eCollect)); }
    }
    source += '\n' + readBootMaskSource();
    const res = await hijackSend(wc, 'Page.addScriptToEvaluateOnNewDocument', { source: source }, 5000);
    hijackState.addScriptResult = res ? JSON.parse(JSON.stringify(res)) : null; hijackState.sourceLength = source.length; writeHijackState(); log('startup script added', hijackState.addScriptResult);
    hijackState.reloadAt = Date.now(); writeHijackState();
    wc.reload();
    setTimeout(function () {
      if (hijackBlocking) { log('startup probe gate release'); hijackBlocking = false; }
      try { if (!hijackState.detached) { wc.debugger.detach(); hijackState.detached = true; writeHijackState(); } } catch (e) {}
    }, 2500);
  } catch (e) { noteHijackError('startup start: ' + String(e && e.stack || e)); hijackBlocking = false; try { wc.debugger.detach(); } catch (e2) {} }
}

async function startHijackProbe(wc) {
  if (hijackConfig && hijackConfig.mode === 'startup') return startStartupProbe(wc);
  hijackState = hijackState || {};
  hijackState.startedAt = Date.now(); hijackState.urlRegex = hijackConfig.urlRegex || null; hijackState.enabled = true; writeHijackState();
  log('hijack probe start', { urlRegex: hijackState.urlRegex });
  try {
    wc.debugger.attach('1.3');
    hijackState.attached = true; writeHijackState();
    await hijackSend(wc, 'Debugger.enable', {}, 5000); hijackState.debuggerEnabled = true; writeHijackState();
    const bp = await hijackSend(wc, 'Debugger.setBreakpointByUrl', { urlRegex: hijackConfig.urlRegex, lineNumber: 0, columnNumber: 0 }, 5000);
    hijackState.breakpoint = bp; writeHijackState();
    wc.debugger.on('message', function (_event, method, params) {
      if (method === 'Debugger.scriptParsed') {
        const pu = params && params.url || '';
        try { if (hijackConfig && hijackConfig.urlRegex && pu && new RegExp(hijackConfig.urlRegex).test(pu)) { hijackState.lastParsedScriptId = params.scriptId; hijackState.lastParsedUrl = pu; hijackState.lastParsedAt = Date.now(); writeHijackState(); log('hijack scriptParsed', { scriptId: params.scriptId, url: pu }); } } catch (e) {}
        return;
      }
      if (method === 'Debugger.paused') { handleHijackPause(wc, params || {}).catch(function (e) { noteHijackError('handle pause: ' + String(e && e.stack || e)); }); }
    });
    hijackState.reloadAt = Date.now(); writeHijackState();
    wc.reload();
    hijackNoPauseTimer = setTimeout(function () {
      if (hijackPauseSeen || !hijackBlocking) return;
      noteHijackError('no Debugger.paused within 8000ms after reload');
      try { wc.debugger.detach(); } catch (e) {}
      hijackBlocking = false;
    }, 8000);
  } catch (e) { noteHijackError('start: ' + String(e && e.stack || e)); hijackBlocking = false; }
}


function transformPluginCode(code) {
  code = code.split('(0, import_react3.createElement)').join('window.React.createElement');
  code = code.split('import_react2.default.createElement').join('window.React.createElement');
  code = code.split('import_react.default.createContext').join('window.React.createContext');
  return code;
}

function readPluginInput(zipPath, index) {
  const entries = readZipEntries(fs.readFileSync(zipPath));
  if (!entries['manifest.json']) throw new Error('manifest.json missing');
  const manifest = JSON.parse(entries['manifest.json'].toString('utf8'));
  if (Number(manifest.manifest_version) === 2) return null; // v2 has its own scanner (readV2PluginInputs)
  if (manifest.manifest_version !== 1) throw new Error('not a BetterNCM manifest v1 package');
  const injects = manifest.injects && manifest.injects.Main;
  const files = Array.isArray(injects) ? injects : (injects ? [injects] : [{ file: 'main.js' }]);
  let file = files[0] && files[0].file ? files[0].file : 'main.js';
  const norm = (x) => String(x).replace(/^\.\//, '').replace(/\\/g, '/');
  if (!entries[file]) { const n = norm(file); const k = Object.keys(entries).find((x) => norm(x) === n); if (k) file = k; }
  if (!entries[file]) throw new Error('inject file missing from zip: ' + file);
  let code = transformPluginCode(entries[file].toString('utf8'));
  const fallbackSlug = path.basename(zipPath).replace(/\.plugin$/i, '').replace(/^\d+[-_]/, '').replace(/-\d[\w.-]*$/, '') || manifest.name;
  const slug = String(manifest.slug || fallbackSlug || manifest.name || ('plugin-' + index));
  return { index, zipPath, zipName: path.basename(zipPath), slug, name: manifest.name || slug, version: manifest.version, manifest, code, file, entries };
}

// Open Orpheus 0.22.3/0.22.4 keeps its Chromium profile in <data>/userdata; adapter-owned data sits beside it at <data>/extrancm-openorheus.
function pluginInputDir() { return userPluginsDir({ env: process.env, userData: path.dirname(app.getPath('userData')) }); }
function pluginUnpackedDir() { return adapterUnpackedDir({ env: process.env, userData: path.dirname(app.getPath('userData')) }); }

function readJsonFileSafe(file) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } }
function listUserPluginFileNames() {
  try {
    return fs.readdirSync(pluginInputDir(), { withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.plugin$/i.test(entry.name))
      .map((entry) => entry.name).sort();
  } catch { return []; }
}
function configStatusSnapshot() {
  let resultMtime = null;
  let v2ResultMtime = null;
  try { resultMtime = fs.statSync(RESULTS_FILE).mtimeMs; } catch {}
  try { v2ResultMtime = fs.statSync(RESULTS_V2_FILE).mtimeMs; } catch {}
  return buildConfigStatus({
    metadata: readJsonFileSafe(path.join(HERE, 'metadata.json')) || {},
    guard: readJsonFileSafe(GUARD_FILE),
    results: readJsonFileSafe(RESULTS_FILE),
    resultMtime,
    v2Results: readJsonFileSafe(RESULTS_V2_FILE),
    v2ResultMtime,
    pluginFiles: listUserPluginFileNames(),
    active,
    injected,
    startedAt: activatedAt,
    now: Date.now(),
    paths: { pluginDir: HERE, userPluginsDir: pluginInputDir(), logFile: LOG_FILE, resultsFile: RESULTS_FILE, resultsV2File: RESULTS_V2_FILE },
  });
}
function registerConfigBridge() {
  if (configBridgeRegistered) return;
  try { ipcMain.removeHandler(CONFIG_STATUS_CHANNEL); ipcMain.removeHandler(CONFIG_ACTION_CHANNEL); } catch {}
  ipcMain.handle(CONFIG_STATUS_CHANNEL, () => configStatusSnapshot());
  ipcMain.handle(CONFIG_ACTION_CHANNEL, async (_event, action) => {
    try {
      if (action === 'open-plugins-dir') {
        const dir = pluginInputDir();
        fs.mkdirSync(dir, { recursive: true });
        const err = await shell.openPath(dir);
        return err ? { ok: false, error: String(err) } : { ok: true };
      }
      if (action === 'open-log') {
        if (fs.existsSync(LOG_FILE)) shell.showItemInFolder(LOG_FILE);
        else {
          fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
          const err = await shell.openPath(path.dirname(LOG_FILE));
          if (err) return { ok: false, error: String(err) };
        }
        return { ok: true };
      }
      if (action === 'open-repo') {
        let meta = {}; try { meta = JSON.parse(fs.readFileSync(path.join(HERE, 'metadata.json'), 'utf8')); } catch {}
        const url = resolveRepoUrl(meta);
        await shell.openExternal(url);
        log('open-repo', { url });
        return { ok: true };
      }
      if (action === 'open-manager') {
        const result = await openExtraNcmManager({ hintFile: path.join(HERE, MANAGER_HINT_FILE) });
        if (!result || result.ok !== true) return { ok: false, error: (result && result.error) || '无法打开 ExtraNCM 管理器' };
        log('open-manager', result);
        return result;
      }
      return { ok: false, error: 'unsupported action: ' + String(action || '') };
    } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
  });
  configBridgeRegistered = true;
  log('config bridge registered');
}
function unregisterConfigBridge() {
  if (!configBridgeRegistered) return;
  try { ipcMain.removeHandler(CONFIG_STATUS_CHANNEL); ipcMain.removeHandler(CONFIG_ACTION_CHANNEL); } catch {}
  configBridgeRegistered = false;
  log('config bridge unregistered');
}

function controlGetState() {
  let mainPageUrl = null;
  let mainPageLoading = null;
  try { const wc = findMainWebContents(); if (wc) { mainPageUrl = wc.getURL(); mainPageLoading = wc.isLoading(); } } catch {}
  return { active, injected, tickCount, activatedAt: activatedAt ? new Date(activatedAt).toISOString() : null, mainPageUrl, mainPageLoading };
}
async function startControlBridge() {
  if (controlServer) return;
  try {
    let metadata = {};
    try { metadata = JSON.parse(fs.readFileSync(path.join(HERE, 'metadata.json'), 'utf8')); } catch {}
    controlServer = await startControlServer({
      adapterDir: HERE,
      adapterId: metadata.id || 'com.wmrasw.extrancm-openorpheus',
      adapterVersion: metadata.version || '',
      getState: controlGetState,
      reloadMain: controlReloadMain,
      setPluginEnabled: controlSetPluginEnabled,
      setPluginConfig: controlSetV2PluginConfig,
      pluginSecrets: controlV2SecretAction,
      resolveV2Asset: resolveV2Asset,
      openConfig: controlOpenConfig,
      uninstallPlugin: controlUninstallPlugin,
      cleanupStorageKeys: controlCleanupStorageKeys,
      restartApp: controlRestartApp,
      log,
    });
    log('control bridge available', { port: controlServer.port });
  } catch (e) {
    controlServer = null;
    log('control bridge start error', String(e && e.stack || e));
  }
}
async function stopControlBridge() {
  const server = controlServer;
  controlServer = null;
  if (!server) return;
  try { await server.stop(); } catch (e) { log('control bridge stop error', String(e && e.stack || e)); }
}
async function controlReloadMain() {
  if (!active) throw new Error('适配器未激活');
  const wc = findMainWebContents();
  if (!wc) throw new Error('未找到 Open Orpheus 主页面');
  watchForReload(wc);
  wc.reload();
  log('control: reload main page requested');
  return { requested: true };
}
async function controlSetV2PluginConfig(slug, config) {
  if (!active) throw new Error('适配器未激活');
  if (typeof slug !== 'string' || !/^[A-Za-z0-9._-]{1,120}$/.test(slug)) throw new Error('插件 slug 无效');
  if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('config 必须是对象');
  const results = readJsonFileSafe(RESULTS_V2_FILE);
  const known = !!(results && Array.isArray(results.pluginResults) && results.pluginResults.some((p) => p && p.slug === slug));
  if (!known) throw new Error('v2 插件不在最近一次加载结果中: ' + slug);
  const wc = findMainWebContents();
  if (!wc) throw new Error('未找到 Open Orpheus 主页面');
  const payload = JSON.stringify({ slug, config });
  const script = "(function(){const c=window.__bnmCompatV2;if(!c||typeof c.setConfig!=='function')return {ok:false,error:'v2 兼容层尚未注入，请等待主页面加载完成后重试'};const q=" + payload + ";try{if(!c.records||!c.records[q.slug]||!c.records[q.slug].ctx)return {ok:true,notLoaded:true};const ok=c.setConfig(q.slug,q.config);return {ok:ok===true,notLoaded:false};}catch(e){return {ok:false,error:String(e&&e.message||e)}}})()";
  let res = null;
  try { res = await wc.executeJavaScript(script, true); } catch (e) { throw new Error('保存 v2 插件配置失败: ' + String(e && e.message || e)); }
  if (!res || res.ok !== true) throw new Error((res && res.error) || '保存 v2 插件配置失败');
  try { getAppConfigStore().write('plugin.' + slug, config); } catch (e) { throw new Error('写入 v2 插件配置失败: ' + String(e && e.message || e)); }
  try {
    if (results && Array.isArray(results.pluginResults)) {
      for (const pr of results.pluginResults) if (pr && pr.slug === slug) pr.config = config;
    }
    fs.writeFileSync(RESULTS_V2_FILE, JSON.stringify(results, null, 2), 'utf8');
  } catch (e) { log('v2 config results write error', String(e && e.stack || e)); }
  log('control: v2 plugin config saved', { slug, loaded: res.notLoaded !== true });
  return { ok: true, slug, config, loaded: res.notLoaded !== true };
}

function controlV2SecretAction(slug, op, name, value) {
  const safe = requireV2Permission(slug, 'secrets');
  if (op === 'list') return { ok: true, keys: getV2Secrets().list(safe) };
  if (op === 'set') { if (typeof name !== 'string' || !name) throw new Error('缺少密钥名'); getV2Secrets().set(safe, name, String(value == null ? '' : value)); return { ok: true, name, saved: true }; }
  if (op === 'remove') { if (typeof name !== 'string' || !name) throw new Error('缺少密钥名'); getV2Secrets().remove(safe, name); return { ok: true, name, removed: true }; }
  throw new Error('未知 secrets 操作: ' + String(op || ''));
}

async function controlSetPluginEnabled(slug, enabled) {
  if (!active) throw new Error('适配器未激活');
  if (typeof slug !== 'string' || !/^[A-Za-z0-9._-]{1,120}$/.test(slug)) throw new Error('插件 slug 无效');
  const results = readJsonFileSafe(RESULTS_FILE);
  const known = !!(results && Array.isArray(results.pluginResults) && results.pluginResults.some((p) => p && p.slug === slug));
  const v2results = readJsonFileSafe(RESULTS_V2_FILE);
  const knownV2 = !!(v2results && Array.isArray(v2results.pluginResults) && v2results.pluginResults.some((p) => p && p.slug === slug));
  if (!known && !knownV2) throw new Error('插件不在最近一次加载结果中: ' + slug);
  const wc = findMainWebContents();
  if (!wc) throw new Error('未找到 Open Orpheus 主页面');
  if (knownV2 && !known) {
    const v2payload = JSON.stringify({ slug, enabled: enabled === true });
    const v2script = "(function(){const c=window.__bnmCompatV2;if(!c||typeof c.enablePlugin!=='function'||typeof c.disablePlugin!=='function')return {ok:false,error:'v2 兼容层尚未注入，请等待主页面加载完成后重试'};const q=" + v2payload + ";try{if(q.enabled){c.enablePlugin(q.slug);}else{c.disablePlugin(q.slug);}return {ok:true,disabled:(c.getDisabledPlugins?c.getDisabledPlugins():[])};}catch(e){return {ok:false,error:String(e&&e.message||e)}}})()";
    let v2res = null;
    try { v2res = await wc.executeJavaScript(v2script, true); } catch (e) { throw new Error('切换 v2 插件状态失败: ' + String(e && e.message || e)); }
    if (!v2res || v2res.ok !== true) throw new Error((v2res && v2res.error) || '切换 v2 插件状态失败');
    if (enabled !== true) { stopV2PluginProcesses(slug); stopV2OverlayForSlug(slug); }
    watchForReload(wc);
    wc.reload();
    log('control: v2 plugin state changed', { slug, enabled: enabled === true, disabled: v2res.disabled || [] });
    return { slug, enabled: enabled === true, reloading: true };
  }
  const payload = JSON.stringify({ slug, enabled: enabled === true });
  const script = "(async()=>{const c=window.__bnmCompat;if(!c||typeof c.enablePlugin!=='function'||typeof c.disablePlugin!=='function')return {ok:false,error:'兼容层尚未注入，请等待主页面加载完成后重试'};const q=" + payload + ";try{if(q.enabled){c.enablePlugin(q.slug);}else{const r=await c.disablePlugin(q.slug);if(r&&r.ok===false&&r.reason!=='already-unloaded'&&r.reason!=='not-found')return {ok:false,error:String(r.reason||'unload failed')};}return {ok:true,disabled:(c.getDisabledPlugins?c.getDisabledPlugins():[])};}catch(e){return {ok:false,error:String(e&&e.message||e)}}})()";
  let res = null;
  try { res = await wc.executeJavaScript(script, true); } catch (e) { throw new Error('切换插件状态失败: ' + String(e && e.message || e)); }
  if (!res || res.ok !== true) throw new Error((res && res.error) || '切换插件状态失败');
  if (enabled !== true) { stopV2PluginProcesses(slug); stopV2OverlayForSlug(slug); }
  watchForReload(wc);
  wc.reload();
  log('control: plugin state changed', { slug, enabled: enabled === true, disabled: res.disabled || [] });
  return { slug, enabled: enabled === true, reloading: true };
}

async function controlUninstallPlugin(slug, keepData) {
  if (!active) throw new Error('适配器未激活');
  if (typeof slug !== 'string' || !/^[A-Za-z0-9._-]{1,120}$/.test(slug)) throw new Error('插件 slug 无效');
  stopV2PluginProcesses(slug);
  stopV2OverlayForSlug(slug);
  const wc = findMainWebContents();
  if (!wc) throw new Error('未找到 Open Orpheus 主页面');
  const v2res0 = readJsonFileSafe(RESULTS_V2_FILE);
  const knownV2 = !!(v2res0 && Array.isArray(v2res0.pluginResults) && v2res0.pluginResults.some((p) => p && p.slug === slug));
  if (knownV2) {
    const v2script = "(async()=>{const c=window.__bnmCompatV2;if(!c||typeof c.uninstallPlugin!=='function')return {ok:false,error:'v2 兼容层卸载清理尚未注入'};try{return await c.uninstallPlugin(" + JSON.stringify(slug) + ", " + JSON.stringify(keepData === true) + ");}catch(e){return {ok:false,error:String(e&&e.message||e)}}})()";
    const v2res = await wc.executeJavaScript(v2script, true);
    if (!v2res || v2res.ok !== true) throw new Error((v2res && v2res.error) || 'v2 插件状态清理失败');
    let appConfigCleared = false, v2DataCleared = false, v2SecretsCleared = false;
    if (keepData !== true) {
      try { getAppConfigStore().write('plugin.' + slug, undefined); appConfigCleared = true; }
      catch (e) { log('v2 plugin app config cleanup error', String(e && e.stack || e)); }
      try { getV2FsService().clear(slug); v2DataCleared = true; }
      catch (e) { log('v2 plugin data cleanup error', String(e && e.stack || e)); }
      try { getV2Secrets().removeNamespace(slug); v2SecretsCleared = true; }
      catch (e) { log('v2 plugin secrets cleanup error', String(e && e.stack || e)); }
    }
    log('control: v2 plugin uninstall cleanup', { slug, keepData: keepData === true, hooks: v2res.uninstallHookCount || 0, unloaded: !!v2res.unloaded, removedKeys: Array.isArray(v2res.removedKeys) ? v2res.removedKeys.length : 0, appConfigCleared, v2DataCleared, v2SecretsCleared });
    return v2res;
  }
  const script = "(async()=>{const c=window.__bnmCompat;if(!c||typeof c.uninstallPlugin!=='function')return {ok:false,error:'兼容层卸载清理尚未注入'};try{return await c.uninstallPlugin(" + JSON.stringify(slug) + ", " + JSON.stringify(keepData === true) + ");}catch(e){return {ok:false,error:String(e&&e.message||e)}}})()";
  const res = await wc.executeJavaScript(script, true);
  if (!res || res.ok !== true) throw new Error((res && res.error) || '插件状态清理失败');
  log('control: plugin uninstall cleanup', { slug, keepData: keepData === true, hooks: res.uninstallHookCount || 0, unloaded: !!res.unloaded, removedKeys: Array.isArray(res.removedKeys) ? res.removedKeys.length : 0, residueKeys: Array.isArray(res.residueKeys) ? res.residueKeys.length : 0 });
  return res;
}

async function controlCleanupStorageKeys(slug, keys) {
  if (!active) throw new Error('适配器未激活');
  if (typeof slug !== 'string' || !/^[A-Za-z0-9._-]{1,120}$/.test(slug)) throw new Error('插件 slug 无效');
  if (!Array.isArray(keys) || !keys.length || keys.length > 500 || keys.some((k) => typeof k !== 'string' || !k || k.length > 500)) throw new Error('待清理的 key 列表无效');
  const wc = findMainWebContents();
  if (!wc) throw new Error('未找到 Open Orpheus 主页面');
  const script = "(function(){var keys=" + JSON.stringify(keys) + ";var removed=[],errors=[];keys.forEach(function(k){try{localStorage.removeItem(k);removed.push(k)}catch(e){errors.push({key:k,error:String(e&&e.message||e)})}});return {ok:true,removed:removed,errors:errors};})()";
  const res = await wc.executeJavaScript(script, true);
  if (!res || res.ok !== true) throw new Error((res && res.error) || '清理残留失败');
  log('control: plugin storage residue cleanup', { slug, requested: keys.length, removed: Array.isArray(res.removed) ? res.removed.length : 0, errors: Array.isArray(res.errors) ? res.errors.length : 0 });
  return res;
}

async function controlOpenConfig(slug) {
  if (!active) throw new Error('适配器未激活');
  if (typeof slug !== 'string' || !/^[A-Za-z0-9._-]{1,120}$/.test(slug)) throw new Error('插件 slug 无效');
  const results = readJsonFileSafe(RESULTS_FILE);
  const known = !!(results && Array.isArray(results.pluginResults) && results.pluginResults.some((p) => p && p.slug === slug));
  if (!known) throw new Error('插件不在最近一次加载结果中: ' + slug);
  const wc = findMainWebContents();
  if (!wc) throw new Error('未找到 Open Orpheus 主页面');
  const payload = JSON.stringify({ slug });
  const script = "(async()=>{const c=window.__bnmCompat;if(!c||!c.configHost||typeof c.configHost.open!=='function')return {ok:false,error:'兼容层配置宿主尚未注入，请等待主页面加载完成后重试'};try{const q=" + payload + ";c.configHost.open(q.slug);await new Promise(r=>setTimeout(r,60));return {ok:true,opened:!!(c.configHost.isOpen&&c.configHost.isOpen()),snapshot:c.configHost.getSnapshot?c.configHost.getSnapshot():null};}catch(e){return {ok:false,error:String(e&&e.message||e)}}})()";
  let res = null;
  try { res = await wc.executeJavaScript(script, true); } catch (e) { throw new Error('打开配置失败: ' + String(e && e.message || e)); }
  if (!res || res.ok !== true) throw new Error((res && res.error) || '打开配置失败');
  try { const win = BrowserWindow.fromWebContents(wc); if (win) { try { if (win.isMinimized && win.isMinimized()) win.restore(); } catch {} win.show(); win.focus(); } } catch {}
  log('control: plugin config requested', { slug, opened: res.opened === true });
  return { slug, opened: res.opened !== false, snapshot: res.snapshot || null };
}

let controlRestartRequested = false;
async function controlRestartApp() {
  if (!active) throw new Error('适配器未激活');
  if (controlRestartRequested) return { restarting: true, alreadyRequested: true, pid: process.pid };
  controlRestartRequested = true;
  stopAllV2PluginProcesses();
  stopAllV2Overlays();
  log('control: app restart requested', { pid: process.pid });
  setTimeout(async () => {
    try { await stopControlBridge(); } catch {}
    try { app.relaunch(); } catch (e) { log('control: app relaunch failed', String(e && e.stack || e)); try { controlRestartRequested = false; await startControlBridge(); } catch {} return; }
    app.exit(0);
  }, 350);
  return { restarting: true, pid: process.pid };
}

function readPluginInputs() {
  const dir = pluginInputDir();
  let zipPaths = [];
  if (fs.existsSync(dir)) {
    zipPaths = fs.readdirSync(dir)
      .filter((f) => { if (!/\.plugin$/i.test(f)) return false; try { return fs.statSync(path.join(dir, f)).isFile(); } catch { return false; } })
      .sort()
      .map((f) => path.join(dir, f));
  }
  const list = []; const errors = []; const seen = new Map();
  for (let i = 0; i < zipPaths.length; i++) {
    let item = null;
    try { item = readPluginInput(zipPaths[i], i); } catch (e) { errors.push({ zip: path.basename(zipPaths[i]), error: String(e && e.message || e) }); continue; }
    if (!item) continue; // manifest_version 2 -> v2 path
    if (seen.has(item.slug)) { errors.push({ zip: item.zipName, error: 'duplicate slug: ' + item.slug + ' (already from ' + seen.get(item.slug) + ')' }); continue; }
    seen.set(item.slug, item.zipName);
    try { item.pluginPath = extractPlugin(item.entries, String(i).padStart(2, '0') + '-' + item.slug); } catch (e) { errors.push({ zip: item.zipName, error: 'extract: ' + String(e && e.message || e) }); continue; }
    delete item.entries;
    list.push(item);
  }
  return { list, errors, directory: dir };
}

function extractPlugin(entries, slug) {
  const root = path.join(pluginUnpackedDir(), String(slug).replace(/[^a-zA-Z0-9._-]/g, '_'));
  fs.rmSync(root, { recursive: true, force: true });
  fs.mkdirSync(root, { recursive: true });
  for (const [name, data] of Object.entries(entries)) {
    const rel = String(name).replace(/\\/g, '/').replace(/^\.\//, '');
    if (!rel || rel.includes('..') || path.isAbsolute(rel)) continue;
    const dest = path.join(root, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, data);
  }
  return root;
}

function parseClientVersionText(text) {
  const version = /version\s*:\s*["']([^"']+)["']/.exec(text || '');
  const build = /build\s*:\s*["']([^"']+)["']/.exec(text || '');
  return version && build ? version[1] + '.' + build[1] : null;
}

function readClientVersionStrict() {
  const roots = [];
  try { roots.push(app.getAppPath()); } catch {}
  try { roots.push(path.join(process.resourcesPath, 'app.asar')); } catch {}
  for (const root of roots) {
    try { const v = JSON.parse(fs.readFileSync(path.join(root, 'versions.json'), 'utf8')); if (v && v.version && v.build) return v.version + '.' + v.build; } catch {}
    try {
      const dir = path.join(root, '.vite', 'build');
      const names = fs.readdirSync(dir).filter((n) => /^versions-.*\.js$/.test(n));
      for (const name of names) {
        const parsed = parseClientVersionText(fs.readFileSync(path.join(dir, name), 'utf8'));
        if (parsed) return parsed;
      }
    } catch {}
  }
  return null;
}

function readClientVersion() { return readClientVersionStrict() || '3.1.44.205670'; }

function vparse(v) { return String(v || "").replace(/^v/, "").split(/[.\-+]/).map((x) => parseInt(x, 10) || 0); }
function vcmp(a, b) { const n = Math.max(a.length, b.length); for (let i = 0; i < n; i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; }
function versionSatisfies(version, range) {
  let s = String(range || "").trim(); if (!s) return true;
  s = s.replace(/(>=|<=|>|<|==|=|\^|~)\s+/g, "$1");
  const parts = s.split(/\s+/);
  for (const tok of parts) {
    const m = tok.match(/^(>=|<=|>|<|==|=|\^|~)?v?(\d+(?:\.\d+)*)$/);
    if (!m) return false;
    const op = m[1] || "="; const a = vparse(version); const b = vparse(m[2]); const c = vcmp(a, b);
    if (op === ">=") { if (!(c >= 0)) return false; } else if (op === "<=") { if (!(c <= 0)) return false; } else if (op === ">") { if (!(c > 0)) return false; } else if (op === "<") { if (!(c < 0)) return false; } else if (op === "=" || op === "==") { if (c !== 0) return false; } else if (op === "^") { if (c < 0 || a[0] !== b[0]) return false; } else if (op === "~") { if (c < 0 || a[0] !== b[0] || (a[1] || 0) !== (b[1] || 0)) return false; } else return false;
  }
  return true;
}
function loadHijackBuiltins() {
  const candidates = [path.join(HERE, 'hijack-builtins.json')];
  for (const f of candidates) { try { if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) {} }
  return {};
}
function collectManifestHijackRules(clientVersion, disabledSlugs) {
  const agg = readPluginInputs(); const rules = []; const skipped = []; const builtins = loadHijackBuiltins();
  const disabled = new Set(Array.isArray(disabledSlugs) ? disabledSlugs.map(String) : []);
  for (const plugin of agg.list) {
    if (disabled.has(plugin.slug)) { skipped.push({ plugin: plugin.slug, reason: "plugin-disabled" }); continue; }
    const h = plugin.manifest && plugin.manifest.hijacks;
    if (!h || typeof h !== "object") continue;
    for (const [range, urlMap] of Object.entries(h)) {
      if (!versionSatisfies(clientVersion, range)) { skipped.push({ plugin: plugin.slug, range, reason: "version-not-match" }); continue; }
      if (!urlMap || typeof urlMap !== "object") continue;
      for (const [prefix, rule] of Object.entries(urlMap)) {
        if (!rule || typeof rule !== "object") continue;
        let type = String(rule.type || "replace");
        let from = rule.from; let to = rule.to; let builtinName = null;
        const br = rule.rule || rule.builtin || null;
        if (typeof br === "string" && br.indexOf("builtin:") === 0) { builtinName = br; const b = builtins[br]; if (!b) { skipped.push({ plugin: plugin.slug, range, prefix, id: rule.id || null, reason: "missing-builtin:" + br }); continue; } type = String(b.type || "replace"); from = b.from; to = b.to; }
        let code = null;
        if (type === "replace" || type === "regex") {
          if (typeof from !== "string" || !from || typeof to !== "string") { skipped.push({ plugin: plugin.slug, range, prefix, id: rule.id || null, reason: "invalid-" + type }); continue; }
        } else if (type === "prepend" || type === "append") {
          code = rule.code; if (typeof code !== "string" || !code) { skipped.push({ plugin: plugin.slug, range, prefix, id: rule.id || null, reason: "missing-code" }); continue; }
          from = null; to = null;
        } else { skipped.push({ plugin: plugin.slug, range, prefix, id: rule.id || null, reason: "unsupported:" + type }); continue; }
        const key = plugin.slug + "::" + (rule.id || builtinName || (prefix + "::" + rules.length));
        rules.push({ key, id: rule.id || builtinName || null, builtin: builtinName, plugin: plugin.slug, versionRange: range, urlPrefix: prefix, type, from, to, code });
      }
    }
  }
  return { rules, skipped, pluginErrors: agg.errors || [] };
}
function stringList(value) { return Array.isArray(value) ? value.filter((x) => typeof x === 'string' && x) : []; }

function sortPluginInputs(list) {
  const items = (Array.isArray(list) ? list : []).filter((p) => p && p.slug);
  const index = new Map(); items.forEach((p, i) => { if (!index.has(p.slug)) index.set(p.slug, i); });
  const prereqs = new Map(); items.forEach((p) => prereqs.set(p.slug, new Set()));
  const missing = new Set();
  function addPrereq(slug, dep) { if (!slug || !dep || slug === dep) return; if (!prereqs.has(dep)) { missing.add(dep); return; } prereqs.get(slug).add(dep); }
  items.forEach((p) => {
    const m = p.manifest || {};
    stringList(m.loadAfter).concat(stringList(m.requirements)).forEach((dep) => addPrereq(p.slug, dep));
    stringList(m.loadBefore).forEach((target) => addPrereq(target, p.slug));
  });
  const remaining = items.slice(); const done = new Set(); const result = []; let cyclic = [];
  while (remaining.length) {
    let pick = -1;
    for (let i = 0; i < remaining.length; i++) {
      const p = remaining[i];
      const pending = Array.from(prereqs.get(p.slug) || []).filter((dep) => !done.has(dep));
      if (pending.length === 0) { pick = i; break; }
    }
    if (pick < 0) { cyclic = remaining.map((p) => p.slug); remaining.forEach((p) => result.push(p)); break; }
    const p = remaining.splice(pick, 1)[0]; done.add(p.slug); result.push(p);
  }
  const warnings = [];
  if (cyclic.length) warnings.push({ kind: 'cycle', slugs: cyclic.slice() });
  if (missing.size) warnings.push({ kind: 'missing', slugs: Array.from(missing) });
  return { order: result, cyclic, missing: Array.from(missing), warnings, scanned: items.map((p) => p.slug), sorted: result.map((p) => p.slug) };
}


// ---- v2 plugins (M1): separate scanner + bootstrap while v1 paths above stay unchanged ----
function readV2PluginInputs() {
  const dir = pluginInputDir();
  let zipPaths = [];
  if (fs.existsSync(dir)) {
    zipPaths = fs.readdirSync(dir)
      .filter((f) => { if (!/\.plugin$/i.test(f)) return false; try { return fs.statSync(path.join(dir, f)).isFile(); } catch { return false; } })
      .sort()
      .map((f) => path.join(dir, f));
  }
  const list = []; const errors = []; const seen = new Map();
  for (let i = 0; i < zipPaths.length; i++) {
    let item = null;
    try { item = readV2PluginInput(zipPaths[i], i); }
    catch (e) {
      if (e && e.code === 'NOT_V2') continue;
      errors.push({ zip: path.basename(zipPaths[i]), error: String(e && e.message || e) });
      continue;
    }
    if (seen.has(item.slug)) { errors.push({ zip: item.zipName, error: 'duplicate v2 slug: ' + item.slug + ' (already from ' + seen.get(item.slug) + ')' }); continue; }
    seen.set(item.slug, item.zipName);
    try { item.pluginPath = extractPlugin(item.entries, String(i).padStart(2, '0') + '-' + item.slug); }
    catch (e) { errors.push({ zip: item.zipName, error: 'extract v2: ' + String(e && e.message || e) }); continue; }
    delete item.entries;
    list.push(item);
  }
  return { list, errors, directory: dir };
}

function readV2Config(rec) {
  let saved = null;
  try { saved = getAppConfigStore().read('plugin.' + rec.slug, null); } catch (e) {}
  const defaults = configDefaultsFromSchema(rec.configSchema);
  return Object.assign({}, defaults, (saved && typeof saved === 'object' && !Array.isArray(saved)) ? saved : {});
}

function readV2Bootstrap() {
  bootV2PluginCount = 0;
  v2PermissionSnapshot = new Map();
  v2CapabilitySnapshot = new Map();
  v2CapabilityRoots = new Map();
  v2BinarySnapshot = new Map();
  const loaded = readV2PluginInputs();
  if (!loaded.list.length) { try { fs.rmSync(RESULTS_V2_FILE, { force: true }); } catch (e) {} return ''; }
  const ordered = sortPluginInputs(loaded.list).order;
  bootV2PluginCount = ordered.length;
  const meta = readJsonFileSafe(path.join(HERE, 'metadata.json')) || {};
  const clientVersion = readClientVersion();
  const plugins = ordered.map((p) => {
    let blockedError = null;
    const unsupportedPerms = unsupportedV2Permissions(p.permissions);
    if (unsupportedPerms.length) blockedError = 'v2 权限暂未支持: ' + unsupportedPerms.join(', ');
    else blockedError = engineErrorForV2(p, clientVersion);
    return {
      slug: p.slug, name: p.name, version: p.version, type: p.type, slots: p.slots,
      manifest: p.manifest, manifestVersion: 2, apiVersion: 2,
      engines: p.engines, permissions: p.permissions, configSchema: p.configSchema, configPage: p.configPage,
      binaries: Array.isArray(p.binaries) ? p.binaries : [],
      config: readV2Config(p), code: p.code, entry: p.entry, file: p.file, pluginPath: p.pluginPath, blockedError,
    };
  });
  v2PermissionSnapshot = new Map(plugins.map((p) => [p.slug, Array.isArray(p.permissions) ? p.permissions.slice() : []]));
  v2BinarySnapshot = new Map(plugins.map((p) => [p.slug, Array.isArray(p.binaries) ? p.binaries.slice() : []]));
  for (const p of plugins) { p.capability = randomBytes(16).toString('hex'); v2CapabilitySnapshot.set(p.capability, p.slug); if (p.pluginPath) v2CapabilityRoots.set(p.capability, p.pluginPath); }
  const assetBaseUrl = controlServer && controlServer.port ? ('http://127.0.0.1:' + controlServer.port + '/v1/assets/') : '';
  for (const p of plugins) { p.configPageUrl = (p.configPage && assetBaseUrl) ? (assetBaseUrl + p.capability + '/' + String(p.configPage).split('/').map(encodeURIComponent).join('/')) : ''; }
  const input = { adapterVersion: String(meta.version || ''), hostVersion: app.getVersion(), clientVersion, epoch: pageEpoch, assetBaseUrl, plugins, errors: loaded.errors };
  let guardSource = '';
  try { guardSource = fs.readFileSync(path.join(HERE, 'v2-compat-guard.js'), 'utf8'); } catch (e) { log('v2 guard source missing', String(e && e.message || e)); }
  let layersSource = '';
  try { layersSource = fs.readFileSync(path.join(HERE, 'v2-layers.js'), 'utf8'); } catch (e) { log('v2 layers source missing', String(e && e.message || e)); }
  let pagesSource = '';
  try { pagesSource = fs.readFileSync(path.join(HERE, 'v2-pages.js'), 'utf8'); } catch (e) { log('v2 pages source missing', String(e && e.message || e)); }
  let nativeMenuSource = '';
  try { nativeMenuSource = fs.readFileSync(path.join(HERE, 'native-menu-v2.js'), 'utf8'); } catch (e) { log('v2 menu source missing', String(e && e.message || e)); }
  let audioSource = '';
  try { audioSource = fs.readFileSync(path.join(HERE, 'v2-audio.js'), 'utf8'); } catch (e) { log('v2 audio source missing', String(e && e.message || e)); }
  const bootstrap = fs.readFileSync(path.join(HERE, 'bootstrap-v2.js'), 'utf8');
  log('v2 plugin inputs', { directory: loaded.directory, count: plugins.length, plugins: plugins.map((p) => ({ slug: p.slug, version: p.version, blocked: p.blockedError || null })), errors: loaded.errors });
  return 'window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + guardSource + '\n' + layersSource + '\n' + pagesSource + '\n' + nativeMenuSource + '\n' + audioSource + '\n' + bootstrap;
}

function readBootstrap(pageUrl) {
  const loaded = readPluginInputs();
  // A fresh install has no v1 .plugin files yet. That is a valid, loaded-0 state:
  // still run the empty bootstrap so the page is marked injected and alpha-results is written.
  const bootstrap = fs.readFileSync(path.join(HERE, 'bootstrap-multi.js'), 'utf8');
  const orderInfo = sortPluginInputs(loaded.list);
  let sortedPlugins = orderInfo.order;
  const page = pageInfo(pageUrl || 'orpheus://orpheus/pub/app.html');
  const isExtraPage = !!pageUrl;
  const pageErrors = [];
  if (isExtraPage) {
    // Official parity: inject exactly the scripts whose manifest.injects entry matches this page (subApp etc.).
    const matched = [];
    for (const plugin of sortedPlugins) {
      const files = injectFilesForPage(plugin.manifest, page.href);
      if (!files.length) continue;
      const codes = [];
      for (const file of files) {
        try { codes.push(transformPluginCode(fs.readFileSync(path.join(plugin.pluginPath, file), 'utf8'))); }
        catch (e) { pageErrors.push({ slug: plugin.slug, file: file, error: String(e && e.message || e) }); }
      }
      if (!codes.length) continue;
      matched.push(Object.assign({}, plugin, { code: codes.join('\n;\n'), file: files[0], pageFiles: files }));
    }
    if (!matched.length) { log('page injects: no plugin entry for extra page', { pageUrl: page.href, pageTarget: page.target, errors: pageErrors }); return null; }
    sortedPlugins = matched;
  }
  bootV1PluginCount = isExtraPage ? 0 : sortedPlugins.length;
  const bootV2Count = isExtraPage ? 0 : Math.max(0, Number(bootV2PluginCount) || 0);
  const first = sortedPlugins[0] || null;
  let configHostCss = '';
  try { configHostCss = fs.readFileSync(path.join(HERE, 'config-host.css'), 'utf8'); } catch (e) { log('config-host.css read error', String(e)); }
  let managerHint = null; try { managerHint = JSON.parse(fs.readFileSync(path.join(HERE, MANAGER_HINT_FILE), 'utf8')); } catch {}
  let managerHostUrl = ''; try { const rt = JSON.parse(fs.readFileSync(managerHint.runtimeFile, 'utf8')); if (rt && rt.hostPort) managerHostUrl = 'http://127.0.0.1:' + rt.hostPort; } catch {}
  let adapterMeta = {}; try { adapterMeta = JSON.parse(fs.readFileSync(path.join(HERE, 'metadata.json'), 'utf8')); } catch {}
  const input = {
    clientVersion: readClientVersion(),
    hostVersion: app.getVersion(),
    dataPath: app.getPath('userData'),
    pluginPath: first ? first.pluginPath : '',
    pluginDirectory: loaded.directory,
    plugins: sortedPlugins,
    bootBase: bootV1PluginCount,
    bootTotal: bootV1PluginCount + bootV2Count,
    loadErrors: isExtraPage ? loaded.errors.concat(pageErrors) : loaded.errors,
    loadOrderInfo: { scanned: orderInfo.scanned, sorted: orderInfo.sorted, cyclic: orderInfo.cyclic, missing: orderInfo.missing, warnings: orderInfo.warnings },
    configHostCss: configHostCss,
    adapterVersion: String(adapterMeta.version || ''),
    managerVersion: String(managerHint && managerHint.managerVersion || ''),
    managerHostUrl: managerHostUrl,
    showClientPanel: !!(managerHint && managerHint.clientPanel === true),
    pagePath: page.pathname,
    pageTarget: page.target,
    epoch: pageEpoch,
  };
  log(isExtraPage ? 'extra page plugin inputs' : 'plugin inputs', { directory: loaded.directory, pageTarget: page.target, count: sortedPlugins.length, plugins: sortedPlugins.map((p) => ({ slug: p.slug, version: p.version, zip: p.zipName })), scanned: orderInfo.scanned, sorted: orderInfo.sorted, errors: input.loadErrors, orderWarnings: orderInfo.warnings });
  return bootstrap.split('__EXTRANCM_OPENORPHEUS_INPUT__').join(JSON.stringify(input));
}

function bridgePath(value) {
  return resolveV1BridgePath(value, app.getPath('userData'));
}

async function v2PickFile(slug, payload) {
  if (v2PickerBusy) throw new Error('已有文件选择框打开');
  v2PickerBusy = true;
  try {
    const accept = normalizeAccept(payload && payload.accept);
    const maxBytes = normalizeMaxBytes(payload && payload.maxBytes);
    const options = { properties: ['openFile'] };
    if (!accept.all) options.filters = [{ name: '支持的文件', extensions: Array.from(accept.extensions) }];
    const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
    const res = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options);
    const selected = !res.canceled && res.filePaths && res.filePaths[0] ? res.filePaths[0] : '';
    if (!selected) throw new Error('未选择文件');
    let st; try { st = fs.statSync(selected); } catch (e) { throw new Error('无法读取所选文件'); }
    if (!st.isFile()) throw new Error('所选路径不是文件');
    if (!extensionAllowed(selected, accept)) throw new Error('文件类型不在 accept 中');
    if (st.size > maxBytes) throw new Error('文件超过大小上限');
    return getV2FsService().importPickedFile(slug, selected, path.basename(selected));
  } finally { v2PickerBusy = false; }
}

async function handleV2OverlayAction(capability, action, payload) {
  const cap = String(capability || '');
  const slug = resolveV2Capability(cap, 'helper.overlay');
  const p = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};
  const svc = getV2OverlayService();
  if (action === 'showPage') {
    const page = String(p.page || '').replace(/\\/g, '/');
    if (!page || page.startsWith('/') || /^[A-Za-z]:[\\/]/.test(page) || page.split('/').indexOf('..') >= 0) throw new Error('非法 overlay 页面');
    const root = v2CapabilityRoots.get(cap);
    if (!root) throw new Error('v2 overlay 页面上下文无效');
    const resolved = resolvePluginAsset(root, page);
    if (!/\.html?$/i.test(resolved.file)) throw new Error('overlay 页面必须是 HTML 文件');
    if (!controlServer || !controlServer.port) throw new Error('overlay 资源服务不可用');
    const url = 'http://127.0.0.1:' + controlServer.port + '/v1/assets/' + cap + '/' + page.split('/').map(encodeURIComponent).join('/');
    return await svc.showPage(slug, url, page, p);
  }
  if (action === 'showText') return svc.showText(slug, p.text, p);
  if (action === 'updateText') return svc.updateText(slug, p.text, p);
  if (action === 'updatePage') return svc.updatePage(slug, p.data, p.id);
  if (action === 'setBounds') return svc.setBounds(slug, p, p.id);
  if (action === 'setOpacity') return svc.setOpacity(slug, p.opacity, p.id);
  if (action === 'setClickThrough') return svc.setClickThrough(slug, p.enabled === true, p.id);
  if (action === 'hide') return svc.hide(slug, p.id);
  if (action === 'show') return svc.show(slug, p.id);
  if (action === 'close') return svc.close(slug, p.id, p.reason);
  throw new Error('未知 overlay 操作: ' + action);
}

async function handleBridge(_event, payload) {
  const op = payload && typeof payload.op === 'string' ? payload.op : '';
  const args = payload && Array.isArray(payload.args) ? payload.args : [];
  bridgeCallCount++;
  if (op === 'netFetch') {
    const target = String(args[0] || '');
    if (!/^https?:\/\//i.test(target)) throw new Error('invalid url');
    const spec = args[1] && typeof args[1] === 'object' ? args[1] : {};
    const method = String(spec.method || 'GET').toUpperCase();
    const headers = {};
    if (spec.headers && typeof spec.headers === 'object') for (const [k, v] of Object.entries(spec.headers)) { if (v != null) headers[String(k)] = String(v); }
    const init = { method, headers, redirect: 'follow' };
    if (spec.body != null && method !== 'GET' && method !== 'HEAD') init.body = typeof spec.body === 'string' ? spec.body : String(spec.body);
    const res = await fetch(target, init);
    const buf = Buffer.from(await res.arrayBuffer());
    const outHeaders = {};
    try { res.headers.forEach((v, k) => { outHeaders[k] = v; }); } catch {}
    return { ok: res.ok, status: res.status, headers: outHeaders, size: buf.length, bodyBase64: buf.toString('base64'), url: res.url || target };
  }
  if (op === 'v2Fs') {
    const slug = resolveV2Capability(args[0], 'files');
    const action = String(args[1] || '');
    const payload = args[2] && typeof args[2] === 'object' && !Array.isArray(args[2]) ? args[2] : {};
    return getV2FsService().run(slug, action, payload);
  }
  if (op === 'v2NetFetch' || op === 'v2LocalFetch') {
    const perm = op === 'v2LocalFetch' ? 'local.net' : 'net.fetch';
    const slug = resolveV2Capability(args[0], perm);
    const input = args[1] && typeof args[1] === 'object' && !Array.isArray(args[1]) ? Object.assign({}, args[1]) : {};
    if (input.savePath || input.allowSavePath) throw new Error('savePath 不允许由插件指定');
    delete input.slug;
    return await (op === 'v2LocalFetch' ? getV2LocalNetFetch() : getV2NetFetch())(input);
  }
  if (op === 'v2Secrets') {
    const slug = resolveV2Capability(args[0], 'secrets');
    const action = String(args[1] || '');
    const name = args[2];
    const value = args[3];
    if (action === 'get') return getV2Secrets().get(slug, name);
    if (action === 'set') return getV2Secrets().set(slug, name, value);
    if (action === 'remove') return getV2Secrets().remove(slug, name);
    if (action === 'list') return getV2Secrets().list(slug);
    throw new Error('未知 secrets 操作: ' + action);
  }
  if (op === 'v2PickFile') {
    const slug = resolveV2Capability(args[0], 'files');
    return await v2PickFile(slug, args[1] || {});
  }
  if (op === 'v2ProcessSpawn') {
    const slug = resolveV2Capability(args[0], 'process.spawn');
    const root = v2CapabilityRoots.get(String(args[0] || ''));
    if (!root) throw new Error('v2 插件二进制上下文无效');
    const payload = args[1] && typeof args[1] === 'object' && !Array.isArray(args[1]) ? args[1] : {};
    return await getV2ProcessService().spawn(slug, root, v2BinarySnapshot.get(slug) || [], payload);
  }
  if (op === 'v2ProcessKill') {
    const slug = resolveV2Capability(args[0], 'process.spawn');
    return { killed: getV2ProcessService().kill(slug, args[1]) };
  }
  if (op === 'v2Overlay') {
    return await handleV2OverlayAction(args[0], String(args[1] || ''), args[2] || {});
  }
  if (op === 'appConfigRead') {
    const key = args[0] == null ? '' : String(args[0]);
    return getAppConfigStore().read(key, args[1]);
  }
  if (op === 'appConfigWrite') {
    const key = args[0] == null ? '' : String(args[0]);
    getAppConfigStore().write(key, args[1]);
    return true;
  }
  if (op === 'openManager') { return await openExtraNcmManager({ hintFile: path.join(HERE, MANAGER_HINT_FILE) }); }
  if (op === 'exists') return fs.existsSync(bridgePath(args[0]));
  if (op === 'mkdir') { await fs.promises.mkdir(bridgePath(args[0]), { recursive: true }); return true; }
  if (op === 'writeFileText') { const target = bridgePath(args[0]); await fs.promises.mkdir(path.dirname(target), { recursive: true }); await fs.promises.writeFile(target, args[1] == null ? '' : String(args[1]), 'utf8'); return true; }
  if (op === 'readFileText') return fs.promises.readFile(bridgePath(args[0]), 'utf8');
  if (op === 'readDir') {
    const dir = bridgePath(args[0]);
    const entries = await fs.promises.readdir(dir, { withFileTypes: true });
    const out = [];
    for (const e of entries) { let st = null; try { st = await fs.promises.stat(path.join(dir, e.name)); } catch {} out.push({ name: e.name, dir: e.isDirectory(), mtimeMs: st ? st.mtimeMs : null, size: st ? st.size : null }); }
    return out;
  }
  if (op === 'remove') { await fs.promises.rm(bridgePath(args[0]), { recursive: true, force: true }); return true; }
  if (op === 'writeFileBase64') {
    const target = bridgePath(args[0]);
    const b64 = typeof args[1] === 'string' ? args[1] : '';
    const buf = Buffer.from(b64, 'base64');
    if (buf.length > 768 * 1024 * 1024) throw new Error('file too large');
    await fs.promises.mkdir(path.dirname(target), { recursive: true });
    const tmp = target + '.tmp-' + process.pid + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    try { await fs.promises.writeFile(tmp, buf); await fs.promises.rename(tmp, target); }
    catch (e) { try { await fs.promises.rm(tmp, { force: true }); } catch {} throw e; }
    return { ok: true, bytes: buf.length };
  }
  if (op === 'unzip') { unzipToDirectory(fs.readFileSync(bridgePath(args[0])), bridgePath(args[1])); return true; }
  if (op === 'exec') {
    const command = String(args[0] == null ? '' : args[0]);
    const showWindow = args[2] === true;
    return await new Promise(function (resolve) {
      try {
        // v1 子进程带 BETTERNCM_PROFILE=<userData>：伴生程序（如 skyline-lyric 的 overlay.exe）
        // 据此定位数据目录，需与 betterncm.app.getDataPath() 保持一致。
        const child = childProcessExec(command, { windowsHide: !showWindow, maxBuffer: 1024 * 1024, env: buildV1ExecEnv(process.env, app.getPath('userData')) }, function () {});
        try { if (child.stdout) child.stdout.resume(); } catch (e) {}
        try { if (child.stderr) child.stderr.resume(); } catch (e) {}
        child.once('error', function () { resolve(false); });
        child.once('spawn', function () { resolve(true); });
        setTimeout(function () { resolve(true); }, 150);
      } catch (e) { resolve(false); }
    });
  }
  if (op === 'rename') { await fs.promises.rename(bridgePath(args[0]), bridgePath(args[1])); return true; }
  if (op === 'mountFile') {
    const p = bridgePath(args[0]);
    const data = await fs.promises.readFile(p);
    const ext = path.extname(p).toLowerCase();
    const mimes = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.bmp': 'image/bmp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm' };
    return 'data:' + (mimes[ext] || 'application/octet-stream') + ';base64,' + data.toString('base64');
  }
  if (op === 'openFileDialog') {
    const filterArg = String(args[0] || '');
    const initial = String(args[1] || '');
    const exts = filterArg.split(/[\0,;\s]+/).map((s) => s.replace(/^\./, '')).filter(Boolean);
    const options = { properties: ['openFile'] };
    if (exts.length) options.filters = [{ name: 'Files', extensions: exts }];
    if (initial && initial !== './' && initial !== '.') {
      let initialPath = '';
      try { initialPath = bridgePath(initial); } catch (e) {}
      if (initialPath && fs.existsSync(initialPath)) options.defaultPath = initialPath;
    }
    const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
    const res = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options);
    return res.canceled ? '' : (res.filePaths && res.filePaths[0] || '');
  }
  throw new Error('unknown bridge op: ' + op);
}

function handleSyncBridge(event, payload) {
  try {
    const op = payload && typeof payload.op === 'string' ? payload.op : '';
    const args = payload && Array.isArray(payload.args) ? payload.args : [];
    if (op === 'exists') event.returnValue = { ok: true, value: fs.existsSync(bridgePath(args[0])) };
    else if (op === 'readFileText') { const t = fs.readFileSync(bridgePath(args[0]), 'utf8'); log('bridge sync', { op, length: t.length }); event.returnValue = { ok: true, value: t }; }
    else if (op === 'readDir') { event.returnValue = { ok: true, value: fs.readdirSync(bridgePath(args[0]), { withFileTypes: true }).map((e) => { let st = null; try { st = fs.statSync(path.join(bridgePath(args[0]), e.name)); } catch {} return { name: e.name, dir: e.isDirectory(), mtimeMs: st ? st.mtimeMs : null, size: st ? st.size : null }; }) }; }
    else if (op === 'writeFileText') { const target = bridgePath(args[0]); fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, args[1] == null ? '' : String(args[1]), 'utf8'); event.returnValue = { ok: true, value: true }; }
    else if (op === 'mkdir') { fs.mkdirSync(bridgePath(args[0]), { recursive: true }); event.returnValue = { ok: true, value: true }; }
    else if (op === 'remove') { fs.rmSync(bridgePath(args[0]), { recursive: true, force: true }); event.returnValue = { ok: true, value: true }; }
    else if (op === 'rename') { fs.renameSync(bridgePath(args[0]), bridgePath(args[1])); event.returnValue = { ok: true, value: true }; }
    else throw new Error('unknown sync bridge op: ' + op);
    if (op !== 'readFileText' && op !== 'exists') log('bridge sync', { op, ok: true });
  } catch (e) { log('bridge sync error', { op: payload && payload.op, error: String(e && e.stack || e) }); event.returnValue = { ok: false, error: String(e && e.message || e) }; }
}

function summarizeBridgeResult(result) {
  if (typeof result === 'string') return result.slice(0, 160);
  if (result && typeof result === 'object' && typeof result.bodyBase64 === 'string') {
    const { bodyBase64, ...rest } = result;
    return { ...rest, bodyBase64Length: bodyBase64.length };
  }
  try {
    const json = JSON.stringify(result);
    if (typeof json === 'string' && json.length > 2000) return json.slice(0, 2000) + '…';
  } catch {}
  return result;
}

function registerBridge() {
  if (bridgeRegistered) return;
  ipcMain.handle(BRIDGE_CHANNEL, async (event, payload) => {
    try { const result = await handleBridge(event, payload); if (payload && payload.op === 'v2Secrets') log('bridge ok', { op: 'v2Secrets', result: '[redacted]' }); else log('bridge ok', { op: payload && payload.op, result: summarizeBridgeResult(result) }); return result; }
    catch (e) { log('bridge error', { op: payload && payload.op, error: String(e && e.stack || e) }); throw e; }
  });
  syncBridgeListener = (event, payload) => handleSyncBridge(event, payload);
  ipcMain.on(SYNC_BRIDGE_CHANNEL, syncBridgeListener);
  bridgeRegistered = true;
  log('bridge handler registered');
}

function unregisterBridge() { if (!bridgeRegistered) return; try { ipcMain.removeHandler(BRIDGE_CHANNEL); } catch {} if (syncBridgeListener) { try { ipcMain.removeListener(SYNC_BRIDGE_CHANNEL, syncBridgeListener); } catch {} syncBridgeListener = null; } bridgeRegistered = false; }

function findMainWebContents() {
  for (const win of BrowserWindow.getAllWindows()) {
    if (win.isDestroyed()) continue;
    const wc = win.webContents;
    let url = '';
    try { url = wc.getURL(); } catch {}
    if (url.includes('orpheus://orpheus/pub/app.html')) return wc;
  }
  return null;
}

function startExtraPageWatch() {
  if (extraTimer) return;
  extraTimer = setInterval(function () {
    if (!active || !injected || extraScanning) return;
    extraScanning = true;
    scanExtraPages().catch(function (e) { log('extra page scan error', String(e && e.stack || e)); }).finally(function () { extraScanning = false; });
  }, 3000);
  log('extra page watch started');
}

async function buildExtraHijackSource(wc) {
  let source = hijackConfig.startupSource || "window.__OO_STARTUP_PROBE__ = (window.__OO_STARTUP_PROBE__ || 0) + 1; window.__OO_STARTUP_READYSTATE__ = document.readyState;";
  let disabledForHijack = [];
  try {
    const disabledRaw = await wc.executeJavaScript("(function(){try{var v=JSON.parse(localStorage.getItem(\"bnm-compat.disabledPlugins.v1\")||\"[]\");return Array.isArray(v)?v.filter(function(x){return typeof x===\"string\"}):[]}catch(e){return []}})()", true);
    if (Array.isArray(disabledRaw)) disabledForHijack = disabledRaw;
  } catch (e) { log('extra hijack disabled list read failed', String(e && e.stack || e)); }
  const collected = collectManifestHijackRules(hijackConfig.clientVersion || readClientVersion(), disabledForHijack);
  if (source.indexOf('__OO_HIJACK_RULES_JSON__') >= 0) source = source.split('__OO_HIJACK_RULES_JSON__').join(JSON.stringify(collected.rules));
  return { source, collected, disabledForHijack };
}

async function installExtraStartupHijack(wc, url) {
  if (!hijackConfig || !hijackConfig.enabled || hijackConfig.mode !== 'startup') return false;
  if (extraHijackBusy.has(wc.id)) return false;
  extraHijackBusy.add(wc.id);
  try {
    const built = await buildExtraHijackSource(wc);
    wc.debugger.attach('1.3');
    await hijackSend(wc, 'Page.enable', {}, 5000);
    const added = await hijackSend(wc, 'Page.addScriptToEvaluateOnNewDocument', { source: built.source }, 5000);
    log('extra page hijack script added', { wcId: wc.id, url: String(url || '').slice(0, 300), rules: built.collected.rules.length, skipped: built.collected.skipped.length, identifier: added && added.identifier || null, sourceLength: built.source.length });
    let released = false;
    const release = function () {
      if (released) return; released = true;
      try { if (wc.debugger.isAttached()) wc.debugger.detach(); } catch (e) {}
      extraHijackBusy.delete(wc.id);
      log('extra page hijack detached', { wcId: wc.id });
    };
    try { wc.once('did-finish-load', function () { setTimeout(release, 500); }); } catch (e) {}
    setTimeout(release, 8000);
    wc.reload();
    log('extra page hijack reload', { wcId: wc.id, rules: built.collected.rules.length });
    return true;
  } catch (e) {
    log('extra page hijack start error', { wcId: wc.id, url: String(url || '').slice(0, 300), error: String(e && e.stack || e) });
    try { if (wc.debugger.isAttached()) wc.debugger.detach(); } catch (e2) {}
    extraHijackBusy.delete(wc.id);
    return false;
  }
}

async function scanExtraPages() {
  if (!active || !injected) return;
  let mainWc = null; try { mainWc = findMainWebContents(); } catch {}
  if (!mainWc || mainWc.isDestroyed()) return;
  let all = [];
  try { all = webContents.getAllWebContents(); } catch (e) { log('extra page enumerate error', String(e && e.stack || e)); return; }
  for (const wc of all) {
    if (!wc || wc.isDestroyed() || wc.id === mainWc.id) continue;
    let url = '';
    try { url = wc.getURL(); } catch { continue; }
    if (!isExtraPageUrl(url)) continue;
    if (isPetDesktopPageUrl(url)) continue; // pet-desktop loads a one-shot modalReady handshake; extra hijack reload breaks it
    if (extraBusy.has(wc.id) || extraHijackBusy.has(wc.id)) continue;
    try {
      let prior = null;
      try { prior = await wc.executeJavaScript("(function(){var r=window.__EXTRANCM_OPENORPHEUS_RESULTS__;return r?{pagePath:r.pagePath||'',epoch:r.epoch==null?null:r.epoch}:null})()", true); } catch (e) {}
      const hijackEnabled = !!(hijackConfig && hijackConfig.enabled && hijackConfig.mode === 'startup');
      if (prior && prior.pagePath) {
        if (prior.epoch === pageEpoch) continue;
        log('extra page epoch changed; reloading', { wcId: wc.id, oldEpoch: prior.epoch, pageEpoch: pageEpoch });
        if (hijackEnabled && await installExtraStartupHijack(wc, url)) continue;
        try { wc.reload(); } catch (e) { log('extra page reload error', String(e && e.stack || e)); }
        continue;
      }
      let loading = true; try { loading = wc.isLoading(); } catch {}
      if (loading) continue;
      if (hijackEnabled) {
        let startupApplied = false;
        try { startupApplied = !!(await wc.executeJavaScript("!!window.__OO_STARTUP_PROBE__", true)); } catch (e) {}
        if (!startupApplied) { await installExtraStartupHijack(wc, url); continue; }
      }
      const noMatchKey = wc.id + '|' + pageEpoch + '|' + url;
      if (extraNoMatch.has(noMatchKey)) continue;
      let script = null;
      try { script = readBootstrap(url); } catch (e) { log('extra page bootstrap error', { wcId: wc.id, url: url.slice(0, 300), error: String(e && e.stack || e) }); continue; }
      if (!script) { extraNoMatch.add(noMatchKey); continue; }
      extraBusy.add(wc.id);
      const run = ++injectionRun;
      log('extra injection start', { run, wcId: wc.id, url: url.slice(0, 300), scriptLength: script.length });
      try {
        const returned = await wc.executeJavaScript(script, true);
        let results = returned;
        if (typeof returned === 'string') { try { results = JSON.parse(returned); } catch {} }
        try { fs.writeFileSync(path.join(HERE, 'alpha-results-extra-' + wc.id + '.json'), JSON.stringify(results, null, 2), 'utf8'); } catch {}
        log('extra injection resolved', { run, wcId: wc.id, pageTarget: results && results.pageTarget, pluginCount: results && results.pluginCount, loadedPlugins: results && results.loadedPluginsAfter, runtimeErrors: results && Array.isArray(results.runtimeErrors) ? results.runtimeErrors.length : null, fatal: results && results.fatal });
      } catch (e) { log('extra injection error', { run, wcId: wc.id, error: String(e && e.stack || e) }); }
      finally { extraBusy.delete(wc.id); }
    } catch (e) { log('extra page inspect error', { wcId: wc.id, url: url.slice(0, 300), error: String(e && e.stack || e) }); }
  }
}

function watchForReload(wc) {
  if (watchedWc === wc) return;
  if (watchedWc && reloadListener) { try { watchedWc.removeListener('did-finish-load', reloadListener); } catch {} }
  watchedWc = wc;
  reloadListener = () => {
    if (!active) return;
    if (!injected) {
      if (hijackBlocking && hijackConfig && hijackConfig.mode === 'startup') {
        log('startup reload finished; releasing gate');
        hijackBlocking = false;
        try { wc.debugger.detach(); hijackState.detached = true; writeHijackState(); } catch (e) {}
        setTimeout(tick, 200);
      }
      return;
    }
    log('main page reload detected', { url: (() => { try { return wc.getURL(); } catch { return ''; } })() });
    stopAllV2Overlays();
    pageEpoch = Date.now();
    extraNoMatch.clear();
    injected = false;
    tickCount = 0;
    // A normal page reload clears the CDP Page.addScriptToEvaluateOnNewDocument
    // injection (the debugger is detached after startup). Re-arm the manifest
    // hijack gate so the next tick reattaches and reloads once more; otherwise
    // v1 plugin hijack hooks can disappear after any reload or plugin toggle.
    if (hijackConfig && hijackConfig.enabled) hijackStarted = false;
    if (!timer) timer = setInterval(tick, 500);
    setTimeout(tick, 300);
  };
  try { wc.on('did-finish-load', reloadListener); } catch (e) { log('watch reload error', String(e)); }
}

async function tick() {
  if (!active || injected) return;
  tickCount++;
  let wc = null;
  try { wc = findMainWebContents(); } catch (e) { log('tick find error', String(e)); return; }
  if (!wc) {
    if (tickCount <= 4 || tickCount % 20 === 0) log('waiting for main window', { tickCount, windows: BrowserWindow.getAllWindows().map((w) => { try { return { url: w.webContents.getURL(), loading: w.webContents.isLoading() }; } catch { return null; } }) });
    return;
  }
  watchForReload(wc);
  let loading = true;
  try { loading = wc.isLoading(); } catch {}
  if (loading) { if (tickCount <= 8 || tickCount % 20 === 0) log('main window still loading', { tickCount }); return; }
  let bridgeReady = false;
  try { bridgeReady = !!(await wc.executeJavaScript("!!(window.__bnmCompatBridge && typeof window.__bnmCompatBridge.request === 'function' && typeof window.__bnmCompatBridge.requestSync === 'function')", true)); } catch (e) { log('bridge probe error', String(e)); }
  if (!active || injected) return;
  if (!bridgeReady) {
    if (tickCount <= 12 || tickCount % 20 === 0) log('waiting for compat bridge', { tickCount });
    if (!bridgeReloadedForEpoch && Date.now() - bridgeWaitSince > 5000) {
      bridgeReloadedForEpoch = true;
      try { wc.reload(); log('compat bridge missing; reloaded main page once'); } catch (e) { log('bridge fallback reload error', String(e)); }
    }
    return;
  }
  if (hijackConfig && hijackConfig.enabled) {
    if (!hijackStarted) { hijackStarted = true; hijackBlocking = true; startHijackProbe(wc).catch(function (e) { noteHijackError('start promise: ' + String(e && e.stack || e)); hijackBlocking = false; }); return; }
    if (hijackBlocking) return;
  }
  if (injected) return;
  let v2Script = '';
  bootV2PluginCount = 0;
  try { v2Script = readV2Bootstrap(); } catch (e) { log('read v2 bootstrap failed', String(e && e.stack || e)); }
  let script;
  try { script = readBootstrap(); } catch (e) { if (tickCount <= 12 || tickCount % 20 === 0) log('read plugin inputs/bootstrap failed', String(e && e.stack || e)); return; }
  injected = true;
  if (timer) { clearInterval(timer); timer = null; }
  const run = ++injectionRun;
  log('inject start', { run, url: wc.getURL(), scriptLength: script.length });
  try {
    const bootMaskSource = readBootMaskSource();
    if (bootMaskSource) await wc.executeJavaScript(bootMaskSource, true);
  } catch (e) { log('boot mask show error', String(e && e.stack || e)); }
  Promise.resolve().then(() => wc.executeJavaScript(script, true)).then(async (returned) => {
    let results = returned;
    if (typeof returned === 'string') { try { results = JSON.parse(returned); } catch {} }
    try {
      const json = JSON.stringify(results, null, 2);
      fs.writeFileSync(RESULTS_FILE, json, 'utf8');
      fs.writeFileSync(path.join(HERE, 'alpha-results-run' + run + '.json'), json, 'utf8');
      log('results written', { run, file: 'alpha-results-run' + run + '.json' });
    } catch {}
    log('injection resolved', { run, returnedType: typeof returned, sample: typeof returned === 'string' ? returned.slice(0, 1200) : returned });
    if (results && typeof results === 'object') {
      if (Array.isArray(results.pluginResults)) log('multi summary', { pluginCount: results.pluginCount, loadedPlugins: results.loadedPluginsAfter, loadOrder: results.multiLoadOrder, runtimeErrors: results.runtimeErrors, fatal: results.fatal });
      log('summary', { onLoadCalled: results.onLoadCalled, onConfigInvoked: results.onConfigInvoked, ncmCallOk: results.ncmCallOk, callRaw: results.callRaw, call: results.call, configHtml: results.configHtml, sourceError: results.sourceError, fatal: results.fatal });
    }
    if (v2Script) {
      try {
        const bootInfo = { base: bootV1PluginCount, total: bootV1PluginCount + bootV2PluginCount };
        if (bootInfo.total > 0) { try { await wc.executeJavaScript('window.__EXTRANCM_V2_BOOT__ = ' + JSON.stringify(bootInfo) + '; true', true); } catch (e) {} }
        const v2Returned = await wc.executeJavaScript(v2Script, true);
        let v2Results = v2Returned;
        if (typeof v2Returned === 'string') { try { v2Results = JSON.parse(v2Returned); } catch {} }
        try {
          const v2json = JSON.stringify(v2Results, null, 2);
          fs.writeFileSync(RESULTS_V2_FILE, v2json, 'utf8');
          fs.writeFileSync(path.join(HERE, 'alpha-results-v2-run' + run + '.json'), v2json, 'utf8');
          log('v2 results written', { run, file: 'alpha-results-v2-run' + run + '.json' });
        } catch (e) { log('v2 results write error', String(e && e.stack || e)); }
        if (v2Results && typeof v2Results === 'object') log('v2 summary', { pluginCount: v2Results.pluginCount, loadedPluginsAfter: v2Results.loadedPluginsAfter, runtimeErrors: v2Results.runtimeErrors, fatal: v2Results.fatal });
      } catch (e) { log('v2 injection error', String(e && e.stack || e)); }
    }
    startExtraPageWatch();
    setTimeout(() => { try { Promise.resolve(wc.capturePage()).then((img) => { const png = img.toPNG(); const out = path.join(HERE, 'alpha-screen.png'); fs.writeFileSync(out, png); log('screenshot saved', { bytes: png.length, size: img.getSize() }); }).catch((e) => log('screenshot error', String(e && e.stack || e))); } catch (e) { log('screenshot call error', String(e)); } }, 2500);
    hideBootMask(wc);
  }).catch((e) => { log('injection error', String(e && e.stack || e)); hideBootMask(wc); });
}

export async function activate(runtime) {
  const guard = checkEnvironment({ hostVersion: app.getVersion(), electronVersion: process.versions.electron, clientVersion: readClientVersionStrict() });
  try { fs.writeFileSync(GUARD_FILE, JSON.stringify({ checkedAt: new Date().toISOString(), ...guard }, null, 2)); } catch {}
  log('activate', { pid: process.pid, app: guard.actual.hostVersion, electron: guard.actual.electronVersion, clientVersion: guard.actual.clientVersion, windows: BrowserWindow.getAllWindows().length, guard: guard.ok });
  if (!guard.ok) {
    log('activation refused: unsupported environment', { errors: guard.errors });
    const supportedHosts = (guard.supported.hostVersions || [guard.supported.hostVersion]).join(' / ');
    throw new Error('ExtraNCM OpenOrpheus is only validated on Open Orpheus ' + supportedHosts + ' / Electron ' + guard.supported.electronVersion + ' / client ' + guard.supported.clientVersion + '. ' + guard.errors.join('; '));
  }
  active = true;
  activatedAt = Date.now();
  pageEpoch = Date.now();
  if (extraTimer) { clearInterval(extraTimer); extraTimer = null; }
  extraBusy.clear();
  extraScanning = false;
  extraNoMatch.clear();
  extraHijackBusy.clear();
  registerConfigBridge();
  await startControlBridge();
  startManagerHotkeyFallback();
  injected = false;
  tickCount = 0;
  hijackStarted = false;
  hijackBlocking = false;
  hijackPauseSeen = false;
  bridgeWaitSince = Date.now();
  bridgeReloadedForEpoch = false;
  registerBridge();
  readHijackConfig();
  if (hijackConfig && hijackConfig.enabled) { hijackState = { enabled: true, mode: hijackConfig.mode || 'debugger', urlRegex: hijackConfig.urlRegex || null, startedAt: null }; writeHijackState(); }
  timer = setInterval(tick, 500);
  const loadedWc = (() => { try { return findMainWebContents(); } catch { return null; } })();
  let pageWasLoaded = false;
  try { pageWasLoaded = !!(loadedWc && !loadedWc.isLoading() && String(loadedWc.getURL()).includes('orpheus://orpheus/pub/app.html')); } catch {}
  if (pageWasLoaded) {
    watchForReload(loadedWc);
    try { loadedWc.reload(); log('activate: reload loaded main page before injection'); return; } catch (e) { log('activate reload error', String(e)); }
  }
  tick();
}

export async function deactivate() {
  const wasActive = active;
  active = false;
  activatedAt = null;
  stopAllV2PluginProcesses();
  stopAllV2Overlays();
  stopManagerHotkeyFallback();
  unregisterConfigBridge();
  await stopControlBridge();
  if (timer) { clearInterval(timer); timer = null; }
  if (extraTimer) { clearInterval(extraTimer); extraTimer = null; }
  extraBusy.clear();
  extraScanning = false;
  extraNoMatch.clear();
  extraHijackBusy.clear();
  if (hijackNoPauseTimer) { clearTimeout(hijackNoPauseTimer); hijackNoPauseTimer = null; }
  const wc = watchedWc;
  if (watchedWc && reloadListener) { try { watchedWc.removeListener('did-finish-load', reloadListener); } catch {} }
  watchedWc = null;
  reloadListener = null;
  injected = false;
  tickCount = 0;
  hijackStarted = false;
  hijackBlocking = false;
  hijackPauseSeen = false;
  unregisterBridge();
  if (wasActive && wc && !wc.isDestroyed()) { try { wc.reload(); log('deactivate: reload main page'); } catch (e) { log('deactivate reload error', String(e)); } }
  log('deactivate');
}

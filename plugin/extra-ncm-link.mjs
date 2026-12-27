// Locate the managing ExtraNCM installation and ask it to open/focus its manager window.
// The manager writes manager-link.json into the adapter directory at install/update and on startup.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

export const MANAGER_HINT_FILE = 'manager-link.json';

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', '.cache', 'AppData', 'webdata', 'userdata', 'plugins', 'releases', 'downloads', 'logs', '.vscode', '.idea']);

export function readExtraNcmManagerHint(file) {
  try {
    const hint = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!hint || typeof hint !== 'object' || hint.schemaVersion !== 1) return null;
    return hint;
  } catch { return null; }
}

export function readExtraNcmRuntime(file) {
  try {
    const rt = JSON.parse(fs.readFileSync(file, 'utf8'));
    const port = Number(rt && rt.hostPort);
    if (!Number.isInteger(port) || port <= 0 || port > 65535 || typeof rt.token !== 'string' || !rt.token) return null;
    return rt;
  } catch { return null; }
}

export function listExtraNcmRuntimeCandidates(options = {}) {
  const env = options.env || process.env;
  const cwd = options.cwd || process.cwd();
  const home = options.home || os.homedir();
  const maxScanMs = options.maxScanMs == null ? 1200 : Math.max(50, Number(options.maxScanMs) || 0);
  const found = [];
  const seen = new Set();
  function add(file) {
    if (!file) return;
    const abs = path.resolve(String(file));
    const key = abs.toLowerCase();
    if (seen.has(key)) return;
    try { const st = fs.statSync(abs); if (st.isFile()) { seen.add(key); found.push({ file: abs, mtime: st.mtimeMs || 0 }); } } catch {}
  }
  if (env.EXTRANCM_RUNTIME_FILE) add(env.EXTRANCM_RUNTIME_FILE);
  if (env.EXTRANCM_ROOT) add(path.join(env.EXTRANCM_ROOT, 'runtime', 'runtime.json'));
  const local = env.LOCALAPPDATA || '';
  if (local) {
    const installRoot = path.join(local, 'Programs', 'ExtraNCM');
    add(path.join(installRoot, 'runtime', 'runtime.json'));
    add(path.join(local, 'ExtraNCM', 'runtime', 'runtime.json'));
    try { const v = fs.readFileSync(path.join(installRoot, 'current.txt'), 'utf8').trim(); if (v) add(path.join(installRoot, 'app', v, 'runtime', 'runtime.json')); } catch {}
    try { for (const e of fs.readdirSync(path.join(installRoot, 'app'), { withFileTypes: true })) if (e.isDirectory()) add(path.join(installRoot, 'app', e.name, 'runtime', 'runtime.json')); } catch {}
  }
  let dir = path.resolve(cwd);
  for (let i = 0; i < 5; i++) { add(path.join(dir, 'runtime', 'runtime.json')); const parent = path.dirname(dir); if (parent === dir) break; dir = parent; }
  const started = Date.now();
  const roots = [env.EXTRANCM_SCAN_ROOT, path.join(home, 'Documents'), path.join(home, 'Desktop'), path.join(home, 'Downloads'), path.join(home, 'source'), path.join(home, 'repos'), path.join(home, 'Projects')].filter(Boolean);
  function walk(root, depth) {
    if (depth < 0 || found.length >= 30 || Date.now() - started > maxScanMs) return;
    let ents; try { ents = fs.readdirSync(root, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      if (found.length >= 30 || Date.now() - started > maxScanMs) return;
      if (e.isSymbolicLink()) continue;
      const full = path.join(root, e.name);
      if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(full, depth - 1); }
      else if (e.isFile() && e.name === 'runtime.json') add(full);
    }
  }
  for (const root of roots) walk(root, 5);
  return found.sort((a, b) => b.mtime - a.mtime).map((x) => x.file);
}

export function findExtraNcmLauncherFromHint(hint) {
  if (!hint || typeof hint !== 'object') return '';
  const starts = [hint.managerRoot, hint.managerHostExe, hint.mainEntry];
  const seen = new Set();
  for (const start of starts) {
    if (!start || typeof start !== 'string') continue;
    let dir = path.resolve(start);
    try { if (fs.statSync(dir).isFile()) dir = path.dirname(dir); } catch {}
    for (let i = 0; i < 5; i++) {
      const candidate = path.join(dir, 'ExtraNCM.exe');
      const key = candidate.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        try { if (fs.statSync(candidate).isFile()) return candidate; } catch {}
      }
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  return '';
}

export function findExtraNcmLauncher(env = process.env) {
  const local = env.LOCALAPPDATA || '';
  const list = [];
  if (local) list.push(path.join(local, 'Programs', 'ExtraNCM', 'ExtraNCM.exe'));
  if (local) list.push(path.join(local, 'ExtraNCM', 'ExtraNCM.exe'));
  if (env.ProgramFiles) list.push(path.join(env.ProgramFiles, 'ExtraNCM', 'ExtraNCM.exe'));
  if (env['ProgramFiles(x86)']) list.push(path.join(env['ProgramFiles(x86)'], 'ExtraNCM', 'ExtraNCM.exe'));
  return list.find((file) => { try { return fs.statSync(file).isFile(); } catch { return false; } }) || '';
}

function uniqueFiles(list) {
  const out = []; const seen = new Set();
  for (const file of list) {
    if (!file) continue;
    const abs = path.resolve(String(file)); const key = abs.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key); out.push(abs);
  }
  return out;
}

export async function openExtraNcmManager(options = {}) {
  const fetchImpl = options.fetch || globalThis.fetch;
  const hint = options.hintFile ? readExtraNcmManagerHint(options.hintFile) : null;
  const hinted = [];
  if (hint) {
    if (hint.runtimeFile) hinted.push(hint.runtimeFile);
    if (hint.managerRoot) hinted.push(path.join(String(hint.managerRoot), 'runtime', 'runtime.json'));
  }
  const candidates = Array.isArray(options.candidateFiles)
    ? uniqueFiles(hinted.concat(options.candidateFiles))
    : uniqueFiles(hinted.concat(listExtraNcmRuntimeCandidates(options)));
  for (const file of candidates) {
    const rt = readExtraNcmRuntime(file);
    if (!rt) continue;
    try {
      const res = await fetchImpl('http://127.0.0.1:' + rt.hostPort + '/api/manager/open', {
        method: 'POST', headers: { 'x-extrancm-token': rt.token, 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(2500),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data && data.ok === true) return { ok: true, via: 'host', focused: data.focused === true };
    } catch {}
  }
  const launcher = options.launcher === undefined
    ? (findExtraNcmLauncherFromHint(hint) || findExtraNcmLauncher(options.env || process.env))
    : options.launcher;
  if (launcher) {
    try {
      const spawnImpl = options.spawn || spawn;
      const child = spawnImpl(launcher, ['--manager'], { detached: true, stdio: 'ignore', cwd: path.dirname(launcher) });
      if (child && typeof child.unref === 'function') child.unref();
      return { ok: true, via: 'launcher' };
    } catch (e) { return { ok: false, error: '无法启动 ExtraNCM 管理器：' + String(e && e.message || e) }; }
  }
  if (hint) return { ok: false, error: '未检测到运行中的 ExtraNCM 管理器，也未能自动启动它。请从开始菜单或桌面重新打开 ExtraNCM 管理器后再试。' };
  return { ok: false, error: '未检测到 ExtraNCM 管理器：可能尚未安装，或还没有通过管理器安装/更新兼容层插件。' };
}

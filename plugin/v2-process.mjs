// v2 ctx.process: manifest-declared plugin binaries only. No shell, no stdio, per-plugin lifecycle.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawn as spawnChild, execFile as execFileCb } from 'node:child_process';
import { withWindowsPlatformEnv } from './platform-env.mjs';

const SAFE_SLUG = /^[A-Za-z0-9._-]{1,120}$/;
const MAX_ARGS = 32;
const MAX_ARG_LENGTH = 2048;
// Include SystemDrive/ProgramData so Windows children can expand %SystemDrive% paths
// instead of creating literal "%SystemDrive%" cache directories under their cwd.
const ENV_KEYS = ['SYSTEMROOT', 'WINDIR', 'PATH', 'TEMP', 'TMP', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'SYSTEMDRIVE', 'PROGRAMDATA'];

function envSubset(env) {
  const out = {};
  for (const key of ENV_KEYS) {
    let value = env && env[key];
    if (value == null && env) { const real = Object.keys(env).find((k) => k.toLowerCase() === key.toLowerCase()); if (real) value = env[real]; }
    if (value != null) out[key] = String(value);
  }
  return out;
}

export function normalizeV2ProcessArgs(args) {
  if (!Array.isArray(args)) return [];
  const out = args.map(String).slice(0, MAX_ARGS);
  if (out.some((a) => a.length > MAX_ARG_LENGTH)) throw new Error('参数过长');
  return out;
}

export function resolveV2Binary(rootDir, binary) {
  const root = path.resolve(String(rootDir || ''));
  const rel = String((binary && binary.path) || '');
  if (!rel || rel.indexOf('\0') >= 0) throw new Error('非法二进制路径');
  if (/^[A-Za-z]:[\\/]/.test(rel) || rel.startsWith('/') || rel.startsWith('\\')) throw new Error('非法二进制路径');
  const abs = path.resolve(root, rel);
  const relCheck = path.relative(root, abs);
  if (relCheck === '..' || relCheck.startsWith('..' + path.sep) || path.isAbsolute(relCheck)) throw new Error('二进制路径越界');
  let st;
  try { st = fs.statSync(abs); } catch (e) { throw new Error('二进制不存在: ' + rel); }
  if (!st.isFile()) throw new Error('二进制不存在: ' + rel);
  return { file: abs, rel: rel.replace(/\\/g, '/') };
}

export function createV2ProcessService(options = {}) {
  const dataDir = path.resolve(String(options.dataDir || ''));
  const platform = options.platform || process.platform;
  const arch = options.arch || process.arch;
  const envSource = options.env || process.env;
  const spawnImpl = options.spawnImpl || spawnChild;
  const execFileImpl = options.execFileImpl || execFileCb;
  const log = typeof options.log === 'function' ? options.log : () => {};
  const processes = new Map();

  function cwdFor(slug) {
    const safe = String(slug || '');
    if (!SAFE_SLUG.test(safe)) throw new Error('非法插件 slug');
    const root = dataDir;
    const cwd = path.resolve(root, safe);
    if (cwd !== root && !cwd.startsWith(root + path.sep)) throw new Error('非法插件数据路径');
    fs.mkdirSync(cwd, { recursive: true });
    return cwd;
  }

  function attach(slug, child) {
    let set = processes.get(slug);
    if (!set) { set = new Set(); processes.set(slug, set); }
    set.add(child);
    return set;
  }

  function detach(slug, child) {
    const set = processes.get(slug);
    if (!set) return;
    set.delete(child);
    if (!set.size) processes.delete(slug);
  }

  function killChild(child) {
    try {
      if (platform === 'win32' && child.pid) execFileImpl('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true }, () => {});
      else if (typeof child.kill === 'function') child.kill();
    } catch (e) { log('process kill failed', String(e && e.message || e)); }
  }

  async function spawn(slug, pluginRoot, binaries, payload) {
    const safe = String(slug || '');
    if (!SAFE_SLUG.test(safe)) throw new Error('非法插件 slug');
    const opts = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};
    const binaryId = String(opts.binary || '');
    if (!binaryId) throw new Error('缺少 binary 参数');
    const list = Array.isArray(binaries) ? binaries : [];
    const binary = list.find((b) => b && String(b.id) === binaryId);
    if (!binary) throw new Error('未声明的二进制: ' + binaryId);
    if (binary.platform && String(binary.platform) !== platform + '-' + arch) throw new Error('平台不匹配: ' + binary.platform);
    const resolved = resolveV2Binary(pluginRoot, binary);
    const sha = createHash('sha256').update(fs.readFileSync(resolved.file)).digest('hex');
    if (String(binary.sha256 || '').toLowerCase() !== sha) throw new Error('二进制 sha256 校验失败: ' + resolved.rel);
    const args = normalizeV2ProcessArgs(opts.args);
    const cwd = cwdFor(safe);
    const env = withWindowsPlatformEnv(envSubset(envSource), platform);
    const child = spawnImpl(resolved.file, args, { cwd: cwd, env: env, shell: false, windowsHide: true, stdio: 'ignore' });
    if (!child || typeof child.on !== 'function') throw new Error('进程启动失败');
    attach(safe, child);
    let settled = false;
    const started = new Promise((resolve, reject) => {
      child.once('spawn', () => { if (settled) return; settled = true; resolve(); });
      child.once('error', (err) => { detach(safe, child); if (settled) return; settled = true; reject(new Error('进程启动失败: ' + String(err && err.message || err))); });
      child.once('exit', () => detach(safe, child));
    });
    try { await started; } catch (e) { throw e; }
    if (!child.pid) { detach(safe, child); throw new Error('进程启动失败'); }
    log('v2 process spawned', { slug: safe, binary: binaryId, pid: child.pid });
    return { pid: child.pid, binary: binaryId, path: resolved.rel };
  }

  function kill(slug, pid) {
    const safe = String(slug || '');
    const set = processes.get(safe);
    const target = Number(pid);
    if (!set || !set.size || !Number.isFinite(target) || target <= 0) return false;
    for (const child of Array.from(set)) {
      if (child.pid !== target) continue;
      killChild(child);
      detach(safe, child);
      log('v2 process killed', { slug: safe, pid: target });
      return true;
    }
    return false;
  }

  function stopSlug(slug) {
    const safe = String(slug || '');
    const set = processes.get(safe);
    if (!set || !set.size) return 0;
    let count = 0;
    for (const child of Array.from(set)) { killChild(child); count++; }
    set.clear(); processes.delete(safe);
    return count;
  }

  function stopAll() {
    let total = 0;
    for (const slug of Array.from(processes.keys())) total += stopSlug(slug);
    return total;
  }

  return { spawn, kill, stopSlug, stopAll, _processes: processes };
}

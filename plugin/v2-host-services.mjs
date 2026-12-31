// v2 permission-gated host services for Open Orpheus.
// Data is scoped per plugin: plugin-data/<slug>/ and secrets namespace plugin.<slug>.<name>.
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { unzipToDirectory } from './zip-utils.mjs';
import { safeImportName } from './v2-pick.mjs';

export const OO_V2_SUPPORTED_PERMISSIONS = ['files', 'net.fetch', 'local.net', 'secrets', 'process.spawn', 'helper.overlay', 'audio.fft', 'audio.stream'];
export function unsupportedV2Permissions(permissions) {
  return (Array.isArray(permissions) ? permissions : []).filter((x) => OO_V2_SUPPORTED_PERMISSIONS.indexOf(x) < 0);
}
const SAFE_SLUG = /^[A-Za-z0-9._-]{1,120}$/;

export function assertV2Slug(slug) {
  const s = String(slug == null ? '' : slug);
  if (!SAFE_SLUG.test(s)) throw new Error('非法插件 slug');
  return s;
}

export function createV2FsService(dataDir) {
  const baseRoot = path.resolve(String(dataDir));
  function rootFor(slug) {
    const safe = assertV2Slug(slug);
    const root = path.resolve(baseRoot, safe);
    if (root !== baseRoot && !root.startsWith(baseRoot + path.sep)) throw new Error('非法插件数据路径');
    fs.mkdirSync(root, { recursive: true });
    return root;
  }
  function resolvePath(slug, rel) {
    const root = rootFor(slug);
    const raw = String(rel == null ? '' : rel);
    if (raw.indexOf('\0') >= 0) throw new Error('非法插件数据路径');
    if (/^[A-Za-z]:[\\/]/.test(raw) || raw.startsWith('\\\\') || raw.startsWith('//')) throw new Error('path not allowed: ' + raw);
    const abs = path.resolve(root, raw || '.');
    if (abs !== root && !abs.startsWith(root + path.sep)) throw new Error('path not allowed: ' + raw);
    return abs;
  }
  function withinRoot(slug) {
    const safe = assertV2Slug(slug);
    const root = path.resolve(baseRoot, safe);
    if (root !== baseRoot && !root.startsWith(baseRoot + path.sep)) throw new Error('非法插件数据路径');
    return root;
  }
  function run(slug, op, payload) {
    const p = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};
    switch (String(op || '')) {
      case 'readDir': return fs.readdirSync(resolvePath(slug, p.path || '.'));
      case 'readFileText': return fs.readFileSync(resolvePath(slug, p.path), 'utf8');
      case 'writeFileText': {
        const abs = resolvePath(slug, p.path);
        fs.mkdirSync(path.dirname(abs), { recursive: true });
        fs.writeFileSync(abs, p.content == null ? '' : String(p.content), 'utf8');
        return true;
      }
      case 'readFileBase64': return fs.readFileSync(resolvePath(slug, p.path)).toString('base64');
      case 'writeFileBase64': {
        const raw = String(p.base64 || '');
        if (raw.length > 500 * 1024 * 1024) throw new Error('file too large');
        const buf = Buffer.from(raw, 'base64');
        const abs = resolvePath(slug, p.path);
        fs.mkdirSync(path.dirname(abs), { recursive: true });
        const tmp = abs + '.tmp-' + process.pid + '-' + randomBytes(4).toString('hex');
        try { fs.writeFileSync(tmp, buf); fs.renameSync(tmp, abs); }
        catch (e) { try { fs.rmSync(tmp, { force: true }); } catch (e2) {} throw e; }
        return true;
      }
      case 'exists': return fs.existsSync(resolvePath(slug, p.path));
      case 'mkdir': fs.mkdirSync(resolvePath(slug, p.path || '.'), { recursive: true }); return true;
      case 'remove': fs.rmSync(resolvePath(slug, p.path || '.'), { recursive: true, force: true }); return true;
      case 'unzip': {
        const zipFile = resolvePath(slug, p.zip || p.path);
        const dest = resolvePath(slug, p.dest);
        unzipToDirectory(fs.readFileSync(zipFile), dest);
        return true;
      }
      case 'rename': {
        const src = resolvePath(slug, p.path);
        if (p.dest === undefined || p.dest === null || p.dest === '') { fs.mkdirSync(src, { recursive: true }); return true; }
        const dst = resolvePath(slug, p.dest);
        fs.mkdirSync(path.dirname(dst), { recursive: true });
        fs.renameSync(src, dst);
        return true;
      }
      default: throw new Error('未知插件数据操作: ' + String(op || ''));
    }
  }
  function clear(slug) {
    const root = withinRoot(slug);
    fs.rmSync(root, { recursive: true, force: true });
    return true;
  }
  function importPickedFile(slug, sourcePath, originalName) {
    const root = rootFor(slug);
    const imports = path.join(root, 'imports');
    fs.mkdirSync(imports, { recursive: true });
    const storedName = safeImportName(originalName || path.basename(sourcePath));
    const dest = path.join(imports, storedName);
    fs.copyFileSync(sourcePath, dest);
    const st = fs.statSync(dest);
    return { path: 'imports/' + storedName, name: originalName || path.basename(sourcePath), storedName, size: st.size };
  }
  return { rootFor, run, clear, importPickedFile };
}

export function createV2SecretStore(file) {
  const target = path.resolve(String(file));
  function read() {
    try { const j = JSON.parse(fs.readFileSync(target, 'utf8')); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; }
    catch (e) { return {}; }
  }
  function write(obj) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const tmp = target + '.tmp-' + process.pid + '-' + randomBytes(4).toString('hex');
    try { fs.writeFileSync(tmp, JSON.stringify(obj, null, 2) + '\n', 'utf8'); fs.renameSync(tmp, target); }
    catch (e) { try { fs.rmSync(tmp, { force: true }); } catch (e2) {} throw e; }
  }
  function keyFor(slug, name) {
    assertV2Slug(slug);
    const safe = String(name == null ? '' : name);
    if (!safe || safe.length > 200 || /[\0\r\n]/.test(safe)) throw new Error('密钥名无效');
    return 'plugin.' + String(slug) + '.' + safe;
  }
  function get(slug, name) { const o = read(); const k = keyFor(slug, name); return Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null; }
  function set(slug, name, value) { const o = read(); const k = keyFor(slug, name); if (value === null || value === undefined) delete o[k]; else o[k] = String(value); write(o); return true; }
  function remove(slug, name) { const o = read(); const k = keyFor(slug, name); if (Object.prototype.hasOwnProperty.call(o, k)) { delete o[k]; write(o); } return true; }
  function list(slug) { assertV2Slug(slug); const prefix = 'plugin.' + slug + '.'; return Object.keys(read()).filter((k) => k.indexOf(prefix) === 0).map((k) => k.slice(prefix.length)); }
  function removeNamespace(slug) { assertV2Slug(slug); const prefix = 'plugin.' + slug + '.'; const o = read(); let changed = false; for (const k of Object.keys(o)) if (k.indexOf(prefix) === 0) { delete o[k]; changed = true; } if (changed) write(o); return true; }
  return { get, set, remove, list, removeNamespace };
}

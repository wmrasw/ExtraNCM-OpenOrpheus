// Open Orpheus v2 manifest reader (Phase 1 M1).
// Ported/adapted from ExtraNCM main 1.1.21 src/host/plugins.mjs normalize() and
// src/host/plugin-validate.mjs. This module is read-only for the plugin archive.
import fs from 'node:fs';
import path from 'node:path';
import { readZipEntries, ZIP_LIMITS } from './zip-utils.mjs';
import { validateV2Manifest } from './v2-validate.mjs';
import { normalizeSlots } from './v2-slots.mjs';
import { incompatibleSlugs } from './v2-incompatible.mjs';
import { normalizeLaunchArgs } from './v2-launch-args.mjs';
import { parseVersion, satisfies } from './v2-semver.mjs';

export const V2_EXTRA_BASELINE = '1.1.34';
export const V2_API_BASELINE = '2.0.0';

function normalizeRelPath(value) {
  return String(value || '').replace(/\\/g, '/').replace(/^\.\/+/ , '');
}
function normalizeHttpUrl(value) {
  const s = String(value == null ? '' : value).trim();
  if (!s) return null;
  try {
    const u = new URL(s);
    return (u.protocol === 'http:' || u.protocol === 'https:') ? u.toString() : null;
  } catch { return null; }
}
function normalizeConfigSchema(cfg) {
  if (!cfg || typeof cfg !== 'object') return null;
  if (cfg.schema && typeof cfg.schema === 'object') return cfg.schema;
  if (cfg.properties && typeof cfg.properties === 'object') return cfg;
  return null;
}
function normalizeInjects(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};
  Object.keys(raw).slice(0, 32).forEach(function (key) {
    const list = Array.isArray(raw[key]) ? raw[key] : [raw[key]];
    const files = list.map(function (item) {
      const file = typeof item === 'string' ? item : (item && item.file);
      return normalizeRelPath(file || '');
    }).filter(function (file) { return file && /\.(js|mjs)$/i.test(file); }).slice(0, 32);
    if (files.length) out[String(key)] = files;
  });
  return Object.keys(out).length ? out : null;
}
function findZipKey(entries, relPath) {
  const want = normalizeRelPath(relPath);
  if (!want) return null;
  return Object.keys(entries).find(function (k) {
    const key = normalizeRelPath(k);
    return key === want || key.endsWith('/' + want);
  }) || null;
}

export function normalizeV2Manifest(manifest) {
  const m = manifest || {};
  const name = m.name ? String(m.name) : '';
  const slug = m.slug ? String(m.slug) : '';
  const injects = m.injects || {};
  const mainList = injects.Main || injects['/pub/app.html'] || [];
  const v2Entry = m.entry && typeof m.entry === 'object' ? m.entry : {};
  const mainFile = Array.isArray(mainList) && mainList.length ? (typeof mainList[0] === 'string' ? mainList[0] : mainList[0].file) : null;
  const firstEntry = v2Entry.main ? String(v2Entry.main) : (mainFile ? String(mainFile) : null);
  return {
    slug,
    name: name || slug,
    version: m.version ? String(m.version) : '0.0.0',
    author: m.author ? String(m.author) : 'unknown',
    homepage: normalizeHttpUrl(m.homepage),
    repository: normalizeHttpUrl(m.repository || m.repo),
    description: m.description ? String(m.description) : '',
    type: m.type ? String(m.type) : 'extension',
    slots: normalizeSlots(m.slots, { isV2: true, type: m.type }),
    userVisible: m.userVisible !== false,
    manifestVersion: 2,
    apiVersion: 2,
    api_version: '2.0',
    ncm3Compatible: m['ncm3-compatible'] === true ? true : (m['ncm3-compatible'] === false ? false : null),
    ncmVersionReq: m['ncm-version-req'] ? String(m['ncm-version-req']) : null,
    betterncmVersion: m.betterncm_version ? String(m.betterncm_version) : null,
    engines: (m.engines && typeof m.engines === 'object' && !Array.isArray(m.engines)) ? { ncm: m.engines.ncm ? String(m.engines.ncm) : null, extrancm: m.engines.extrancm ? String(m.engines.extrancm) : null, api: m.engines.api ? String(m.engines.api) : null } : null,
    entry: firstEntry ? normalizeRelPath(firstEntry) : null,
    configSchema: normalizeConfigSchema(m.config),
    configPage: m.config && m.config.page ? normalizeRelPath(m.config.page) : null,
    injects: normalizeInjects(m.injects),
    hijacks: (m.hijacks && typeof m.hijacks === 'object' && !Array.isArray(m.hijacks)) ? m.hijacks : null,
    permissions: Array.isArray(m.permissions) ? Array.from(new Set(m.permissions.filter((x) => typeof x === 'string').slice(0, 32))) : [],
    binaries: Array.isArray(m.binaries) ? m.binaries.slice(0, 32) : [],
    library: m.library && typeof m.library === 'object' && !Array.isArray(m.library) ? { apiVersion: String(m.library.apiVersion || '') } : null,
    incompatibleWith: incompatibleSlugs(m),
    launchArgs: normalizeLaunchArgs(m.client && m.client.launchArgs),
    requirements: Array.isArray(m.requirements) ? Array.from(new Set(m.requirements.filter((x) => typeof x === 'string' && x).slice(0, 64))) : [],
    loadAfter: Array.isArray(m.loadAfter) ? Array.from(new Set(m.loadAfter.filter((x) => typeof x === 'string' && x).slice(0, 64))) : [],
    loadBefore: Array.isArray(m.loadBefore) ? Array.from(new Set(m.loadBefore.filter((x) => typeof x === 'string' && x).slice(0, 64))) : [],
  };
}

// Read one v2 .plugin zip. Throws with the validation errors; callers collect them.
export function readV2PluginInput(zipPath, index) {
  const zipName = path.basename(zipPath);
  const entries = readZipEntries(fs.readFileSync(zipPath), ZIP_LIMITS);
  if (!entries['manifest.json']) throw new Error('manifest.json missing');
  let manifest;
  try { manifest = JSON.parse(entries['manifest.json'].toString('utf8')); }
  catch (e) { throw new Error('manifest.json is not valid JSON: ' + String(e && e.message || e)); }
  if (Number(manifest.manifest_version) !== 2) { const e = new Error('not a manifest_version 2 package'); e.code = 'NOT_V2'; throw e; }
  const normalized = normalizeV2Manifest(manifest);
  const errors = validateV2Manifest(manifest, (rel) => !!findZipKey(entries, rel));
  if (errors.length) throw new Error('invalid v2 manifest: ' + errors.join('; '));
  const key = findZipKey(entries, normalized.entry);
  if (!key) throw new Error('entry file missing from zip: ' + normalized.entry);
  let code = entries[key].toString('utf8');
  code = code.split('(0, import_react3.createElement)').join('window.React.createElement');
  code = code.split('import_react2.default.createElement').join('window.React.createElement');
  code = code.split('import_react.default.createContext').join('window.React.createContext');
  return Object.assign({}, normalized, {
    index, zipPath, zipName, manifest,
    code, file: normalized.entry, entryFile: normalized.entry,
    entries,
  });
}

export function configDefaultsFromSchema(schema) {
  const out = {};
  const props = schema && schema.properties && typeof schema.properties === 'object' ? schema.properties : null;
  if (!props) return out;
  for (const [key, prop] of Object.entries(props)) {
    if (prop && typeof prop === 'object' && Object.prototype.hasOwnProperty.call(prop, 'default')) out[key] = prop.default;
  }
  return out;
}

function normalizeEngineRange(range) {
  return String(range || '').trim().split(/\s+/).map(function (part) {
    const m = part.match(/^(\^|~|>=|<=|>|<|=)?(\d+)(?:\.(\d+))?$/);
    if (!m) return part;
    return (m[1] || '=') + m[2] + '.' + (m[3] || '0') + '.0';
  }).join(' ');
}

// OO's v2 compatibility baseline is ExtraNCM 1.1.34 / API 2.0; ctx.env.frameworkVersion
// remains the adapter version. Returns null or a user-facing engine error.
export function engineErrorForV2(rec, clientVersion) {
  const eng = rec && rec.engines ? rec.engines : null;
  if (!eng) return null;
  try {
    if (eng.ncm && clientVersion && !satisfies(String(clientVersion), normalizeEngineRange(eng.ncm))) return '需要网易云 ' + eng.ncm + '，当前 ' + clientVersion;
    if (eng.extrancm && !satisfies(V2_EXTRA_BASELINE, normalizeEngineRange(eng.extrancm))) return '需要 ExtraNCM ' + eng.extrancm + '，当前兼容基线 ' + V2_EXTRA_BASELINE;
    if (eng.api && !satisfies(V2_API_BASELINE, normalizeEngineRange(eng.api))) return '需要 ExtraNCM API ' + eng.api + '，当前 2.0';
  } catch (e) { return 'engines 校验失败: ' + String(e && e.message || e); }
  return null;
}

export { parseVersion };

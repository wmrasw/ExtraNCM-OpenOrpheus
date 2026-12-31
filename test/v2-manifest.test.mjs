import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import zlib from 'node:zlib';
import { validateV2Manifest } from '../plugin/v2-validate.mjs';
import { normalizeV2Manifest, readV2PluginInput, configDefaultsFromSchema, engineErrorForV2, V2_EXTRA_BASELINE } from '../plugin/v2-manifest.mjs';

const helloManifest = {
  manifest_version: 2, api_version: '2.0', slug: 'hello-v2', name: 'Hello V2', version: '1.0.0', author: 'example', description: 'v2 hello world',
  injects: { Main: [{ file: 'main.js' }] },
  engines: { ncm: '>=3.1.41', extrancm: '>=1.0.0', api: '>=2.0' },
  config: { schema: { type: 'object', properties: { enabled: { type: 'boolean', default: true }, message: { type: 'string', default: 'Hello ExtraNCM' } } } }
};
const themeManifest = {
  manifest_version: 2, api_version: '2.0', slug: 'theme-accent', name: 'Accent 主题', version: '2.0.0', type: 'theme', slots: ['theme'],
  injects: { Main: [{ file: 'main.js' }] }, permissions: [],
  engines: { ncm: '>=3.1.41', extrancm: '>=1.0.0', api: '>=2.0' },
  config: { schema: { type: 'object', properties: { enabled: { type: 'boolean', default: true }, accentColor: { type: 'string', default: '#4263eb', format: 'color' } } } }
};

function makeZip(files) {
  const chunks = []; const centrals = []; let offset = 0;
  for (const [name, data] of Object.entries(files)) {
    const nameBuf = Buffer.from(name, 'utf8'); const raw = Buffer.from(data); const compressed = zlib.deflateRawSync(raw);
    const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8); local.writeUInt32LE(compressed.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(nameBuf.length, 26);
    const central = Buffer.alloc(46); central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x0800, 8); central.writeUInt16LE(8, 10); central.writeUInt32LE(compressed.length, 20); central.writeUInt32LE(raw.length, 24); central.writeUInt16LE(nameBuf.length, 28); central.writeUInt32LE(offset, 42);
    chunks.push(local, nameBuf, compressed); centrals.push(central, nameBuf); offset += local.length + nameBuf.length + compressed.length;
  }
  const cd = Buffer.concat(centrals); const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(Object.keys(files).length, 8); eocd.writeUInt16LE(Object.keys(files).length, 10); eocd.writeUInt32LE(cd.length, 12); eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...chunks, cd, eocd]);
}

test('v2 manifest: hello-v2 and theme-accent pass and normalize to apiVersion 2', () => {
  assert.deepEqual(validateV2Manifest(helloManifest, (f) => f === 'main.js'), []);
  assert.deepEqual(validateV2Manifest(themeManifest, (f) => f === 'main.js'), []);
  const h = normalizeV2Manifest(helloManifest);
  assert.equal(h.apiVersion, 2); assert.equal(h.manifestVersion, 2); assert.equal(h.entry, 'main.js');
  assert.deepEqual(h.slots, []);
  const t = normalizeV2Manifest(themeManifest);
  assert.equal(t.type, 'theme'); assert.deepEqual(t.slots, ['theme']);
  assert.deepEqual(configDefaultsFromSchema(h.configSchema), { enabled: true, message: 'Hello ExtraNCM' });
});

test('v2 manifest: rejects invalid version/slug/entry/permissions/slots/config', () => {
  const bads = [
    [{ ...helloManifest, manifest_version: 1 }, /manifest_version/],
    [{ ...helloManifest, slug: 'Hello V2' }, /slug/],
    [{ ...helloManifest, version: '1.0' }, /semver/],
    [{ ...helloManifest, injects: {}, entry: undefined }, /必须声明/],
    [{ ...helloManifest, permissions: ['unknown.permission'] }, /未知权限/],
    [{ ...helloManifest, slots: ['theme', 'theme'] }, /slots 不能重复/],
    [{ ...helloManifest, config: { schema: {} } }, /properties/],
  ];
  for (const [m, re] of bads) assert.ok(validateV2Manifest(m, () => true).some((e) => re.test(e)), JSON.stringify(re));
  assert.ok(validateV2Manifest(helloManifest, (f) => f === 'other.js').some((e) => /入口文件不存在/.test(e)));
});

test('v2 manifest: engines use ExtraNCM 1.1.45 compatibility baseline and API 2.0', () => {
  assert.equal(engineErrorForV2(normalizeV2Manifest(helloManifest), '3.1.44.205670'), null);
  assert.equal(engineErrorForV2(normalizeV2Manifest({ ...helloManifest, engines: { extrancm: '>=1.1.25' } }), '3.1.44.205670'), null);
  assert.equal(engineErrorForV2(normalizeV2Manifest({ ...helloManifest, engines: { extrancm: '>=1.1.33' } }), '3.1.44.205670'), null);
  assert.equal(engineErrorForV2(normalizeV2Manifest({ ...helloManifest, engines: { extrancm: '>=1.1.34' } }), '3.1.44.205670'), null);
  assert.equal(engineErrorForV2(normalizeV2Manifest({ ...helloManifest, engines: { extrancm: '>=1.1.43' } }), '3.1.44.205670'), null);
  assert.equal(engineErrorForV2(normalizeV2Manifest({ ...helloManifest, engines: { extrancm: '>=1.1.44' } }), '3.1.44.205670'), null);
  assert.equal(engineErrorForV2(normalizeV2Manifest({ ...helloManifest, engines: { extrancm: '>=1.1.45' } }), '3.1.44.205670'), null);
  assert.match(engineErrorForV2(normalizeV2Manifest({ ...helloManifest, engines: { extrancm: '>=1.1.46' } }), '3.1.44.205670'), /ExtraNCM/);
  assert.match(engineErrorForV2(normalizeV2Manifest({ ...helloManifest, engines: { extrancm: '>=2.0.0' } }), '3.1.44.205670'), /ExtraNCM/);
  assert.match(engineErrorForV2(normalizeV2Manifest({ ...helloManifest, engines: { ncm: '>=9.0.0' } }), '3.1.44.205670'), /网易云/);
  assert.match(engineErrorForV2(normalizeV2Manifest({ ...helloManifest, engines: { api: '>=3.0.0' } }), '3.1.44.205670'), /API/);
});

test('v2 manifest: V2_EXTRA_BASELINE is exactly 1.1.45 and ^1.1.45 / ~1.1.45 / <1.2.0 are accepted', () => {
  assert.equal(V2_EXTRA_BASELINE, '1.1.45');
  for (const range of ['1.1.45', '=1.1.45', '^1.1.45', '~1.1.45', '<1.2.0', '>=1.1.45', '>=1.1.44', '>=1.1.43']) {
    const rec = normalizeV2Manifest({ ...helloManifest, engines: { ...helloManifest.engines, extrancm: range } });
    assert.equal(engineErrorForV2(rec, '3.1.44.205670'), null, range + ' should accept baseline 1.1.45');
  }
  for (const range of ['1.1.44', '>1.1.45', '^1.1.46', '~1.1.46', '>=1.1.46', '^1.2.0']) {
    const rec = normalizeV2Manifest({ ...helloManifest, engines: { ...helloManifest.engines, extrancm: range } });
    assert.match(engineErrorForV2(rec, '3.1.44.205670'), /ExtraNCM/, range + ' should reject baseline 1.1.45');
  }
});

const menuCustomManifest = {
  manifest_version: 2, api_version: '2.0', slug: 'menu-custom', name: '右键菜单示例（ctx.menu）', version: '1.0.0',
  author: 'ExtraNCM Examples',
  description: 'ctx.menu payload 级右键菜单示例：按 menu.kind 隐藏/改文案/改图标颜色，并新增带 onClick 的菜单项；不渲染 HTML。',
  injects: { Main: [{ file: 'main.js' }] }, permissions: [],
  engines: { ncm: '>=3.1.41', extrancm: '>=1.1.33', api: '>=2.0' }
};

test('v2 manifest: menu-custom example manifest passes validation, zip read, and the 1.1.45 gate', () => {
  assert.deepEqual(validateV2Manifest(menuCustomManifest, (f) => f === 'main.js'), []);
  const rec = normalizeV2Manifest(menuCustomManifest);
  assert.equal(rec.slug, 'menu-custom');
  assert.equal(rec.entry, 'main.js');
  assert.equal(rec.apiVersion, 2);
  assert.equal(engineErrorForV2(rec, '3.1.44.205670'), null);
  const root = mkdtempSync(join(tmpdir(), 'oo-menu-custom-'));
  try {
    const zipPath = join(root, 'menu-custom-1.0.0.plugin');
    writeFileSync(zipPath, makeZip({ 'manifest.json': JSON.stringify(menuCustomManifest), 'main.js': 'plugin.onLoad(function(ctx){ ctx.dispose(function(){}); });' }));
    const zipped = readV2PluginInput(zipPath, 0);
    assert.equal(zipped.slug, 'menu-custom');
    assert.equal(engineErrorForV2(zipped, '3.1.44.205670'), null);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('v2 manifest: reads a v2 zip with ZIP limits and rejects traversal', () => {
  const root = mkdtempSync(join(tmpdir(), 'oo-v2-manifest-'));
  try {
    const zipPath = join(root, 'hello-v2.plugin');
    writeFileSync(zipPath, makeZip({ 'manifest.json': JSON.stringify(helloManifest), 'main.js': 'plugin.onLoad(function(ctx){ctx.dispose(function(){});});' }));
    const rec = readV2PluginInput(zipPath, 0);
    assert.equal(rec.slug, 'hello-v2'); assert.equal(rec.apiVersion, 2); assert.equal(rec.entry, 'main.js');
    assert.match(rec.code, /ctx\.dispose/);
    const badPath = join(root, 'good-v2.plugin');
    writeFileSync(badPath, makeZip({ 'manifest.json': JSON.stringify({ ...helloManifest, manifest_version: 1 }), 'main.js': '' }));
    assert.throws(() => readV2PluginInput(badPath, 1), /manifest_version 2/);
    const traversalPath = join(root, 'traversal.plugin');
    writeFileSync(traversalPath, makeZip({ 'manifest.json': JSON.stringify(helloManifest), 'main.js': 'plugin.onLoad(function(){});', '../escape.txt': 'evil' }));
    assert.throws(() => readV2PluginInput(traversalPath, 2), /非法路径/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

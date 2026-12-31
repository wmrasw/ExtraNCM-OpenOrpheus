import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readZipEntries, ZIP_LIMITS } from '../plugin/zip-utils.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packSource = readFileSync(path.join(ROOT, 'scripts/pack.mjs'), 'utf8');
const allowMatch = packSource.match(/const RUNTIME_FILES = \[([\s\S]*?)\];/);
assert.ok(allowMatch, 'RUNTIME_FILES allowlist found');
const runtimeAllow = [...allowMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

function walk(dir, prefix = '') {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? prefix + '/' + entry.name : entry.name;
    if (entry.isDirectory()) out.push(...walk(path.join(dir, entry.name), rel));
    else out.push(rel);
  }
  return out;
}

test('pack allowlist: RUNTIME_FILES exactly matches plugin/ runtime tree', () => {
  const actual = walk(path.join(ROOT, 'plugin')).sort();
  assert.deepEqual(actual, [...runtimeAllow].sort());
  assert.ok(actual.includes('metadata.json'));
  assert.ok(runtimeAllow.every((f) => !/\.plugin$|(^|\/)docs\/|(^|\/)test\//.test(f)));
});

test('plugin icon: metadata.icon points to a packaged PNG under plugin/assets', () => {
  const meta = JSON.parse(readFileSync(path.join(ROOT, 'plugin/metadata.json'), 'utf8'));
  assert.equal(meta.icon, 'icon.png');
  assert.ok(runtimeAllow.includes('assets/' + meta.icon));
  const png = readFileSync(path.join(ROOT, 'plugin/assets', meta.icon));
  assert.ok(png.length > 1000);
  assert.equal(png.subarray(1, 4).toString('ascii'), 'PNG');
});

test('package scripts: pack is an alias of pack:alpha', () => {
  const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.ok(pkg.scripts.pack);
  assert.equal(pkg.scripts.pack, pkg.scripts['pack:alpha']);
});

const manifestPath = path.join(ROOT, 'dist', 'extrancm-openorheus-0.3.0.manifest.json');
const zipPath = path.join(ROOT, 'dist', 'extrancm-openorheus-0.3.0.zip');

test('pack manifest/zip: release assets agree with allowlist (when dist is present)', { skip: !existsSync(manifestPath) || !existsSync(zipPath) }, () => {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const zip = readFileSync(zipPath);
  const entries = readZipEntries(zip, ZIP_LIMITS);
  const paths = manifest.files.map((f) => f.path).sort();
  assert.deepEqual(paths, Object.keys(entries).sort());
  const prefix = manifest.id + '/';
  assert.ok(paths.every((p) => p.startsWith(prefix)));
  assert.deepEqual(paths, [...runtimeAllow, 'LICENSE', 'NOTICE'].map((f) => prefix + f).sort());
  assert.equal(manifest.bytes, zip.length);
  assert.equal(createHash('sha256').update(zip).digest('hex'), manifest.sha256);
  assert.equal(readFileSync(zipPath + '.sha256', 'utf8').trim(), manifest.sha256 + '  ' + path.basename(zipPath));
  assert.equal(manifest.version, JSON.parse(readFileSync(path.join(ROOT, 'plugin/metadata.json'), 'utf8')).version);
  assert.equal(manifest.version, JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version);
});

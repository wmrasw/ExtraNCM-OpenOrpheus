#!/usr/bin/env node
// Build the release zip that contains only the runtime files and license notices.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PLUGIN = path.join(ROOT, 'plugin');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const meta = JSON.parse(fs.readFileSync(path.join(PLUGIN, 'metadata.json'), 'utf8'));
if (pkg.version !== meta.version) throw new Error('package.json version ' + pkg.version + ' != plugin metadata version ' + meta.version);
if (!meta.id || !meta.realms || !meta.realms.main || !meta.realms.preload) throw new Error('plugin metadata missing id/realms');

const RUNTIME_FILES = ['metadata.json', 'main.mjs', 'v1-bridge.mjs', 'platform-env.mjs', 'extra-ncm-link.mjs', 'preload.cjs', 'plugin-manager.cjs', 'bootstrap-multi.js', 'bootstrap-v2.js', 'v2-manifest.mjs', 'v2-validate.mjs', 'v2-semver.mjs', 'v2-slots.mjs', 'v2-launch-args.mjs', 'v2-incompatible.mjs', 'v2-compat-guard.js', 'v2-host-services.mjs', 'v2-net.mjs', 'v2-pick.mjs', 'v2-assets.mjs', 'v2-process.mjs', 'v2-overlay.mjs', 'overlay-preload.cjs', 'v2-layers.js', 'v2-pages.js', 'v2-audio.js', 'native-menu-v2.js', 'config-host.css', 'config-status.mjs', 'control-server.mjs', 'startup-hijack-template.js', 'boot-mask.js', 'boot-mask-config.mjs', 'version-guard.mjs', 'manager-hotkey.mjs', 'adapter-paths.mjs', 'zip-utils.mjs', 'page-injects.mjs', 'app-config.mjs', 'hijack-builtins.json', 'assets/configuration/index.mjs', 'assets/configuration/config.css', 'assets/icon.png'];
const LICENSE_FILES = ['LICENSE', 'NOTICE'];
const folder = meta.id;
const outDir = path.join(ROOT, 'dist');
const stem = 'extrancm-openorheus-' + pkg.version;
const zipPath = path.join(outDir, stem + '.zip');
const shaPath = zipPath + '.sha256';
const manifestPath = path.join(outDir, stem + '.manifest.json');

const entries = [];
for (const name of RUNTIME_FILES) {
  const file = path.join(PLUGIN, name);
  if (!fs.existsSync(file)) throw new Error('missing runtime file: plugin/' + name);
  entries.push({ name: folder + '/' + name, data: fs.readFileSync(file) });
}
for (const name of LICENSE_FILES) {
  const file = path.join(ROOT, name);
  if (!fs.existsSync(file)) throw new Error('missing license file: ' + name);
  entries.push({ name: folder + '/' + name, data: fs.readFileSync(file) });
}
const forbidden = entries.filter((e) => /\.plugin$|alpha-|fixture|node_modules|\/docs\/|\/test\//i.test(e.name));
if (forbidden.length) throw new Error('forbidden file in package: ' + forbidden.map((e) => e.name).join(', '));

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); crcTable[n] = c >>> 0; }
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

function writeZip(files) {
  const now = new Date();
  const time = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xffff;
  const date = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xffff;
  const chunks = [];
  const centrals = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name, 'utf8');
    const data = file.data;
    const compressed = zlib.deflateRawSync(data, { level: 9 });
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    chunks.push(local, name, compressed);
    centrals.push(central, name);
    offset += local.length + name.length + compressed.length;
  }
  const centralBuf = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...chunks, centralBuf, eocd]);
}

fs.mkdirSync(outDir, { recursive: true });
const zip = writeZip(entries);
fs.writeFileSync(zipPath, zip);
const sha = createHash('sha256').update(zip).digest('hex');
fs.writeFileSync(shaPath, sha + '  ' + path.basename(zipPath) + '\n');
const manifest = { name: 'ExtraNCM OpenOrpheus', id: meta.id, version: pkg.version, zip: path.basename(zipPath), sha256: sha, bytes: zip.length, files: entries.map((e) => ({ path: e.name, bytes: e.data.length })) };
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log('Packed ' + path.relative(ROOT, zipPath) + ' (' + zip.length + ' bytes)');
console.log('sha256 ' + sha);
console.log('files: ' + entries.length + ' -> ' + entries.map((e) => e.name.split('/').pop()).join(', '));
console.log('manifest: ' + path.relative(ROOT, manifestPath));

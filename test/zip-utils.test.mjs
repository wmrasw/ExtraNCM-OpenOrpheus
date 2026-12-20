import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import zlib from 'node:zlib';
import { readZipEntries, safeEntryRel, unzipToDirectory, ZIP_LIMITS } from '../plugin/zip-utils.mjs';

function makeZip(files) {
  const chunks = []; const centrals = []; let offset = 0;
  for (const [name, data] of Object.entries(files)) {
    const nameBuf = Buffer.from(name, 'utf8');
    const compressed = zlib.deflateRawSync(Buffer.from(data));
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8);
    local.writeUInt32LE(compressed.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(nameBuf.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x0800, 8); central.writeUInt16LE(8, 10);
    central.writeUInt32LE(compressed.length, 20); central.writeUInt32LE(data.length, 24); central.writeUInt16LE(nameBuf.length, 28); central.writeUInt32LE(offset, 42);
    chunks.push(local, nameBuf, compressed); centrals.push(central, nameBuf); offset += local.length + nameBuf.length + compressed.length;
  }
  const cd = Buffer.concat(centrals); const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(Object.keys(files).length, 8); eocd.writeUInt16LE(Object.keys(files).length, 10); eocd.writeUInt32LE(cd.length, 12); eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...chunks, cd, eocd]);
}

test('zip-utils extracts a nested zip into the destination and preserves bytes', () => {
  const root = mkdtempSync(join(tmpdir(), 'oo-unzip-'));
  try {
    const dest = join(root, 'out');
    const zip = makeZip({ 'hello.txt': Buffer.from('hello from unzip'), 'nested/data.bin': Buffer.from([1, 2, 3, 250]) });
    assert.deepEqual(Array.from(readZipEntries(zip)['hello.txt']), Array.from(Buffer.from('hello from unzip')));
    assert.equal(unzipToDirectory(zip, dest), true);
    assert.equal(readFileSync(join(dest, 'hello.txt'), 'utf8'), 'hello from unzip');
    assert.deepEqual(Array.from(readFileSync(join(dest, 'nested', 'data.bin'))), [1, 2, 3, 250]);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('zip-utils rejects zip-slip entries and enforces the official per-file limit', () => {
  const root = mkdtempSync(join(tmpdir(), 'oo-unzip-bad-'));
  try {
    const bad = makeZip({ '../escape.txt': Buffer.from('evil') });
    assert.equal(safeEntryRel('../escape.txt'), null);
    assert.throws(() => unzipToDirectory(bad, join(root, 'out')), /非法路径/);
    assert.equal(existsSync(join(root, 'escape.txt')), false);
    const good = makeZip({ 'four.bin': Buffer.from([1, 2, 3, 4]) });
    assert.throws(() => readZipEntries(good, { ...ZIP_LIMITS, maxFile: 2 }), /单文件过大/);
    assert.throws(() => readZipEntries(good, { ...ZIP_LIMITS, maxEntries: 0 }), /数量过多/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

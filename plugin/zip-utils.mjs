import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';

export const ZIP_LIMITS = {
  maxCompressed: 64 * 1024 * 1024,
  maxEntries: 4096,
  maxFile: 64 * 1024 * 1024,
  maxTotal: 256 * 1024 * 1024,
};

// Same rejection rules as main src/shared/zip.mjs safeEntryRel: no absolute / drive / .. paths.
export function safeEntryRel(name) {
  const rel = String(name || '').replace(/\\/g, '/').replace(/^\.\//, '');
  if (!rel || rel.endsWith('/')) return null;
  if (rel.startsWith('/') || /^[A-Za-z]:/.test(rel)) return null;
  const parts = rel.split('/');
  if (parts.some((p) => p === '..' || p === '')) return null;
  return rel;
}

export function readZipEntries(buf, limits) {
  if (limits && buf.length > limits.maxCompressed) throw new Error('压缩包过大');
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0 && i >= buf.length - 22 - 65535; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('ZIP EOCD not found');
  const count = buf.readUInt16LE(eocd + 10);
  if (limits && count > limits.maxEntries) throw new Error('压缩包文件数量过多');
  let off = buf.readUInt32LE(eocd + 16);
  const out = {};
  let total = 0;
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(off) !== 0x02014b50) throw new Error('bad ZIP central header at ' + off);
    const method = buf.readUInt16LE(off + 10);
    const csize = buf.readUInt32LE(off + 20);
    const usize = buf.readUInt32LE(off + 24);
    const nlen = buf.readUInt16LE(off + 28);
    const elen = buf.readUInt16LE(off + 30);
    const clen = buf.readUInt16LE(off + 32);
    const lho = buf.readUInt32LE(off + 42);
    const name = buf.toString('utf8', off + 46, off + 46 + nlen);
    if (limits && !name.endsWith('/')) {
      const rel = safeEntryRel(name);
      if (!rel) throw new Error('压缩包包含非法路径: ' + name);
      if (usize > limits.maxFile) throw new Error('压缩包单文件过大: ' + rel);
      total += usize;
      if (total > limits.maxTotal) throw new Error('压缩包解压后过大');
    }
    const lnlen = buf.readUInt16LE(lho + 26);
    const lelen = buf.readUInt16LE(lho + 28);
    const start = lho + 30 + lnlen + lelen;
    const comp = buf.subarray(start, start + csize);
    let data;
    if (method === 0) data = comp;
    else if (method === 8) data = zlib.inflateRawSync(comp);
    else throw new Error('unsupported ZIP method ' + method + ' for ' + name);
    out[name] = data;
    off += 46 + nlen + elen + clen;
  }
  return out;
}

export function unzipToDirectory(buffer, destPath, limits = ZIP_LIMITS) {
  const entries = readZipEntries(buffer, limits);
  const dest = path.resolve(String(destPath || ''));
  for (const name of Object.keys(entries)) {
    const rel = safeEntryRel(name);
    if (!rel) continue; // explicit directory entries are created by mkdir on demand
    const target = path.join(dest, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, entries[name]);
  }
  return true;
}

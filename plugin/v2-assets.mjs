// v2 ctx.assets.url — serve read-only files from the plugin's unpacked package.
// The URL carries the per-load capability so it can be fetched by <img>/CSS without the manager token.
import fs from 'node:fs';
import path from 'node:path';

const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.bmp': 'image/bmp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.avif': 'image/avif',
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.html': 'text/html; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.flac': 'audio/flac',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime'
};

export function mimeForAsset(file) {
  return MIME[path.extname(String(file || '')).toLowerCase()] || 'application/octet-stream';
}

export function resolvePluginAsset(rootDir, rel) {
  const root = path.resolve(String(rootDir || ''));
  const raw = String(rel == null ? '' : rel);
  if (!raw || raw.indexOf('\0') >= 0) throw new Error('asset path invalid');
  if (/^[A-Za-z]:[\\/]/.test(raw) || raw.startsWith('/') || raw.startsWith('\\') || raw.startsWith('//')) throw new Error('asset path not allowed');
  const file = path.resolve(root, raw);
  if (file !== root && !file.startsWith(root + path.sep)) throw new Error('asset path not allowed');
  let st;
  try { st = fs.statSync(file); } catch (e) { throw new Error('asset not found'); }
  if (!st.isFile()) throw new Error('asset not found');
  if (st.size > 64 * 1024 * 1024) throw new Error('asset too large');
  return { file: file, size: st.size, contentType: mimeForAsset(file) };
}

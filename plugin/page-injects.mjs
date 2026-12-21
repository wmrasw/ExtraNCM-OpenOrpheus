// Resolve manifest.injects for a page URL (Main/app.html, subApp and other /pub/*.html pages).
// Mirrors the official ExtraNCM `injectFilesForPage()` matching order; pure helpers so tests do not need Electron.

export function pageInfo(rawUrl) {
  const href = String(rawUrl || '');
  let pathname = href;
  try { pathname = new URL(href).pathname || '/'; } catch (e) {
    pathname = href.split(/[?#]/)[0] || '/';
  }
  const lower = pathname.toLowerCase();
  const isMain = lower.indexOf('/pub/app.html') >= 0;
  const isSubApp = lower.indexOf('/pub/subapp.html') >= 0;
  const target = isSubApp ? 'subApp' : (isMain ? 'main' : pathname);
  return { href, pathname, isMain, isSubApp, target };
}

export function isExtraPageUrl(rawUrl) {
  const href = String(rawUrl || '');
  if (href.indexOf('orpheus://') !== 0) return false;
  if (/crashrestore/i.test(href) || /\/devtools\//i.test(href)) return false;
  if (!/\/pub\/[^?#\s]+\.html(?:[?#]|$)/i.test(href)) return false;
  return !pageInfo(href).isMain;
}

// pet-desktop has a one-shot modalReady/runtime-input handshake: the extra-page hijack path
// reloads it (after Page.addScriptToEvaluateOnNewDocument) and the reload re-emits modalReady
// after pendingInputs was consumed -> rendererFailed missing-input -> 宠物渲染失败. Treat this
// internal window as out-of-scope for subApp injects/hijack so it behaves like stock ExtraNCM.
export function isPetDesktopPageUrl(rawUrl) {
  const href = String(rawUrl || '');
  if (href.indexOf('orpheus://') !== 0) return false;
  try {
    const u = new URL(href);
    return /\/pub\/subApp\.html$/i.test(u.pathname) && u.searchParams.get('route') === 'pet-desktop';
  } catch (e) { return false; }
}

function cleanFile(value) {
  if (typeof value !== 'string') return '';
  let file = value.trim().replace(/\\/g, '/').replace(/^\.\//, '');
  if (!file || file.startsWith('/') || /^[A-Za-z]:/.test(file)) return '';
  if (file.split('/').indexOf('..') >= 0) return '';
  if (!/\.(js|mjs)$/i.test(file)) return '';
  return file;
}

export function normalizeInjects(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const key of Object.keys(raw)) {
    const list = Array.isArray(raw[key]) ? raw[key] : [raw[key]];
    const files = list.map(function (item) { return cleanFile(item && typeof item === 'object' ? item.file : item); }).filter(Boolean);
    if (files.length) out[String(key)] = files;
  }
  return out;
}

export function injectFilesForPage(manifest, pageUrl) {
  const map = normalizeInjects(manifest && manifest.injects ? manifest.injects : manifest);
  const names = Object.keys(map);
  if (!names.length) return [];
  const info = pageInfo(pageUrl);
  const keys = [];
  if (info.isMain) keys.push('Main', '/pub/app.html');
  keys.push(info.pathname, info.href);
  for (const key of keys) {
    if (Array.isArray(map[key]) && map[key].length) return map[key].slice();
  }
  for (const key of names) {
    if (key && (info.pathname.indexOf(key) >= 0 || info.href.indexOf(key) >= 0)) return map[key].slice();
  }
  return [];
}

// Token-protected loopback control channel for the ExtraNCM Open Orpheus adapter.
//
// The manager (a separate ExtraNCM main process) reads control.json from the
// adapter directory and talks to this server directly. Tokens never go into
// /api responses; only the local descriptor file carries them.
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

export const CONTROL_FILE_NAME = 'control.json';
export const CONTROL_HEADER = 'x-open-orpheus-control';
export const CONTROL_SCHEMA_VERSION = 1;
const MAX_BODY_BYTES = 16 * 1024;
const PLUGIN_PAGE_CSP = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'none'; media-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none';";
const ASSET_CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,HEAD,OPTIONS', 'access-control-allow-headers': '*' };

function sendJson(res, status, value) {
  try {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'connection': 'close' });
    res.end(JSON.stringify(value));
  } catch {}
}

function sameToken(expected, got) {
  const a = Buffer.from(String(expected || ''));
  const b = Buffer.from(String(got || ''));
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let done = false;
    const fail = (status, message) => { if (done) return; done = true; const e = new Error(message); e.statusCode = status; reject(e); try { req.resume(); } catch {} };
    req.on('data', (c) => { if (done) return; size += c.length; if (size > MAX_BODY_BYTES) { fail(413, 'request body too large'); return; } chunks.push(c); });
    req.on('end', () => { if (done) return; done = true; try { const text = Buffer.concat(chunks).toString('utf8') || '{}'; const parsed = JSON.parse(text); resolve(parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}); } catch { fail(400, 'invalid JSON body'); } });
    req.on('error', () => fail(400, 'request read failed'));
  });
}

function slugIsValid(slug) { return typeof slug === 'string' && /^[A-Za-z0-9._-]{1,120}$/.test(slug); }

export async function startControlServer({ adapterDir, adapterId, adapterVersion, getState, reloadMain, setPluginEnabled, openConfig, setPluginConfig, pluginSecrets, resolveV2Asset, restartApp, uninstallPlugin, cleanupStorageKeys, log = () => {}, startedAt = new Date().toISOString() }) {
  const descriptorPath = path.join(adapterDir, CONTROL_FILE_NAME);
  const token = crypto.randomBytes(24).toString('hex');
  let port = 0;
  let stopping = false;

  const capabilities = { reload: true, pluginToggle: true, pluginConfig: typeof openConfig === 'function', pluginConfigSave: typeof setPluginConfig === 'function', pluginSecrets: typeof pluginSecrets === 'function', pluginAssets: typeof resolveV2Asset === 'function', pluginUninstall: typeof uninstallPlugin === 'function', pluginStorageCleanup: typeof cleanupStorageKeys === 'function', restart: typeof restartApp === 'function' };
  const server = http.createServer((req, res) => {
    Promise.resolve().then(async () => {
      const host = String(req.headers.host || '');
      const allowedHosts = port ? ['127.0.0.1:' + port, 'localhost:' + port] : [];
      if (allowedHosts.length && allowedHosts.indexOf(host) < 0) { sendJson(res, 403, { ok: false, error: 'forbidden host' }); return; }
      const u = new URL(req.url || '/', 'http://127.0.0.1');
      if ((req.method === 'GET' || req.method === 'HEAD') && u.pathname.indexOf('/v1/assets/') === 0) {
        if (typeof resolveV2Asset !== 'function') { sendJson(res, 404, { ok: false, error: 'not found' }); return; }
        const am = u.pathname.match(/^\/v1\/assets\/([0-9a-f]{32})\/(.+)$/);
        if (!am) { sendJson(res, 404, { ok: false, error: 'not found' }); return; }
        let rel = '';
        try { rel = decodeURIComponent(am[2]); } catch (e) { sendJson(res, 400, { ok: false, error: 'invalid asset path' }); return; }
        const found = resolveV2Asset(am[1], rel);
        const st = fs.statSync(found.file);
        res.writeHead(200, Object.assign({ 'content-type': found.contentType || 'application/octet-stream', 'content-length': st.size, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': PLUGIN_PAGE_CSP, 'referrer-policy': 'no-referrer' }, ASSET_CORS));
        if (req.method === 'HEAD') { res.end(); return; }
        fs.createReadStream(found.file).pipe(res);
        return;
      }
      if (req.method === 'OPTIONS' && u.pathname.indexOf('/v1/assets/') === 0) {
        res.writeHead(204, Object.assign({ 'cache-control': 'no-store' }, ASSET_CORS));
        res.end();
        return;
      }
      if (!sameToken(token, req.headers[CONTROL_HEADER])) { sendJson(res, 401, { ok: false, error: 'unauthorized' }); return; }
      if (req.method === 'GET' && u.pathname === '/v1/health') {
        let state = null; try { state = getState ? getState() : null; } catch (e) { state = { error: String(e && e.message || e) }; }
        sendJson(res, 200, { ok: true, service: 'extrancm-openorpheus-control', schemaVersion: CONTROL_SCHEMA_VERSION, adapterId, adapterVersion, pid: process.pid, startedAt, capabilities, state });
        return;
      }
      if (req.method === 'POST' && u.pathname === '/v1/actions/reload') {
        if (typeof reloadMain !== 'function') { sendJson(res, 501, { ok: false, error: 'reload is not supported' }); return; }
        const result = await reloadMain();
        sendJson(res, 200, { ok: true, action: 'reload', result: result || null });
        return;
      }
      if (req.method === 'POST' && u.pathname === '/v1/actions/plugin-enabled') {
        if (typeof setPluginEnabled !== 'function') { sendJson(res, 501, { ok: false, error: 'plugin toggle is not supported' }); return; }
        const body = await readJsonBody(req);
        if (!slugIsValid(body.slug)) { sendJson(res, 400, { ok: false, error: 'invalid slug' }); return; }
        if (typeof body.enabled !== 'boolean') { sendJson(res, 400, { ok: false, error: 'enabled must be a boolean' }); return; }
        const result = await setPluginEnabled(body.slug, body.enabled);
        sendJson(res, 200, { ok: true, action: 'plugin-enabled', slug: body.slug, enabled: body.enabled, result: result || null });
        return;
      }
      if (req.method === 'POST' && u.pathname === '/v1/actions/plugin-config') {
        if (typeof setPluginConfig !== 'function') { sendJson(res, 501, { ok: false, error: 'v2 plugin config save is not supported' }); return; }
        const body = await readJsonBody(req);
        if (!slugIsValid(body.slug)) { sendJson(res, 400, { ok: false, error: 'invalid slug' }); return; }
        if (!body.config || typeof body.config !== 'object' || Array.isArray(body.config)) { sendJson(res, 400, { ok: false, error: 'config must be an object' }); return; }
        const result = await setPluginConfig(body.slug, body.config);
        sendJson(res, 200, { ok: true, action: 'plugin-config', slug: body.slug, result: result || null });
        return;
      }
      if (req.method === 'POST' && u.pathname === '/v1/actions/plugin-secrets') {
        if (typeof pluginSecrets !== 'function') { sendJson(res, 501, { ok: false, error: 'v2 plugin secrets are not supported' }); return; }
        const body = await readJsonBody(req);
        if (!slugIsValid(body.slug)) { sendJson(res, 400, { ok: false, error: 'invalid slug' }); return; }
        const op = String(body.op || '');
        if (['list', 'set', 'remove'].indexOf(op) < 0) { sendJson(res, 400, { ok: false, error: 'invalid secrets op' }); return; }
        if (op !== 'list' && (typeof body.name !== 'string' || !body.name || body.name.length > 200)) { sendJson(res, 400, { ok: false, error: 'invalid secret name' }); return; }
        if (op === 'set' && body.value != null && String(body.value).length > 1024 * 1024) { sendJson(res, 400, { ok: false, error: 'secret value too large' }); return; }
        const result = await pluginSecrets(body.slug, op, body.name, body.value);
        sendJson(res, 200, { ok: true, action: 'plugin-secrets', slug: body.slug, result: result || null });
        return;
      }
      if (req.method === 'POST' && u.pathname === '/v1/actions/open-config') {
        if (typeof openConfig !== 'function') { sendJson(res, 501, { ok: false, error: 'plugin config is not supported' }); return; }
        const body = await readJsonBody(req);
        if (!slugIsValid(body.slug)) { sendJson(res, 400, { ok: false, error: 'invalid slug' }); return; }
        const result = await openConfig(body.slug);
        sendJson(res, 200, { ok: true, action: 'open-config', slug: body.slug, result: result || null });
        return;
      }
      if (req.method === 'POST' && u.pathname === '/v1/actions/uninstall-plugin') {
        if (typeof uninstallPlugin !== 'function') { sendJson(res, 501, { ok: false, error: 'plugin uninstall cleanup is not supported' }); return; }
        const body = await readJsonBody(req);
        if (!slugIsValid(body.slug)) { sendJson(res, 400, { ok: false, error: 'invalid slug' }); return; }
        if (body.keepData !== undefined && typeof body.keepData !== 'boolean') { sendJson(res, 400, { ok: false, error: 'keepData must be a boolean' }); return; }
        const result = await uninstallPlugin(body.slug, body.keepData === true);
        sendJson(res, 200, { ok: true, action: 'uninstall-plugin', slug: body.slug, keepData: body.keepData === true, result: result || null });
        return;
      }
      if (req.method === 'POST' && u.pathname === '/v1/actions/cleanup-storage-keys') {
        if (typeof cleanupStorageKeys !== 'function') { sendJson(res, 501, { ok: false, error: 'plugin storage cleanup is not supported' }); return; }
        const body = await readJsonBody(req);
        if (!slugIsValid(body.slug)) { sendJson(res, 400, { ok: false, error: 'invalid slug' }); return; }
        if (!Array.isArray(body.keys) || !body.keys.length || body.keys.length > 500 || body.keys.some((k) => typeof k !== 'string' || !k || k.length > 500)) { sendJson(res, 400, { ok: false, error: 'invalid keys' }); return; }
        const result = await cleanupStorageKeys(body.slug, body.keys.slice());
        sendJson(res, 200, { ok: true, action: 'cleanup-storage-keys', slug: body.slug, result: result || null });
        return;
      }
      if (req.method === 'POST' && u.pathname === '/v1/actions/restart') {
        if (typeof restartApp !== 'function') { sendJson(res, 501, { ok: false, error: 'restart is not supported' }); return; }
        const result = await restartApp();
        sendJson(res, 200, { ok: true, action: 'restart', result: result || null });
        return;
      }
      sendJson(res, 404, { ok: false, error: 'not found' });
    }).catch((e) => {
      const status = Number(e && e.statusCode) || 500;
      const message = String((e && e.message) || e);
      if (status >= 500) log('control server error', message);
      sendJson(res, status, { ok: false, error: message });
    });
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => { server.removeListener('error', reject); resolve(); });
  });
  port = server.address().port;
  const descriptor = { schemaVersion: CONTROL_SCHEMA_VERSION, service: 'extrancm-openorpheus-control', host: 'open-orpheus', adapterId, adapterVersion, token, port, pid: process.pid, startedAt, capabilities };
  const tmpPath = descriptorPath + '.tmp-' + process.pid;
  try {
    fs.writeFileSync(tmpPath, JSON.stringify(descriptor, null, 2), { mode: 0o600 });
    fs.renameSync(tmpPath, descriptorPath);
  } catch (e) {
    try { fs.unlinkSync(tmpPath); } catch {}
    await new Promise((resolve) => server.close(() => resolve()));
    throw e;
  }
  log('control server started', { port, pid: process.pid });

  async function stop() {
    if (stopping) return;
    stopping = true;
    await new Promise((resolve) => { try { server.close(() => resolve()); } catch { resolve(); } try { server.closeAllConnections?.(); } catch {} });
    try { const current = JSON.parse(fs.readFileSync(descriptorPath, 'utf8')); if (current && current.token === token) fs.unlinkSync(descriptorPath); } catch {}
    log('control server stopped');
  }
  return { port, descriptorPath, stop };
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startControlServer, CONTROL_FILE_NAME, CONTROL_HEADER } from '../plugin/control-server.mjs';

async function get(port, pathname, token) {
  const r = await fetch('http://127.0.0.1:' + port + pathname, { headers: token === undefined ? {} : { [CONTROL_HEADER]: token } });
  let body = null; try { body = await r.json(); } catch {}
  return { status: r.status, body };
}
async function post(port, pathname, token, body) {
  const r = await fetch('http://127.0.0.1:' + port + pathname, { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, token === undefined ? {} : { [CONTROL_HEADER]: token }), body: JSON.stringify(body || {}) });
  let j = null; try { j = await r.json(); } catch {}
  return { status: r.status, body: j };
}

test('control server: authenticated health and actions, descriptor cleanup', async () => {
  const root = mkdtempSync(join(tmpdir(), 'extrancm-control-'));
  const calls = [];
  let server = null;
  try {
    server = await startControlServer({
      adapterDir: root, adapterId: 'com.example.adapter', adapterVersion: '9.9.9',
      getState: () => ({ active: true, injected: true, tickCount: 2 }),
      reloadMain: async () => { calls.push(['reload']); return { requested: true }; },
      setPluginEnabled: async (slug, enabled) => { calls.push(['toggle', slug, enabled]); return { slug, enabled, reloading: true }; },
      openConfig: async (slug) => { calls.push(['config', slug]); return { slug, opened: true }; },
      uninstallPlugin: async (slug, keepData) => { calls.push(['uninstall-cleanup', slug, keepData]); return { ok: true, slug, keepData, unloaded: true }; },
      cleanupStorageKeys: async (slug, keys) => { calls.push(['storage-cleanup', slug, keys]); return { ok: true, removed: keys, errors: [] }; },
      restartApp: async () => { calls.push(['restart']); return { restarting: true }; },
      startedAt: '2026-12-19T00:00:00.000Z',
    });
    const desc = JSON.parse(readFileSync(join(root, CONTROL_FILE_NAME), 'utf8'));
    assert.equal(desc.port, server.port);
    assert.equal(desc.token.length, 48);
    assert.equal(desc.adapterVersion, '9.9.9');
    assert.equal(desc.capabilities.reload, true);
    assert.equal(desc.capabilities.pluginToggle, true);
    assert.equal(desc.capabilities.pluginConfig, true);
    assert.equal(desc.capabilities.pluginUninstall, true);
    assert.equal(desc.capabilities.pluginStorageCleanup, true);
    assert.equal(desc.capabilities.restart, true);

    let r = await get(server.port, '/v1/health');
    assert.equal(r.status, 401);
    r = await get(server.port, '/v1/health', 'bad-token');
    assert.equal(r.status, 401);

    r = await get(server.port, '/v1/health', desc.token);
    assert.equal(r.status, 200);
    assert.equal(r.body.ok, true);
    assert.equal(r.body.adapterId, 'com.example.adapter');
    assert.equal(r.body.state.injected, true);
    assert.equal(r.body.capabilities.reload, true);
    assert.ok(!JSON.stringify(r.body).includes(desc.token), 'health response must not leak the token');

    r = await post(server.port, '/v1/actions/reload', desc.token, {});
    assert.equal(r.status, 200);
    assert.deepEqual(calls.pop(), ['reload']);

    r = await post(server.port, '/v1/actions/plugin-enabled', desc.token, { slug: 'my-plugin', enabled: false });
    assert.equal(r.status, 200);
    assert.deepEqual(calls.pop(), ['toggle', 'my-plugin', false]);

    r = await post(server.port, '/v1/actions/open-config', desc.token, { slug: 'my-plugin' });
    assert.equal(r.status, 200);
    assert.equal(r.body.action, 'open-config');
    assert.deepEqual(calls.pop(), ['config', 'my-plugin']);

    r = await post(server.port, '/v1/actions/uninstall-plugin', desc.token, { slug: 'my-plugin' });
    assert.equal(r.status, 200);
    assert.equal(r.body.action, 'uninstall-plugin');
    assert.deepEqual(calls.pop(), ['uninstall-cleanup', 'my-plugin', false]);

    r = await post(server.port, '/v1/actions/uninstall-plugin', desc.token, { slug: 'my-plugin', keepData: true });
    assert.equal(r.status, 200);
    assert.equal(r.body.keepData, true);
    assert.deepEqual(calls.pop(), ['uninstall-cleanup', 'my-plugin', true]);

    r = await post(server.port, '/v1/actions/cleanup-storage-keys', desc.token, { slug: 'my-plugin', keys: ['a', 'b'] });
    assert.equal(r.status, 200);
    assert.equal(r.body.action, 'cleanup-storage-keys');
    assert.deepEqual(calls.pop(), ['storage-cleanup', 'my-plugin', ['a', 'b']]);

    r = await post(server.port, '/v1/actions/restart', desc.token, {});
    assert.equal(r.status, 200);
    assert.equal(r.body.action, 'restart');
    assert.deepEqual(calls.pop(), ['restart']);

    r = await post(server.port, '/v1/actions/open-config', desc.token, { slug: 'bad slug!' });
    assert.equal(r.status, 400);

    r = await post(server.port, '/v1/actions/uninstall-plugin', desc.token, { slug: 'bad slug!' });
    assert.equal(r.status, 400);
    r = await post(server.port, '/v1/actions/uninstall-plugin', desc.token, { slug: 'my-plugin', keepData: 'yes' });
    assert.equal(r.status, 400);
    r = await post(server.port, '/v1/actions/cleanup-storage-keys', desc.token, { slug: 'my-plugin', keys: ['ok', 4] });
    assert.equal(r.status, 400);
    r = await post(server.port, '/v1/actions/cleanup-storage-keys', desc.token, { slug: 'my-plugin', keys: [] });
    assert.equal(r.status, 400);
    r = await post(server.port, '/v1/actions/plugin-enabled', desc.token, { slug: 'bad slug!', enabled: true });
    assert.equal(r.status, 400);
    r = await post(server.port, '/v1/actions/plugin-enabled', desc.token, { slug: 'my-plugin', enabled: 'yes' });
    assert.equal(r.status, 400);
    r = await post(server.port, '/v1/actions/nope', desc.token, {});
    assert.equal(r.status, 404);
    r = await post(server.port, '/v1/actions/reload', 'bad', {});
    assert.equal(r.status, 401);
  } finally {
    if (server) await server.stop();
    assert.equal(existsSync(join(root, CONTROL_FILE_NAME)), false);
    rmSync(root, { recursive: true, force: true });
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { buildConfigStatus } from '../plugin/config-status.mjs';

const metadata = { id: 'com.example.adapter', name: 'Adapter', version: '1.2.3' };
const guard = { ok: true, actual: { hostVersion: '0.22.3', electronVersion: '45.7.0', clientVersion: '3.1.44.205670' }, supported: { hostVersion: '0.22.3', electronVersion: '45.7.0', clientVersion: '3.1.44.205670' }, errors: [] };

test('config status exposes loaded plugin rows, counts, paths and environment', () => {
  const status = buildConfigStatus({
    metadata, guard, active: true, injected: true, startedAt: 1000, now: 2000,
    paths: { userPluginsDir: 'C:/plugins', logFile: 'C:/alpha.log' },
    pluginFiles: ['a.plugin', 'b.plugin'],
    results: {
      startedAt: 1500, pluginCount: 2, loadedPluginsAfter: ['a'], multiLoadOrder: ['a'], clientVersion: '3.1.44.205670', runtimeErrors: [],
      pluginResults: [
        { slug: 'a', name: 'Plugin A', version: '1.0.0', sourceEvaluated: true },
        { slug: 'b', name: 'Plugin B', version: '2.0.0', sourceEvaluated: false, sourceError: 'boom' },
      ],
    },
  });
  assert.equal(status.ok, true);
  assert.equal(status.environment.guardOk, true);
  assert.equal(status.environment.hostVersion, '0.22.3');
  assert.equal(status.injection.loadedCount, 1);
  assert.equal(status.injection.pluginCount, 2);
  assert.equal(status.injection.plugins.length, 2);
  assert.equal(status.injection.plugins[0].loaded, true);
  assert.equal(status.injection.plugins[1].errors[0].kind, 'source');
  assert.equal(status.injection.errorCount, 1);
  assert.equal(status.paths.userPluginsDir, 'C:/plugins');
  assert.equal(status.pluginFiles.length, 2);
});

test('config status tolerates missing results and long error text', () => {
  const status = buildConfigStatus({ metadata, guard: null, pluginFiles: [], now: 5 });
  assert.equal(status.environment.guardOk, null);
  assert.equal(status.injection.hasResults, false);
  assert.equal(status.injection.errorCount, 0);
  assert.equal(status.injection.plugins.length, 0);

  const long = 'x'.repeat(900);
  const err = buildConfigStatus({ results: { runtimeErrors: [long], pluginResults: [] } });
  assert.equal(err.injection.runtimeErrors[0].length, 701);
  assert.equal(err.injection.errorCount, 1);
});


test('config status exposes optional v2 results without changing v1 injection fields', () => {
  const status = buildConfigStatus({
    metadata, guard, active: true, injected: true, now: 2000,
    results: { startedAt: 1500, pluginCount: 1, loadedPluginsAfter: ['a'], pluginResults: [{ slug: 'a', name: 'A', version: '1.0.0' }], runtimeErrors: [] },
    v2Results: { startedAt: 1600, pluginCount: 1, loadedPluginsAfter: ['hello-v2'], runtimeErrors: [], pluginResults: [{ slug: 'hello-v2', name: 'Hello V2', version: '1.0.0', state: 'loaded', domAdded: 1 }] },
    v2ResultMtime: 1700,
  });
  assert.equal(status.injection.loadedCount, 1);
  assert.equal(status.v2.loadedCount, 1);
  assert.equal(status.v2.loaded[0], 'hello-v2');
  assert.equal(status.v2.plugins[0].apiVersion, 2);
  assert.equal(status.v2.plugins[0].domAdded, 1);
  assert.equal(status.v2.pluginCount, 1);
  assert.equal(status.v2.resultMtime, new Date(1700).toISOString());
  assert.equal(buildConfigStatus({ metadata }).v2, null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const main = readFileSync(new URL('../plugin/main.mjs', import.meta.url), 'utf8');
const pack = readFileSync(new URL('../scripts/pack.mjs', import.meta.url), 'utf8');
const controlServer = readFileSync(new URL('../plugin/control-server.mjs', import.meta.url), 'utf8');

test('v2 main wiring: v1 scanner skips v2, v2 has its own scanner/bootstrap after v1', () => {
  assert.match(main, /Number\(manifest\.manifest_version\) === 2\) return null/);
  assert.match(main, /if \(!item\) continue; \/\/ manifest_version 2/);
  assert.match(main, /function readV2PluginInputs\(\)/);
  assert.match(main, /function readV2Bootstrap\(\)/);
  assert.match(main, /v2Script = readV2Bootstrap\(\)/);
  assert.match(main, /wc\.executeJavaScript\(v2Script, true\)/);
  assert.match(main, /RESULTS_V2_FILE/);
  assert.match(main, /collectManifestHijackRules[\s\S]{0,5000}readPluginInputs\(\)/);
});

test('v2 main wiring: pack allowlist carries all v2 runtime modules (single OO plugin)', () => {
  for (const f of ['bootstrap-v2.js', 'v2-manifest.mjs', 'v2-validate.mjs', 'v2-semver.mjs', 'v2-slots.mjs', 'v2-launch-args.mjs', 'v2-incompatible.mjs', 'v2-compat-guard.js', 'v2-audio.js']) assert.ok(pack.includes("'" + f + "'"), f);
  assert.match(main, /v2-audio\.js/);
  assert.match(main, /audioSource/);
  assert.match(main, /import \{ readV2PluginInput, configDefaultsFromSchema, engineErrorForV2 \} from '\.\/v2-manifest\.mjs'/);
});


test('v2 main wiring: control channel has v2 toggle/uninstall branches and config status carries v2 results', () => {
  assert.match(main, /control: v2 plugin state changed/);
  assert.match(main, /control: v2 plugin uninstall cleanup/);
  assert.match(main, /v2 兼容层尚未注入/);
  assert.match(main, /v2 兼容层卸载清理尚未注入/);
  assert.match(main, /v2Results: readJsonFileSafe\(RESULTS_V2_FILE\)/);
  assert.match(main, /v2ResultMtime/);
});


test('v2 config save control route: plugin-config is wired to main and has capability', () => {
  assert.match(main, /async function controlSetV2PluginConfig\(slug, config\)/);
  assert.match(main, /setPluginConfig: controlSetV2PluginConfig/);
  assert.match(main, /control: v2 plugin config saved/);
  assert.match(controlServer, /\/v1\/actions\/plugin-config/);
  assert.match(controlServer, /pluginConfigSave: typeof setPluginConfig === 'function'/);
  assert.match(main, /getAppConfigStore\(\)\.write\('plugin\.' \+ slug, undefined\)/);
  assert.match(main, /appConfigCleared/);
  assert.match(main, /function resolveV2Capability\(capability, permission\)/);
  assert.match(main, /p\.capability = randomBytes\(16\)\.toString\('hex'\)/);
  assert.match(main, /resolveV2Capability\(args\[0\], 'files'\)/);
});

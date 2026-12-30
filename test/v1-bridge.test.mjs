import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { resolveV1BridgePath, buildV1ExecEnv } from '../plugin/v1-bridge.mjs';

const main = readFileSync(new URL('../plugin/main.mjs', import.meta.url), 'utf8');
const pack = readFileSync(new URL('../scripts/pack.mjs', import.meta.url), 'utf8');

test('v1 bridge: relative paths resolve under data root; absolute paths stay absolute', () => {
  const root = path.resolve(tmpdir(), 'extrancm-oo-userdata');
  assert.equal(resolveV1BridgePath('./skyline-overlay/port.json', root), path.resolve(root, 'skyline-overlay/port.json'));
  assert.equal(resolveV1BridgePath('skyline-overlay/skyline.log', root), path.resolve(root, 'skyline-overlay/skyline.log'));
  const abs = path.resolve(root, 'plugins', 'abc', 'index.css');
  assert.equal(resolveV1BridgePath(abs, root), abs);
  assert.equal(resolveV1BridgePath(abs, path.resolve(tmpdir(), 'other-root')), abs, '绝对路径不应被数据根改写');
  assert.throws(() => resolveV1BridgePath('', root), /invalid fs path/);
  assert.throws(() => resolveV1BridgePath(null, root), /invalid fs path/);
  assert.throws(() => resolveV1BridgePath('./x', ''), /v1 data root unavailable/);
});

test('v1 app.exec: env forces BETTERNCM_PROFILE to data root without mutating base env', () => {
  const root = path.resolve(tmpdir(), 'extrancm-oo-userdata');
  const base = { PATH: 'C:\\Windows', FLAG: '1', BETTERNCM_PROFILE: 'C:\\betterncm' };
  const env = buildV1ExecEnv(base, root);
  assert.equal(env.BETTERNCM_PROFILE, root);
  assert.equal(env.PATH, base.PATH);
  assert.equal(env.FLAG, '1');
  assert.equal(base.BETTERNCM_PROFILE, 'C:\\betterncm', '不应修改调用方传入的环境对象');
  assert.equal(buildV1ExecEnv({}, root).BETTERNCM_PROFILE, root);
  assert.equal(Object.prototype.hasOwnProperty.call(buildV1ExecEnv({}, ''), 'BETTERNCM_PROFILE'), false);
});

test('v1 app.exec: Windows child env restores SystemRoot/SystemDrive/ProgramData from WINDIR', () => {
  const root = 'C:\\Users\\demo\\AppData\\Roaming\\open-orpheus\\userdata';
  const base = { WINDIR: 'C:\\WINDOWS', PATH: 'C:\\Windows\\System32', ProgramData: 'C:\\ProgramData' };
  const env = buildV1ExecEnv(base, root, 'win32');
  assert.equal(env.SystemRoot, 'C:\\WINDOWS', 'OO 插件进程缺 SystemRoot 时从 WINDIR 补齐（WebView2 overlay 必需）');
  assert.equal(env.SystemDrive, 'C:', '从 WINDIR 推导 SystemDrive，避免 %SystemDrive% 相对路径缓存目录');
  assert.equal(env.ProgramData, 'C:\\ProgramData');
  assert.equal(env.BETTERNCM_PROFILE, root);
  assert.equal(base.SystemRoot, undefined);
  assert.equal(base.SystemDrive, undefined);
  const custom = buildV1ExecEnv({ WINDIR: 'D:\\Win', SystemRoot: 'D:\\Win', SystemDrive: 'D:', ProgramData: 'D:\\PD', PATH: 'x' }, root, 'win32');
  assert.equal(custom.SystemRoot, 'D:\\Win');
  assert.equal(custom.SystemDrive, 'D:');
  assert.equal(custom.ProgramData, 'D:\\PD');
});

test('v1 bridge: main binds async/sync fs paths and app.exec env to app.getPath(userData)', () => {
  assert.ok(main.includes("import { resolveV1BridgePath, buildV1ExecEnv } from './v1-bridge.mjs';"));
  assert.match(main, /function bridgePath\(value\) \{\s*return resolveV1BridgePath\(value, app\.getPath\('userData'\)\);/);
  assert.ok(main.includes("env: buildV1ExecEnv(process.env, app.getPath('userData'))"));
  assert.ok(main.includes("if (op === 'readFileText') return fs.promises.readFile(bridgePath(args[0]), 'utf8');"));
  assert.ok(main.includes("if (op === 'exists') event.returnValue = { ok: true, value: fs.existsSync(bridgePath(args[0])) };"));
  assert.ok(main.includes("try { initialPath = bridgePath(initial); } catch (e) {}"));
  assert.ok(main.includes("op === 'exec'"));
  assert.ok(pack.includes("'v1-bridge.mjs'"));
  assert.ok(pack.includes("'platform-env.mjs'"));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openExtraNcmManager, listExtraNcmRuntimeCandidates } from '../plugin/extra-ncm-link.mjs';

test('extra ncm link: manager-link hint wins and calls /api/manager/open with the runtime token', async () => {
  const root = mkdtempSync(join(tmpdir(), 'extrancm-link-'));
  try {
    const runtimeFile = join(root, 'runtime.json');
    writeFileSync(runtimeFile, JSON.stringify({ hostPort: 45678, token: 'test-token' }));
    const hintFile = join(root, 'manager-link.json');
    writeFileSync(hintFile, JSON.stringify({ schemaVersion: 1, managerRoot: root, runtimeFile }));
    const calls = [];
    const fetchStub = async (url, init) => { calls.push({ url, init }); return { ok: true, json: async () => ({ ok: true, focused: true }) }; };
    const out = await openExtraNcmManager({ hintFile, fetch: fetchStub, candidateFiles: [], launcher: '' });
    assert.equal(out.ok, true);
    assert.equal(out.focused, true);
    assert.equal(out.via, 'host');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'http://127.0.0.1:45678/api/manager/open');
    assert.equal(calls[0].init.method, 'POST');
    assert.equal(calls[0].init.headers['x-extrancm-token'], 'test-token');
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('extra ncm link: missing manager hint/candidates reports the manager may not be installed', async () => {
  const root = mkdtempSync(join(tmpdir(), 'extrancm-link-missing-'));
  try {
    let called = 0;
    const out = await openExtraNcmManager({ hintFile: join(root, 'nope.json'), candidateFiles: [], launcher: '', fetch: async () => { called++; return { ok: false }; } });
    assert.equal(called, 0);
    assert.equal(out.ok, false);
    assert.match(out.error, /可能尚未安装/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('extra ncm link: EXTRANCM_RUNTIME_FILE is included in runtime candidate discovery', () => {
  const root = mkdtempSync(join(tmpdir(), 'extrancm-link-scan-'));
  try {
    const rt = join(root, 'runtime.json');
    writeFileSync(rt, JSON.stringify({ hostPort: 1234, token: 't' }));
    const files = listExtraNcmRuntimeCandidates({ env: { EXTRANCM_RUNTIME_FILE: rt, LOCALAPPDATA: '' }, cwd: root, home: root, maxScanMs: 100 });
    assert.ok(files.includes(rt));
  } finally { rmSync(root, { recursive: true, force: true }); }
});


test('extra ncm link: manager-link hint can locate portable root and auto-launch manager', async () => {
  const root = mkdtempSync(join(tmpdir(), 'extrancm-link-portable-'));
  try {
    const managerRoot = join(root, 'app', '1.1.21');
    mkdirSync(managerRoot, { recursive: true });
    writeFileSync(join(root, 'ExtraNCM.exe'), 'stub');
    const hintFile = join(root, 'manager-link.json');
    writeFileSync(hintFile, JSON.stringify({ schemaVersion: 1, managerRoot, runtimeFile: join(root, 'missing-runtime.json'), managerHostExe: join(managerRoot, 'build', 'manager-host', 'ExtraNCMManager.exe') }));
    const calls = [];
    const out = await openExtraNcmManager({
      hintFile, candidateFiles: [],
      fetch: async () => { throw new Error('no host'); },
      env: { LOCALAPPDATA: '', ProgramFiles: '' },
      spawn: (file, args, opts) => { calls.push({ file, args, opts }); return { unref() {} }; },
    });
    assert.equal(out.ok, true);
    assert.equal(out.via, 'launcher');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].file, join(root, 'ExtraNCM.exe'));
    assert.deepEqual(calls[0].args, ['--manager']);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

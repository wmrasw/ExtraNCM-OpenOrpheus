import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const main = readFileSync(join(root, 'plugin', 'main.mjs'), 'utf8');
const bootstrap = readFileSync(join(root, 'plugin', 'bootstrap-multi.js'), 'utf8');
const bootMask = readFileSync(join(root, 'plugin', 'boot-mask.js'), 'utf8');
const pack = readFileSync(join(root, 'scripts', 'pack.mjs'), 'utf8');

test('OO main boot mask is pre-document, progress-driven, and safely released', () => {
  assert.match(bootMask, /__OO_BOOT_MASK__/);
  assert.match(bootMask, /正在加载插件/);
  assert.match(bootMask, /20000/);
  assert.match(main, /source \+= '\\n' \+ readBootMaskSource\(\);/);
  assert.ok(main.includes('await wc.executeJavaScript(bootMaskSource, true)'));
  assert.ok((main.match(/hideBootMask\(wc\)/g) || []).length >= 2);
  assert.ok(bootstrap.includes('bootMaskProgress(0)'));
  assert.ok((bootstrap.match(/bootMaskProgress\(pi \+ 1\)/g) || []).length >= 3);
  assert.ok(pack.includes("'boot-mask.js'"));
});

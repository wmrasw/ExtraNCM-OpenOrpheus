import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BOOT_MASK_DEFAULTS, normalizeBootMaskSettings, isLocalBootMaskImagePath, resolveBootMaskImages } from '../plugin/boot-mask-config.mjs';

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
  assert.ok(main.includes('__OO_BOOT_MASK_SETTINGS__'));
  assert.ok(main.includes("app.bootMask"));
  assert.ok(bootMask.includes('__OO_BOOT_MASK_SETTINGS__'));
  assert.ok(bootMask.includes('opts.backgroundColor'));
  assert.ok(bootMask.includes('opts.backgroundImage'));
  assert.ok(bootMask.includes('opts.fontFamily'));
  assert.ok(bootMask.includes('opts.spinnerImage'));
  assert.ok(bootMask.includes("opts.position === 'bottom-right'"));
  assert.ok(bootMask.includes('opts.showSpinner !== false'));
  assert.ok(bootMask.includes('opts.scalePercent'));
  assert.ok(bootMask.includes('row-reverse'));
  assert.ok(!bootMask.includes('showProgress'));
  assert.ok(pack.includes("'boot-mask-config.mjs'"));
});

test('OO boot mask settings normalize safely from app.bootMask', () => {
  assert.deepEqual(normalizeBootMaskSettings(null), { ...BOOT_MASK_DEFAULTS });
  const good = { enabled: false, backgroundColor: '#112233', textColor: '#aabbcc', spinnerColor: '#ff8800', backgroundImage: 'https://example.com/bg.png', spinnerImage: 'https://example.com/loading.gif', fontFamily: 'Microsoft YaHei', showSpinner: false, position: 'bottom-right', scalePercent: 125 };
  assert.deepEqual(normalizeBootMaskSettings(good), good);
  const local = { ...good, backgroundImage: 'C:/Images/bg.png', spinnerImage: 'C:/Images/loading.gif' };
  assert.deepEqual(normalizeBootMaskSettings(local), local);
  assert.equal(isLocalBootMaskImagePath('C:/Images/bg.png'), true);
  assert.equal(normalizeBootMaskSettings({ scalePercent: 500 }).scalePercent, 200);
  assert.equal(normalizeBootMaskSettings({ scalePercent: 1 }).scalePercent, 50);
  assert.equal(normalizeBootMaskSettings({ scalePercent: 'abc' }).scalePercent, 100);
  assert.equal(normalizeBootMaskSettings({ backgroundImage: 'C:/Images/bg.exe' }).backgroundImage, '');
  assert.equal(normalizeBootMaskSettings({ position: 'left' }).position, 'center');
  assert.equal(resolveBootMaskImages(local).backgroundImage.startsWith('data:image/'), false);
  assert.equal(normalizeBootMaskSettings({ backgroundColor: 'red', backgroundImage: 'javascript:alert(1)', fontFamily: 'x;color:red' }).backgroundColor, BOOT_MASK_DEFAULTS.backgroundColor);
  assert.equal(normalizeBootMaskSettings({ backgroundImage: 'javascript:alert(1)' }).backgroundImage, '');
  assert.equal(normalizeBootMaskSettings({ fontFamily: 'x;color:red' }).fontFamily, '');
});

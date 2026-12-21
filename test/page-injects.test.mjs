import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pageInfo, isExtraPageUrl, isPetDesktopPageUrl, normalizeInjects, injectFilesForPage } from '../plugin/page-injects.mjs';

const dailyManifest = { injects: { Main: [{ file: 'main.js' }], '/pub/subApp.html': [{ file: 'main.js' }] } };

test('pageInfo: main, subApp with query, and other pub pages', () => {
  assert.deepEqual(pageInfo('orpheus://orpheus/pub/app.html'), { href: 'orpheus://orpheus/pub/app.html', pathname: '/pub/app.html', isMain: true, isSubApp: false, target: 'main' });
  const sub = pageInfo('orpheus://orpheus/pub/subApp.html?route=pet-desktop&uuid=1');
  assert.equal(sub.pathname, '/pub/subApp.html');
  assert.equal(sub.target, 'subApp');
  assert.equal(sub.isMain, false);
  assert.equal(pageInfo('orpheus://orpheus/pub/other.html#x').target, '/pub/other.html');
});

test('isExtraPageUrl: mirrors official /pub/*.html target scope with exclusions', () => {
  assert.equal(isExtraPageUrl('orpheus://orpheus/pub/subApp.html?route=login'), true);
  assert.equal(isExtraPageUrl('orpheus://orpheus/pub/pet.html#x'), true);
  assert.equal(isExtraPageUrl('orpheus://orpheus/pub/app.html'), false);
  assert.equal(isExtraPageUrl('orpheus://orpheus/pub/crashrestore.html'), false);
  assert.equal(isExtraPageUrl('https://example.test/pub/x.html'), false);
  assert.equal(isExtraPageUrl('orpheus://orpheus/devtools/inspector.html'), false);
});

test('injectFilesForPage: daily manifest injects main.js on both Main and subApp', () => {
  assert.deepEqual(injectFilesForPage(dailyManifest, 'orpheus://orpheus/pub/app.html'), ['main.js']);
  assert.deepEqual(injectFilesForPage(dailyManifest, 'orpheus://orpheus/pub/subApp.html?route=login'), ['main.js']);
  assert.deepEqual(injectFilesForPage(dailyManifest, 'orpheus://orpheus/pub/other.html'), []);
});

test('injectFilesForPage: supports subApp alias, path keys, string entries and rejects unsafe files', () => {
  const m = { injects: { subApp: [{ file: 'sub.js' }], '/pub/x.html': ['x.mjs'], Main: [{ file: '../escape.js' }] } };
  assert.deepEqual(injectFilesForPage(m, 'orpheus://orpheus/pub/subApp.html'), ['sub.js']);
  assert.deepEqual(injectFilesForPage(m, 'orpheus://orpheus/pub/x.html?q=1'), ['x.mjs']);
  assert.deepEqual(normalizeInjects(m.injects).Main, undefined);
});

test('multi-page wiring: main gets page-aware bootstrap and extra webContents are scanned', () => {
  const main = readFileSync(new URL('../plugin/main.mjs', import.meta.url), 'utf8');
  const bootstrap = readFileSync(new URL('../plugin/bootstrap-multi.js', import.meta.url), 'utf8');
  const pack = readFileSync(new URL('../scripts/pack.mjs', import.meta.url), 'utf8');
  assert.match(main, /from '\.\/page-injects\.mjs'/);
  assert.match(main, /webContents\.getAllWebContents\(\)/);
  assert.match(main, /function readBootstrap\(pageUrl\)/);
  assert.match(main, /startExtraPageWatch|scanExtraPages/);
  assert.match(main, /pageTarget/);
  assert.match(bootstrap, /plugin\.target = pageTarget/);
  assert.match(bootstrap, /out\.epoch = input\.epoch/);
  assert.match(main, /let pageEpoch = 0/);
  assert.match(main, /extra page epoch changed/);
  assert.match(pack, /'page-injects\.mjs'/);
});

test('extra page startup hijack wiring mirrors official per-target installHijack', () => {
  const main = readFileSync(new URL('../plugin/main.mjs', import.meta.url), 'utf8');
  assert.match(main, /async function installExtraStartupHijack/);
  assert.match(main, /Page\.addScriptToEvaluateOnNewDocument/);
  assert.match(main, /extra page hijack script added/);
  assert.match(main, /__OO_STARTUP_PROBE__/);
  assert.match(main, /if \(hijackEnabled && await installExtraStartupHijack/);
});


test('pet-desktop window is excluded from extra-page inject/hijack scanning', () => {
  const pet = 'orpheus://orpheus/pub/subApp.html?route=pet-desktop&uuid=TT2KU1&main=YYK880&width=260&height=379&x=200&y=200&path=';
  assert.equal(isPetDesktopPageUrl(pet), true);
  assert.equal(isPetDesktopPageUrl('orpheus://orpheus/pub/subApp.html?path=phone&route=pet-desktop'), true);
  assert.equal(isPetDesktopPageUrl('orpheus://orpheus/pub/subApp.html?route=login&path=phone'), false);
  assert.equal(isPetDesktopPageUrl('orpheus://orpheus/pub/app.html?route=pet-desktop'), false);
  const main = readFileSync(new URL('../plugin/main.mjs', import.meta.url), 'utf8');
  assert.match(main, /isPetDesktopPageUrl/);
  assert.match(main, /if \(isPetDesktopPageUrl\(url\)\) continue;/);
});

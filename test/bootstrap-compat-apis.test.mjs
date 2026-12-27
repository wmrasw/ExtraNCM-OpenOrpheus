import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const bootstrap = readFileSync(new URL('../plugin/bootstrap-multi.js', import.meta.url), 'utf8');
const main = readFileSync(new URL('../plugin/main.mjs', import.meta.url), 'utf8');
const hijackTemplate = readFileSync(new URL('../plugin/startup-hijack-template.js', import.meta.url), 'utf8');

test('bootstrap exposes official-style fs.writeFile, fs.unzip, and app.exec through bridge requests', () => {
  assert.match(bootstrap, /writeFile: function \(p, c\) \{/);
  assert.match(bootstrap, /bridgeRequest\('writeFileBase64'/);
  assert.match(bootstrap, /unzip: function \(zip, dest\) \{ return bridgeRequest\('unzip', \[String\(zip\), dest \|\| \(String\(zip\) \+ '_extracted\/'\)\]\); \}/);
  assert.match(bootstrap, /exec: function \(cmd, elevate, showWindow\) \{/);
  assert.match(bootstrap, /bridgeRequest\('exec'/);
});

test('adapter bridge implements writeFileBase64/unzip/exec with official limits and exec options', () => {
  assert.match(main, /op === 'writeFileBase64'/);
  assert.match(main, /buf\.length > 768 \* 1024 \* 1024/);
  assert.match(main, /op === 'unzip'/);
  assert.match(main, /op === 'exec'/);
  assert.match(main, /windowsHide: !showWindow/);
  assert.match(main, /maxBuffer: 1024 \* 1024/);
  assert.match(main, /child\.once\('spawn'/);
  assert.match(main, /op === 'writeFileText'\).*mkdir\(path\.dirname\(target\), \{ recursive: true \}\)/);
});

test('bootstrap bytesToBase64 round-trips arbitrary bytes', () => {
  const m = bootstrap.match(/(function bytesToBase64\(bytes\) \{[\s\S]*?\n    \})/);
  assert.ok(m);
  const encode = new Function(m[1] + '; return bytesToBase64;')();
  const bytes = new Uint8Array([0, 1, 2, 127, 128, 250, 255]);
  const decoded = Buffer.from(encode(bytes), 'base64');
  assert.deepEqual([...decoded], [...bytes]);
});

test('cover CORS rewrite is URL-driven across all imgs and not plugin-specific', () => {
  const m = bootstrap.match(/var COVER_IMAGE_SELECTOR = '([^']+)';/);
  assert.ok(m);
  assert.equal(m[1], 'img');
  assert.doesNotMatch(m[1], /n-single|rnp|refined-now-playing/i);
  assert.match(bootstrap, /Host difference: the official client exposes covers same-origin\/CORS-enabled/);
});

test('cover CORS normalize accepts orpheus cache and music.126.net only', () => {
  const m = bootstrap.match(/function coverCorsNormalize\(raw\) \{[\s\S]*?\n    \}/);
  assert.ok(m);
  const normalize = new Function('return (' + m[0] + ')')();
  assert.deepEqual(normalize('orpheus://cache/?https://p1.music.126.net/a.jpg'), { url: 'https://p1.music.126.net/a.jpg', wasCache: true });
  assert.deepEqual(normalize('http://p1.music.126.net/a.jpg'), { url: 'https://p1.music.126.net/a.jpg', wasCache: false });
  assert.equal(normalize('https://example.com/a.jpg'), null);
  assert.equal(normalize(''), null);
});

test('v1 bootstrap has no RNP-specific probes or default hook stubs', () => {
  assert.doesNotMatch(bootstrap, /rnpDiag|rnpViewport|rnpBottom|rnpPlayish|rnpDispatchHook|__OO_HIJACK_RNP_HOOK|onProcessLyricsCalls/);
  assert.doesNotMatch(bootstrap, /globalKeys|advancedPlayBar|materialYouBody|bgEnhanced|appleNowPlaying|dailyHistoryNote/);
  assert.doesNotMatch(hijackTemplate, /rnpDispatchHook|onProcessLyrics|__OO_HIJACK_RNP_HOOK|__OO_ON_PROCESS_LYRICS_CALLS/);
  assert.match(bootstrap, /themeEnableOrder/);
  assert.match(hijackTemplate, /__ooOriginal/);
});

test('main re-arms the manifest hijack gate after a main-page reload', () => {
  assert.match(main, /if \(hijackConfig && hijackConfig\.enabled\) hijackStarted = false;/);
});

test('hijack module wrapper preserves original source for plugin API discovery', () => {
  assert.match(hijackTemplate, /wrapped\.__ooOriginal = orig;/);
  assert.match(hijackTemplate, /__ooNativeToString\.call\(this\.__ooOriginal\)/);
});

test('manifest hijack collection filters disabled plugins', () => {
  assert.match(main, /function collectManifestHijackRules\(clientVersion, disabledSlugs\)/);
  assert.match(main, /disabled\.has\(plugin\.slug\)/);
  assert.match(main, /bnm-compat\.disabledPlugins\.v1/);
});

test('CORS fetch fallback uses binary-safe netFetch bridge for binary content', () => {
  assert.match(bootstrap, /function isBinaryContentType\(ct\)/);
  assert.match(bootstrap, /bridgeRequest\('netFetch'/);
  assert.match(bootstrap, /bridgeNetFetchHeadHits/);
  assert.match(bootstrap, /bridgeNetFetchLengthMismatch/);
  assert.match(main, /op === 'netFetch'/);
  assert.match(main, /bodyBase64: buf\.toString\('base64'\)/);
});

test('bridge logging summarizes bodyBase64 so netFetch cannot balloon alpha.log', () => {
  assert.match(main, /function summarizeBridgeResult/);
  assert.match(main, /bodyBase64Length: bodyBase64\.length/);
  assert.match(main, /result: summarizeBridgeResult\(result\)/);
});

test('app.readConfig/writeConfig bridge ops and defaults match official host config semantics', () => {
  assert.match(bootstrap, /readConfig: function \(key, def\)/);
  assert.match(bootstrap, /bridgeRequest\('appConfigRead'/);
  assert.match(bootstrap, /bridgeRequest\('appConfigWrite'/);
  assert.match(bootstrap, /def === undefined \? null : def/);
  assert.match(main, /op === 'appConfigRead'/);
  assert.match(main, /op === 'appConfigWrite'/);
  assert.match(main, /app\.getPath\('userData'\), APP_CONFIG_FILE_NAME/);
});


test('bootstrap exposes read-only env probe (framework=extrancm / host=open-orpheus)', () => {
  assert.match(bootstrap, /var pluginEnv = Object\.freeze\(\{/);
  assert.match(bootstrap, /framework: 'extrancm'/);
  assert.match(bootstrap, /frameworkVersion: input\.adapterVersion \|\| null/);
  assert.match(bootstrap, /host: 'open-orpheus'/);
  assert.match(bootstrap, /hostVersion: input\.hostVersion \|\| null/);
  assert.match(bootstrap, /adapterVersion: input\.adapterVersion \|\| null/);
  assert.match(bootstrap, /utils: utils, env: pluginEnv/);
  assert.match(main, /hostVersion: app\.getVersion\(\)/);
});


test('zero-plugin fresh install remains injectable (empty v1 plugin directory)', () => {
  assert.doesNotMatch(main, /if \(!loaded\.list\.length\) throw new Error\('no valid BetterNCM v1/);
  assert.match(main, /const first = sortedPlugins\[0\] \|\| null;/);
  assert.match(main, /pluginPath: first \? first\.pluginPath : ''/);
  assert.match(main, /still run the empty bootstrap/);
});

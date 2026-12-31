import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STATIC_HTML, renderStatus } from '../plugin/assets/configuration/index.mjs';
import { buildConfigStatus, resolveRepoUrl, REPO_URL_FALLBACK } from '../plugin/config-status.mjs';

const metadata = { id: 'com.wmrasw.extrancm-openorpheus', name: 'ExtraNCM OpenOrpheus', version: '0.3.0', homepage: 'https://github.com/wmrasw/ExtraNCM-OpenOrpheus' };
const guard = { ok: true, actual: { hostVersion: '0.22.4', electronVersion: '45.7.0', clientVersion: '3.1.46.205697' }, errors: [] };

const v1Results = {
  startedAt: 1798731520846, clientVersion: '3.1.46.205697', pluginCount: 5, runtimeErrors: [], preloadErrors: [],
  loadedPluginsAfter: ['MaterialYouTheme', 'RefinedNowPlayingNext', 'TinyNCM', 'advanced-playbar', 'ncm-comment-filter'],
  pluginResults: [
    { slug: 'MaterialYouTheme', name: 'Material You', version: 'v1.0.4', sourceEvaluated: true },
    { slug: 'RefinedNowPlayingNext', name: 'RefinedNowPlayingNext', version: '3.0.2', sourceEvaluated: true },
    { slug: 'TinyNCM', name: 'TinyNCM', version: '1.0.3', sourceEvaluated: true },
    { slug: 'advanced-playbar', name: 'AdvancedPlayBar', version: '1.3.0', sourceEvaluated: true },
    { slug: 'ncm-comment-filter', name: 'NCMCommentFilter', version: '0.2.5', sourceEvaluated: true },
  ],
};
const v2Results = {
  startedAt: 1798731521980, pluginCount: 1, runtimeErrors: [],
  loadedPluginsAfter: ['menu-custom'],
  pluginResults: [{ slug: 'menu-custom', name: '右键菜单示例（ctx.menu）', version: '1.0.0', state: 'loaded', error: null }],
};

function statusWith(extra = {}) {
  return buildConfigStatus({
    metadata, guard, active: true, injected: true, startedAt: 1798731500000, now: 1798731600000,
    paths: { userPluginsDir: 'C:/plugins', logFile: 'C:/alpha.log' },
    pluginFiles: ['MaterialYouTheme-v1.0.4.plugin', 'menu-custom-1.0.0.plugin'],
    results: v1Results, v2Results,
    ...extra,
  });
}

test('config page aggregates v1 + v2 plugins and shows 6 / 6', () => {
  const status = statusWith();
  assert.equal(status.injection.loadedCount, 5);
  assert.equal(status.v2.loadedCount, 1);
  const html = renderStatus(status);
  assert.ok(html.includes('6 / 6'), 'header stat shows aggregated loaded/total');
  assert.ok(html.includes('6 已加载 / 6 个'), 'plugin section footer shows aggregated count');
  assert.ok(!html.includes('5 / 5'), 'must not fall back to the v1-only count');
  for (const name of ['Material You', 'RefinedNowPlayingNext', 'TinyNCM', 'AdvancedPlayBar', 'NCMCommentFilter', '右键菜单示例（ctx.menu）']) {
    assert.ok(html.includes(name), 'renders plugin row for ' + name);
  }
  assert.ok(html.includes('menu-custom'), 'renders v2 slug');
  assert.equal((html.match(/class="xno-badge xno-badge-ok"/g) || []).length, 6, 'all 6 plugins marked loaded');
});

test('config page count still shows only v1 plugins when no v2 results exist', () => {
  const status = statusWith({ v2Results: null, pluginFiles: ['MaterialYouTheme-v1.0.4.plugin'] });
  const html = renderStatus(status);
  assert.ok(html.includes('5 / 5'));
  assert.ok(html.includes('5 已加载 / 5 个'));
  assert.ok(!html.includes('menu-custom'));
});

test('config page counts v2 runtime and plugin errors in pending issues', () => {
  const status = statusWith({
    v2Results: {
      ...v2Results,
      loadedPluginsAfter: [],
      runtimeErrors: ['v2 runtime boom'],
      pluginResults: [
        { slug: 'menu-custom', name: '右键菜单示例（ctx.menu）', version: '1.0.0', state: 'failed', error: 'v2 onLoad boom' },
      ],
    },
  });
  const html = renderStatus(status);
  assert.ok(html.includes('2'), 'pending issue count includes both v2 errors');
  assert.ok(html.includes('2 条错误 / 异常'), 'error list count includes v2 errors');
  assert.ok(html.includes('v2 runtime boom'));
  assert.ok(html.includes('v2 onLoad boom'));
  assert.ok(html.includes('v2 · menu-custom'), 'v2 error row carries scope and slug');
  assert.equal((html.match(/xno-badge-err/g) || []).length, 1, 'failed v2 plugin marked failed');
  assert.ok(html.includes('5 / 6'), 'loaded count only counts loaded plugins');
});

test('config page header has a small GitHub repo button wired to open-repo', () => {
  assert.ok(STATIC_HTML.includes('xno-head-right'));
  assert.ok(STATIC_HTML.includes('data-xno-action="open-repo"'));
  assert.ok(STATIC_HTML.includes('title="打开 GitHub 仓库"'));
  assert.ok(STATIC_HTML.includes('aria-label="打开 GitHub 仓库"'));
  assert.ok(STATIC_HTML.includes('class="xno-github"'));
  assert.ok(STATIC_HTML.includes('<svg viewBox="0 0 16 16"'));
  assert.ok(STATIC_HTML.indexOf('data-xno-version') < STATIC_HTML.indexOf('data-xno-action="open-repo"'), 'button sits next to the version pill');
  const ui = readFileSync(new URL('../plugin/assets/configuration/index.mjs', import.meta.url), 'utf8');
  assert.ok(ui.includes("else if (action === 'open-repo')"));
  assert.ok(ui.includes("'open-repo': '已打开 GitHub 仓库'"));
  const main = readFileSync(new URL('../plugin/main.mjs', import.meta.url), 'utf8');
  assert.ok(main.includes("if (action === 'open-repo')"));
  assert.ok(main.includes('shell.openExternal(url)'));
  assert.ok(main.includes('resolveRepoUrl(meta)'));
  const css = readFileSync(new URL('../plugin/assets/configuration/config.css', import.meta.url), 'utf8');
  assert.ok(css.includes('.xno-github'));
  assert.ok(css.includes('width: 26px; height: 26px;'));
});

test('repo URL resolver only accepts plain GitHub repository homepages', () => {
  assert.equal(resolveRepoUrl({ homepage: 'https://github.com/wmrasw/ExtraNCM-OpenOrpheus' }), 'https://github.com/wmrasw/ExtraNCM-OpenOrpheus');
  assert.equal(resolveRepoUrl({ homepage: '  https://github.com/wmrasw/ExtraNCM-OpenOrpheus/  ' }), 'https://github.com/wmrasw/ExtraNCM-OpenOrpheus/');
  assert.equal(resolveRepoUrl({ homepage: 'https://evil.example/repo' }), REPO_URL_FALLBACK);
  assert.equal(resolveRepoUrl({ homepage: 'https://github.com/wmrasw/ExtraNCM-OpenOrpheus/tree/main' }), REPO_URL_FALLBACK);
  assert.equal(resolveRepoUrl({ homepage: 'javascript:alert(1)' }), REPO_URL_FALLBACK);
  assert.equal(resolveRepoUrl({}), REPO_URL_FALLBACK);
  assert.equal(resolveRepoUrl(null), REPO_URL_FALLBACK);
});

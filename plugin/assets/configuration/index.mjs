// Open Orpheus native configuration page for the ExtraNCM compatibility layer.
// Browser ESM: no bare imports, no Node/Electron access. The plugin-manager
// preload realm publishes getStatus/runAction through window.__ooBridge.

const ROUTE = 'extrancmOpenOrpheus';
const POLL_MS = 5000;

export const STATIC_HTML = [
  '<div class="xno-head">',
  '  <div>',
  '    <h2 class="xno-title">ExtraNCM 兼容层</h2>',
  '    <p class="xno-desc">适配器运行状态与插件概览。</p>',
  '  </div>',
  '  <div class="xno-head-right">',
  '    <span class="xno-version" data-xno-version>—</span>',
  '    <button type="button" class="xno-github" data-xno-action="open-repo" title="打开 GitHub 仓库" aria-label="打开 GitHub 仓库">',
  '      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>',
  '    </button>',
  '  </div>',
  '</div>',
  '<div class="xno-actions">',
  '  <button type="button" class="xno-btn xno-btn-primary" data-xno-action="refresh">刷新状态</button>',
  '  <button type="button" class="xno-btn" data-xno-action="open-manager">打开管理器</button>',
  '  <button type="button" class="xno-btn" data-xno-action="open-plugins">打开插件目录</button>',
  '  <button type="button" class="xno-btn" data-xno-action="open-log">打开日志位置</button>',
  '  <span class="xno-updated" data-xno-updated aria-live="polite"></span>',
  '</div>',
  '<div class="xno-body" data-xno-body><div class="xno-loading">正在读取兼容层状态…</div></div>',
].join('');

function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
  });
}

function fmtTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  function pad(n) { return String(n).padStart(2, '0'); }
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
}

function scopeLabel(scope) {
  if (scope === 'runtime') return 'runtime';
  if (scope === 'v2') return 'v2';
  if (scope === 'preload') return 'preload';
  if (scope === 'source') return '源码求值';
  if (scope === 'onLoad') return 'onLoad';
  if (scope === 'onAllLoaded') return 'onAllPluginsLoaded';
  if (scope === 'guard') return '版本守卫';
  return scope || '错误';
}

function request(method, ...args) {
  const surface = globalThis.__ooBridge;
  if (!surface || typeof surface.request !== 'function') {
    return Promise.reject(new Error('插件管理器桥接不可用（__ooBridge 未就绪）'));
  }
  return surface.request(ROUTE + '.' + method, args).then(function (result) {
    if (result && result.ok === true) return result.value;
    const err = result && result.error ? result.error : {};
    const error = new Error(err.message || '桥接请求失败');
    if (err.code) error.code = err.code;
    throw error;
  });
}

function stat(label, value, sub, tone) {
  return '<div class="xno-stat"><div class="xno-stat-label">' + esc(label) + '</div>' +
    '<div class="xno-stat-value">' + (tone ? '<span class="xno-dot ' + tone + '"></span>' : '') + esc(value) + '</div>' +
    '<div class="xno-stat-sub">' + esc(sub) + '</div></div>';
}

export function renderStatus(s) {
  const env = s.environment || {};
  const inj = s.injection || {};
  const v2 = s.v2 || {};
  const v2Plugins = Array.isArray(v2.plugins) ? v2.plugins : [];
  const paths = s.paths || {};
  const adapter = s.adapter || {};
  const guardLabel = env.guardOk === true ? '通过' : env.guardOk === false ? '未通过' : '未记录';
  const guardTone = env.guardOk === true ? 'is-ok' : env.guardOk === false ? 'is-bad' : '';
  const guardErrors = env.guardErrors || [];
  const runtimeErrors = inj.runtimeErrors || [];
  const sourceErrors = inj.sourceErrors || [];
  const errorCount = Number(inj.errorCount) || 0;
  const v2RuntimeErrors = Array.isArray(v2.runtimeErrors) ? v2.runtimeErrors : [];
  const v2PluginErrors = v2Plugins.filter(function (p) { return p && p.error; }).map(function (p) { return { scope: 'v2', slug: p.slug || '', message: p.error }; });
  const totalErrors = errorCount + v2RuntimeErrors.length + v2PluginErrors.length + guardErrors.length;
  const loadedCount = new Set((Array.isArray(inj.loaded) ? inj.loaded : []).concat(Array.isArray(v2.loaded) ? v2.loaded : [])).size;
  const pluginCount = (Number(inj.pluginCount) || 0) + (Number(v2.pluginCount) || 0);
  const payload = env.clientVersion || inj.clientVersion || '—';
  const injectedLabel = adapter.active ? (adapter.injected ? '当前页面已注入' : '等待主页面注入') : '适配器未激活';
  const injectedTone = adapter.injected ? 'is-ok' : (adapter.active ? 'is-wait' : 'is-bad');

  const stats = [
    stat('环境守卫', guardLabel, (env.hostVersion || '—') + ' · Electron ' + (env.electronVersion || '—'), guardTone),
    stat('客户端 payload', payload, injectedLabel, injectedTone),
    stat('已加载插件', loadedCount + ' / ' + pluginCount, inj.at ? fmtTime(inj.at) : '尚无注入结果', loadedCount > 0 ? 'is-ok' : ''),
    stat('待处理问题', String(totalErrors), totalErrors === 0 ? '无 runtime / source 错误' : ('runtime ' + (runtimeErrors.length + v2RuntimeErrors.length) + ' · source ' + (sourceErrors.length + v2PluginErrors.length) + (guardErrors.length ? ' · guard ' + guardErrors.length : '')), totalErrors === 0 ? 'is-ok' : 'is-bad'),
  ].join('');

  function pluginRow(p) {
    const err = p.errors && p.errors.length ? p.errors[0].message : (p.error || '');
    const loaded = p.loaded === true || p.state === 'loaded';
    const tone = loaded ? 'is-ok' : (err ? 'is-bad' : 'is-wait');
    const badgeClass = loaded ? 'xno-badge-ok' : (err ? 'xno-badge-err' : 'xno-badge-idle');
    const badgeText = loaded ? '已加载' : (err ? '失败' : '未加载');
    return '<div class="xno-plugin"><span class="xno-dot ' + tone + '"></span><div class="xno-plugin-main">' +
      '<div class="xno-plugin-line"><span class="xno-plugin-name">' + esc(p.name || p.slug || '未命名插件') + '</span>' +
      (p.version ? '<span class="xno-ver">' + esc(p.version) + '</span>' : '') +
      '<span class="xno-slug">' + esc(p.slug || '') + '</span></div>' +
      (err ? '<div class="xno-plugin-err">' + esc(err) + '</div>' : '') +
      '</div><span class="xno-badge ' + badgeClass + '">' + badgeText + '</span></div>';
  }
  const pluginRows = (inj.plugins || []).map(pluginRow).concat(v2Plugins.map(pluginRow)).join('');
  const pluginBlock = pluginRows || '<div class="xno-empty">尚无插件注入结果。启用适配器并等主页面注入完成后，这里会出现插件列表。</div>';

  const files = s.pluginFiles || [];
  const fileChips = files.length ? files.map(function (name) { return '<span class="xno-file">' + esc(name) + '</span>'; }).join('') : '<span class="xno-note">没有找到 .plugin 文件</span>';
  const openFiles = !inj.hasResults && files.length ? ' open' : '';
  const filesBlock = '<details class="xno-details"' + openFiles + '><summary>用户插件目录 · ' + files.length + ' 个 .plugin 文件</summary><div class="xno-file-list">' + fileChips + '</div></details>';

  const errors = [];
  for (const message of guardErrors) errors.push({ scope: 'guard', message: message });
  for (const e of (inj.errors || [])) errors.push(e);
  for (const message of v2RuntimeErrors) errors.push({ scope: 'runtime', message: message });
  for (const e of v2PluginErrors) errors.push(e);
  let errorsBlock = '';
  if (errors.length) {
    const rows = errors.slice(0, 15).map(function (e) {
      const lead = esc(scopeLabel(e.scope)) + (e.slug ? ' · ' + esc(e.slug) : '') + '：';
      return '<li>' + lead + esc(e.message || e) + '</li>';
    }).join('');
    const more = errors.length > 15 ? '<div class="xno-note">另有 ' + (errors.length - 15) + ' 条，见 alpha-results*.json。</div>' : '';
    errorsBlock = '<details class="xno-errors" open><summary>' + errors.length + ' 条错误 / 异常</summary><ul class="xno-error-list">' + rows + '</ul>' + more + '</details>';
  } else if (inj.hasResults) {
    errorsBlock = '<div class="xno-okline">✓ 上次注入没有 runtimeErrors / sourceErrors。</div>';
  }

  function pathRow(label, value) {
    return '<div class="xno-kv"><span class="xno-kv-label">' + esc(label) + '</span><code class="xno-path">' + esc(value || '—') + '</code></div>';
  }
  const pathsBlock = pathRow('用户插件目录', paths.userPluginsDir) + pathRow('适配器目录', paths.pluginDir) + pathRow('日志文件', paths.logFile);

  return '<div class="xno-stats">' + stats + '</div>' + errorsBlock +
    '<div class="xno-section"><div class="xno-sec-head"><h3 class="xno-h3">插件</h3><span class="xno-note">' + loadedCount + ' 已加载 / ' + pluginCount + ' 个</span></div><div class="xno-list">' + pluginBlock + '</div>' + filesBlock + '</div>' +
    '<div class="xno-section"><div class="xno-sec-head"><h3 class="xno-h3">路径</h3><span class="xno-note">可选中复制</span></div><div class="xno-paths">' + pathsBlock + '</div></div>';
}

export function mount(root, context) {
  let disposed = false;
  let timer = null;
  let refreshing = false;

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('configuration/config.css', context.assetsBaseUrl).href + '?t=' + Date.now();
  root.appendChild(link);

  const view = document.createElement('div');
  view.className = 'xno-root';
  view.innerHTML = STATIC_HTML;
  root.appendChild(view);

  const body = view.querySelector('[data-xno-body]');
  const updated = view.querySelector('[data-xno-updated]');
  const version = view.querySelector('[data-xno-version]');
  const refreshBtn = view.querySelector('[data-xno-action="refresh"]');

  function setNote(text) { if (updated) updated.textContent = text; }

  async function refresh(manual) {
    if (disposed || refreshing) return;
    refreshing = true;
    if (manual && refreshBtn) refreshBtn.disabled = true;
    if (manual) setNote('正在刷新…');
    try {
      const status = await request('getStatus');
      if (disposed) return;
      if (!status || status.ok !== true) throw new Error('状态返回无效');
      if (version) version.textContent = status.adapter && status.adapter.version ? 'v' + status.adapter.version : '—';
      body.innerHTML = renderStatus(status);
      setNote('更新于 ' + fmtTime(status.generatedAt));
    } catch (error) {
      if (disposed) return;
      body.innerHTML = '<div class="xno-alert"><strong>无法读取兼容层状态</strong><p>' + esc(error && error.message ? error.message : error) + '</p><p>请确认 ExtraNCM OpenOrpheus 已启用，并且其 main realm 已成功激活；若刚修改了插件文件，请先完整重启 Open Orpheus。</p></div>';
      setNote('读取失败');
    } finally {
      refreshing = false;
      if (!disposed && refreshBtn) refreshBtn.disabled = false;
    }
  }

  async function runAction(action, button) {
    if (disposed || !button) return;
    button.disabled = true;
    setNote('正在打开…');
    try {
      const result = await request('runAction', action);
      if (!result || result.ok !== true) throw new Error(result && result.error ? result.error : '操作失败');
      const notes = { 'open-plugins-dir': '已打开插件目录', 'open-log': '已打开日志位置', 'open-manager': '已打开 ExtraNCM 管理器', 'open-repo': '已打开 GitHub 仓库' };
      setNote(notes[action] || '已完成');
    } catch (error) {
      setNote('操作失败：' + (error && error.message ? error.message : error));
    } finally {
      if (!disposed) button.disabled = false;
    }
  }

  function onClick(event) {
    const target = event.target && event.target.closest ? event.target.closest('[data-xno-action]') : null;
    if (!target || !view.contains(target)) return;
    const action = target.getAttribute('data-xno-action');
    if (action === 'refresh') void refresh(true);
    else if (action === 'open-plugins') void runAction('open-plugins-dir', target);
    else if (action === 'open-log') void runAction('open-log', target);
    else if (action === 'open-manager') void runAction('open-manager', target);
    else if (action === 'open-repo') void runAction('open-repo', target);
  }
  view.addEventListener('click', onClick);

  function cleanup() {
    if (disposed) return;
    disposed = true;
    if (timer) { clearInterval(timer); timer = null; }
    try { context.signal.removeEventListener('abort', cleanup); } catch (e) {}
    try { root.replaceChildren(); } catch (e) {}
  }
  if (context.signal) context.signal.addEventListener('abort', cleanup, { once: true });

  void refresh(false);
  timer = setInterval(function () { void refresh(false); }, POLL_MS);
  return cleanup;
}

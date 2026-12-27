# Open Orpheus v1/v2 主题槽位冲突（2026-12-27，0.2.0-alpha.1）

## 策略：v2 theme 占用 theme 槽位，自动停用已加载的 v1 theme（新主题优先）

- v1 没有 `slots` 元数据，只按 `manifest.type === 'theme'` 识别主题（v1 扩展不受影响）。
- v2 loader 在加载 `slots: ['theme']` 插件前，检查 `window.__bnmCompat.records` 中仍 loaded 的 v1 theme，逐个 `await compat.disablePlugin(slug)`（走 v1 原生的 unload + 持久 disabled 列表）；结果写入 `out.themesDisabled` 和该 v2 pluginResult 的 `themesDisabled`。
- main `readOpenOrpheusOverview` 用 `resultsV2.themesDisabled`：
  - 从 `loadedV1` / `loadOrder` 过滤该 slug，并加入 `injection.disabled`；
  - 因此管理器立即把 v1 主题显示为 loaded:false / disabled:true，而非短暂双 loaded；
  - `injection.v2.themesDisabled` 暴露本次被自动停用的 v1 主题。
- 第二次 reload 起：v1 loader 读到 disabled 列表不再加载该主题（`disabledPluginsAtStart` 含它），v2 `themesDisabled` 为空；状态保持稳定。

## 实机验证（OO 0.22.4）

- 原 5 个 v1 loaded（含 MaterialYouTheme）+ 安装 theme-accent →重启：
  - v2 results: `themesDisabled:["MaterialYouTheme"]`, `loadedPluginsAfter:["theme-accent"]`；
  - 原始 `alpha-results.json` 的 loadedPluginsAfter 是 v2 执行前的 5 个（含 MaterialYouTheme），main overview 过滤后：loaded = 4 v1 + theme-accent（5），MaterialYouTheme loaded:false / disabled:true，loadOrder 不含它；
  - snapshot runtime loaded 同样仅 4 v1 + theme-accent。
- 再 reload 一次：v1 loaded 4、`disabledPluginsAtStart:["MaterialYouTheme"]`；v2 loaded theme-accent、themesDisabled:[] → 持久化正常。
- 清场：uninstall theme-accent + #remove file + control enable MaterialYouTheme → 恢复 v1 loaded5 / disabled[]。
- 测试：adapter `test/v2-theme-conflict.test.mjs` 2 条 + main overview 1 条；adapter **72 pass**，main **285 pass**。

## 限制

- 目前是「v2 新主题优先」：它会把已加载的 v1 主题加入 v1 disabled 列表。之后卸载/禁用 v2 主题不会自动重新启用 v1 主题，需要用户在管理器里手动开启。
- 只识别 v1 `type: 'theme'`；v1 其它插件无 slot 元数据，不参与该冲突判断。
- 未做 v1 主题之间的互斥策略（沿用 OO v1 原行为）。

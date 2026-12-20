# 禁用 hijack 插件后 reload 仍套用规则（2026-12-20）

> 环境：Windows x64 · Open Orpheus 0.22.3 / Electron 45.7.0 / payload 3.1.44.205670 · adapter alpha.9 源码 + 本修复 · ExtraNCM 1.1.6。

## 复现（修复前）

- 通过管理器动作 `set-plugin-enabled {slug:"RefinedNowPlayingNext", enabled:false}`：reload 后 `loaded` = `MaterialYouTheme, TinyNCM, advanced-playbar, ncm-comment-filter`（4 个），`disabled:["RefinedNowPlayingNext"]`。
- 但 adapter `alpha-results.json` 仍：`hijackRulesSelected=2`、`hijackRuleApplied=1`，`hijackRuleStats["RefinedNowPlayingNext::redux-dispatch-hook"].applied=1`；`alpha-hijack.json.manifestRules` 仍含 2 条 RNP 规则。插件未加载，hijack 规则却还在应用。

## 根因

- `readPluginInputs()` 只扫描用户插件目录的 `.plugin` 文件，不看 `bnm-compat.disabledPlugins.v1` 禁用列表。
- `collectManifestHijackRules(clientVersion)` 也不接收 disabled 信息，重载时仍把 disabled 插件的 manifest hijack 选进来。alpha.9 的 reload re-arm 让 reload 也重新执行 startup hijack，于是禁用后仍套用 RNP 的 `redux-dispatch-hook`。

## 修复

- `plugin/main.mjs`：`collectManifestHijackRules(clientVersion, disabledSlugs)` 跳过 `disabled.has(plugin.slug)` 的插件并在 `skipped` 中记 `plugin-disabled`。
- `startStartupProbe()` 在收集规则前用 `wc.executeJavaScript` 读取页面 `localStorage["bnm-compat.disabledPlugins.v1"]`，传给规则收集器；并记录 `hijack disabled plugins filtered`。
- 新增 `test/bootstrap-compat-apis.test.mjs` 断言（disabled 参数、跳过 disabled、读取 disabled key）；adapter `npm test` 23 pass / check 25 files 0 failed。

## 实测（修复后）

- 带 disabled RNP 的状态下重启 OO：loaded 4、disabled 含 RNP、errorCount 0；`hijackRulesSelected=0`、`hijackRuleApplied=0`、`hijackRuleStats={}`、`manifestSkipped=[{"plugin":"RefinedNowPlayingNext","reason":"plugin-disabled"}]`；日志 `hijack disabled plugins filtered {disabled:[...], rules:0, skipped:1}`。
- 再通过 `set-plugin-enabled enabled:true`：reload 后 loaded 5、disabled []；`hijackRulesSelected=2`、`hijackRuleApplied=1`，`redux-dispatch-hook` 重新 applied=1。
- 尚未 bump version / 发布 `0.1.0-alpha.10`。

# Open Orpheus v2 M2 初切证据：ctx.theme + theme-accent（2026-12-27，0.2.0-alpha.1）

- 仍在同一个 `com.wmrasw.extrancm-openorheus` 插件内；v1 loader 不变。
- `bootstrap-v2.js` 移植主仓 1.1.21 `src/page/runtime/theme.js`：`ctx.theme.registerStyle/update/remove`、`isActive`、`owner`、`onOwnerChange`；`<style data-extrancm-theme-style ...>` 托管、owner 通知、`ctx.dispose`/unload 清理。
- 仅 `slots: ["theme"]` 的 v2 插件获得 `ctx.theme`；同轮加载第二个 v2 theme 时先 unload 前一个；v1 主题冲突当时按 v2 优先自动停用；现行启用顺序策略见 [v2-theme-conflict-evidence.md](v2-theme-conflict-evidence.md)。
- 自动测试：`test/v2-theme.test.mjs` 3 条（registerStyle/update/owner/unload 清理；非 theme 插件无 ctx.theme；第二个 theme unload 第一个）。adapter **72 pass**。

## 实机 OO 0.22.4

- 5 个 v1 插件（含 MaterialYouTheme）+ `theme-accent-2.0.0.plugin` 同时：
  - v1 `multi summary {pluginCount:5, loadedPlugins:[...5], runtimeErrors:[]}`。
  - v2 `plugin inputs count:1` → `v2 summary {pluginCount:1, loadedPluginsAfter:["theme-accent"], runtimeErrors:[]}`；`alpha-results-v2.json` state loaded，domAdded 1。
  - 截图显示强调色/播放键/心形等变为 theme-accent 的蓝色，说明 ctx.theme 托管样式实际生效。
- 移除 fixture 并重启：v2 results 被清理，恢复 v1-only loaded5 / runtimeErrors[]。

## 未完成 / 下一步

- v1 主题与 v2 theme 冲突已解决（当时 v2 优先；现改为按启用顺序停旧启新）；见 [v2-theme-conflict-evidence.md](v2-theme-conflict-evidence.md)。
- v2 config.schema 保存/热更新与 manager-host E2E 已在后续接上，见 [v2-config-hotupdate-evidence.md](v2-config-hotupdate-evidence.md)、[v2-manager-e2e-evidence.md](v2-manager-e2e-evidence.md)。
- `theme-accent` 的 `enabled:false` 仍无专项实机验证。

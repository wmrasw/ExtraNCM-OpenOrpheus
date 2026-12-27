# Open Orpheus v2 M2 初切证据：ctx.theme + theme-accent（2026-12-27，未发布）

- 仍在同一个 `com.wmrasw.extrancm-openorheus` 插件内；v1 loader 不变。
- `bootstrap-v2.js` 移植主仓 1.1.21 `src/page/runtime/theme.js`：`ctx.theme.registerStyle/update/remove`、`isActive`、`owner`、`onOwnerChange`；`<style data-extrancm-theme-style ...>` 托管、owner 通知、`ctx.dispose`/unload 清理。
- 仅 `slots: ["theme"]` 的 v2 插件获得 `ctx.theme`；同轮加载第二个 v2 theme 时先 unload 前一个（v2 内单 theme 槽位；v1 主题不参与此注册表）。
- 自动测试：`test/v2-theme.test.mjs` 3 条（registerStyle/update/owner/unload 清理；非 theme 插件无 ctx.theme；第二个 theme unload 第一个）。adapter **60 pass**。

## 实机 OO 0.22.4

- 5 个 v1 插件（含 MaterialYouTheme）+ `theme-accent-2.0.0.plugin` 同时：
  - v1 `multi summary {pluginCount:5, loadedPlugins:[...5], runtimeErrors:[]}`。
  - v2 `plugin inputs count:1` → `v2 summary {pluginCount:1, loadedPluginsAfter:["theme-accent"], runtimeErrors:[]}`；`alpha-results-v2.json` state loaded，domAdded 1。
  - 截图显示强调色/播放键/心形等变为 theme-accent 的蓝色，说明 ctx.theme 托管样式实际生效。
- 移除 fixture 并重启：v2 results 被清理，恢复 v1-only loaded5 / runtimeErrors[]。

## 未完成 / 下一步

- v1 主题与 v2 theme 的槽位互斥尚未统一：v1 没有 slot 元数据，MaterialYouTheme 仍保持 loaded；当前可同时存在，需决定/实现冲突策略。
- `theme-accent` 的 `enabled:false`、配置热更新路径未实机验证（VM 的 ctx.theme update/unload 通过；M2 的 schema UI 未做）。
- 没有 v2 config UI；M1 已带 config.schema 默认值与 `state.setConfig` 的 onConfigChange 触发，但 manager 前端还没接 v2 配置。

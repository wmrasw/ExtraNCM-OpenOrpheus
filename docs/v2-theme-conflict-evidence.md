# Open Orpheus v1/v2 主题槽位冲突（2026-12-27，0.2.0-alpha.2 WIP）

## 策略：新启用的 theme 获胜（停旧启新）

- 显式启用会写入 `localStorage['bnm-compat.themeEnableOrder']`：v1 `compat.enablePlugin` 与 v2 `state.enablePlugin` 都追加 slug（去重后保留最近 200 个）。越靠后 = 最近启用。
- v2 loader 在加载当前 `slots:['theme']` 插件前，列出已加载的 v1/v2 theme（v1 只认 `manifest.type==='theme'`；v2 认 slots/type）。
  - 候选 = 已加载 theme + 当前插件；
  - 先取 enable order 中最靠后的候选为 winner；
  - 没有任何已启用记录时，按显示名（lowercase）→ slug 的字典序排序，取最后一个为 winner（“名字先后”兜底）。
- winner 是当前 v2 插件：对其它已加载 theme 逐个持久停用（v1 走 `compat.disablePlugin`，v2 走 `state.disablePlugin`），写 `themesDisabled`，再加载当前 theme。
- winner 是已有 theme：`state.disablePlugin(当前 p.slug)` 持久停用当前候选，`result.state='disabled'`、`conflictWinner=winner`，不加载。`themesDisabled` 带出 loser 供 main 过滤/显示。
- 下一轮 reload：v2 已被停用的 theme 在 `readDisabled()` 处直接 state=disabled（`themesDisabled` 为空）；main overview 现在还从 `v2PluginResults.state==='disabled'` 生成 `injection.disabled`，不会丢失 disabled 状态。
- v1 扩展/v2 扩展不参与 theme 冲突；v1-v1 的旧行为未改动。

## 实机验证（OO 0.22.4，v1 MaterialYouTheme ↔ v2 theme-accent）

- 初次加载无 enable order：v1 “Material You” 与 v2 “Accent 主题”按 name 排序，MaterialYouTheme 胜；`theme-accent` state=disabled、conflictWinner=MaterialYouTheme、`themesDisabled:['theme-accent']`。
- 管理器 control 启用 `theme-accent` → reload：`themeEnableOrder` 末位变为 theme-accent；v2 loaded `theme-accent`，`themesDisabled:['MaterialYouTheme']`；main overview loaded 4 v1 + theme-accent，MaterialYouTheme 被过滤/disabled。
- 再 control 启用 `MaterialYouTheme` → reload：v1 loaded5；v2 `theme-accent` state=disabled、conflictWinner=MaterialYouTheme、`themesDisabled:['theme-accent']`；`themeEnableOrder` 末位=MaterialYouTheme。
- 再 reload：状态保持 v1 loaded5 / v2 theme-accent disabled（themesDisabled 已清空，但 `v2PluginResults.state='disabled'` 持久）。
- 再 control 启用 `theme-accent` → reload：v2 loaded theme-accent、`themesDisabled:['MaterialYouTheme']`；main overview loaded 4 v1 + theme-accent、disabled ['MaterialYouTheme']。
- 清场：uninstall theme-accent、enable MaterialYouTheme、清 themeEnableOrder → v1 loaded5；重启无 debug 端口。
- 测试：`test/v2-theme-conflict.test.mjs` 5 条（含 enable order v1-wins、v2-wins、无记录 name 兜底）；adapter **79 pass**；main **286 pass**（新增 v2 state=disabled → overview disabled 断言）。

## 历史

0.2.0-alpha.1 发布时采用过“v2 theme 始终优先（自动停用已加载的 v1 theme）”。用户指出应“停用旧插件启用新插件”，本 WIP 改为以上按启用顺序的策略；0.2.0-alpha.1 的旧证据保留于各 release notes 中。
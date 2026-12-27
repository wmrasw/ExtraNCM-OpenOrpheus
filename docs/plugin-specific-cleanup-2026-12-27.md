# 插件特判旧账清理（2026-12-27，0.2.0-alpha.2 WIP）

用户原则：框架不为单个插件擦屁股；冲突走通用槽位规则，不由框架识别插件私有 DOM/状态。

## 已移除

- `plugin/bootstrap-multi.js` 的 `COVER_IMAGE_SELECTOR` 删去 RNP 专属 `.n-single .cdimg img`；相关注释改为通用 cover image 说明。保留下来的 `coverCors` 只处理通用封面图候选与 CORS 取色。
- `plugin/startup-hijack-template.js` 删去默认 `window.rnpDispatchHook`、`window.onProcessLyrics` 探针以及对应 `__OO_HIJACK_RNP_HOOK_*` / `__OO_ON_PROCESS_LYRICS_CALLS__` 计数。**官方 hijack builtin 规则仍在**（`plugin/hijack-builtins.json`，来自主仓 parity 数据）；插件自己定义这些可选钩子时仍会被调用，只是 adapter 不再预定义 no-op 计数钩子。
- `plugin/bootstrap-multi.js` 删去 `rnpDispatchHookCalls` / `rnpDispatchHookFirst` / `onProcessLyricsCalls` 输出。
- `summarizeDom` 删去插件名 DOM 探针：`mdTokenOverride`、`mdThemeType`、`mdScheme`、`advancedPlayBar`、`commentFilterStyle/Global`、`materialYouBody`、`bgEnhanced*`、`apple*`、`dailyHistoryNote`、`globalKeys`；仅保留通用 style/class 统计。
- 删去加载后的整段旧 PoC 诊断块（1.5s sleep、硬编码歌名搜索、RPNDiag/rnpBottom/rnpViewport、frames/shadow/clickables 等广泛探测）；结果文件不再出现这些字段。
- `main.mjs` 的注释从 “RNP's dispatch/lyrics hooks…” 改为通用的 v1 hijack hooks 说明；通用 hijack re-arm 逻辑不变。

## 保留（不是插件特判）

- `plugin/hijack-builtins.json` 中 `builtin:redux-dispatch-hook` / `builtin:lyrics-hook`：主仓官方 hijack builtin parity 数据，用于 `window.rnpDispatchHook` / `window.onProcessLyrics` 这类可选钩子；不点名写业务逻辑。
- 通用 `Function.prototype.toString` wrapper（保留 hijack 前源码，供依赖源码发现的插件使用）。
- 宿主自己的 `page:vinylPage` / `#page_pc_songplay` 等 DOM/状态，不属于插件私有结构。

## 验证

- adapter **79 pass**；main **286 pass**；`npm run check` 通过。
- 实机 reload 后 v1 loaded5 / errors 0；alpha-results 无旧 rnpDiag 等字段，domAfter 只剩 4 个通用字段。
- 旧 RNP accent 证据（`rnp-display-evidence.md`）为历史记录；RNP 专属取色不再属于框架承诺。
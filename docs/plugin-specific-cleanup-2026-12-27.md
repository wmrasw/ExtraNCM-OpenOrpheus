# 插件特判旧账清理（2026-12-27，0.2.0-alpha.2 WIP）

用户原则：框架不为单个插件擦屁股；冲突走通用槽位规则，不由框架识别插件私有 DOM/状态。

## 已移除

- `plugin/bootstrap-multi.js` 的 `COVER_IMAGE_SELECTOR` 删去 RNP 专属 `.n-single .cdimg img`；并进一步删掉整个 DOM selector 清单（见下）。
- `plugin/startup-hijack-template.js` 删去默认 `window.rnpDispatchHook`、`window.onProcessLyrics` 探针以及对应 `__OO_HIJACK_RNP_HOOK_*` / `__OO_ON_PROCESS_LYRICS_CALLS__` 计数。**官方 hijack builtin 规则仍在**（`plugin/hijack-builtins.json`，来自主仓 parity 数据）；插件自己定义这些可选钩子时仍会被调用，只是 adapter 不再预定义 no-op 计数钩子。
- `plugin/bootstrap-multi.js` 删去 `rnpDispatchHookCalls` / `rnpDispatchHookFirst` / `onProcessLyricsCalls` 输出。
- `summarizeDom` 删去插件名 DOM 探针：`mdTokenOverride`、`mdThemeType`、`mdScheme`、`advancedPlayBar`、`commentFilterStyle/Global`、`materialYouBody`、`bgEnhanced*`、`apple*`、`dailyHistoryNote`、`globalKeys`；仅保留通用 style/class 统计。
- 删去加载后的整段旧 PoC 诊断块（1.5s sleep、硬编码歌名搜索、RPNDiag/rnpBottom/rnpViewport、frames/shadow/clickables 等广泛探测）；结果文件不再出现这些字段。
- `main.mjs` 的注释从 “RNP's dispatch/lyrics hooks…” 改为通用的 v1 hijack hooks 说明；通用 hijack re-arm 逻辑不变。

## 保留：宿主差异垫片（不是插件特判）

官方客户端封面是同源/CORS 可读的；Open Orpheus 用 `orpheus://cache/...` 供图，会把 v1 插件的 canvas 染色。这是宿主差异，应该由 adapter 垫；但应按 URL 做，不按插件私有 DOM：

- `COVER_IMAGE_SELECTOR = 'img'`（不再有 `.n-single` 等任何 DOM/插件 selector）。
- `coverCorsNormalize` 只接受 `orpheus://cache/?...` 或 `http(s)://*.music.126.net`，统一成 https 后设置 `crossOrigin=anonymous`；失败回退原 src。
- 保护仍在：`HTMLImageElement.src` setter、`Element.prototype.setAttribute` 与 MutationObserver 都只对 normalize 成功的 URL 生效；其他图片不受影响。
- 实机：页面里创建 `orpheus://cache/?https://p6.music.126.net/...jpg` → `src` 变 https、`crossOrigin=anonymous`、naturalWidth=447；`coverCors {candidates:660, rewritten:1, crossOriginSet:45, loaded:1, errors:[]}`；reload 后 v1 loaded5 / runtimeErrors0。

## 其他保留（不是插件特判）

- `plugin/hijack-builtins.json` 中 `builtin:redux-dispatch-hook` / `builtin:lyrics-hook`：主仓官方 hijack builtin parity 数据，用于 `window.rnpDispatchHook` / `window.onProcessLyrics` 这类可选钩子；不点名写业务逻辑。
- 通用 `Function.prototype.toString` wrapper（保留 hijack 前源码，供依赖源码发现的插件使用）。
- 宿主自己的 `page:vinylPage` / `#page_pc_songplay` 等 DOM/状态，不属于插件私有结构。

## 验证

- adapter **80 pass**（新增 coverCorsNormalize 单测 + URL-driven 静态断言）；main **286 pass**；`npm run check` 通过。
- 实机 reload 后 v1 loaded5 / errors 0；alpha-results 无旧 rnpDiag 等字段，domAfter 只剩 4 个通用字段。
- 旧 RNP accent 证据（`rnp-display-evidence.md`）为历史记录；现行 URL-driven shim 按同一 URL 规则重新覆盖 RNP，且无插件名特判。
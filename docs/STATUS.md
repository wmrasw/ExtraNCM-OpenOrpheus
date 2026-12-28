# 状态

更新：2026-12-28

> 当前：**0.2.0**（2026-12-28，首个非预发布；tag `v0.2.0` → 6248373；v2 baseline 1.1.34）— 详 [release notes](release-notes-0.2.0.md)、[验收](0.2.0-acceptance-2026-12-28.md)。历史：0.2.0-alpha.10 发布（2026-12-28：ctx.menu 回归修复——原调用抛错不双调、channel 对象替换 rehook；详见 [release notes](release-notes-0.2.0-alpha.10.md)）。0.2.0-alpha.9 是 2026-12-28：ctx.menu 收口——onClick.info.appMode 更正、early channel.call 与 v1 主题顺序；详见 [release notes](release-notes-0.2.0-alpha.9.md)。0.2.0-alpha.8 是 2026-12-28：v2 ctx.menu payload-only 原生右键菜单改写（onOpen hide/update/add、iconColor、setIconColor、pc-new onClick）；详见 [release notes](release-notes-0.2.0-alpha.8.md)。0.2.0-alpha.7 是 2026-12-28：overlay 位置记忆 rememberPosition 显式 opt-in（ctx.storage，仅 x/y）；详见 [release notes](release-notes-0.2.0-alpha.7.md)。0.2.0-alpha.6 是 overlay partial setBounds 150% 漂移修复、拖动 hardening。0.2.0-alpha.5 是 v2 兼容基线 1.1.25、overlay-board 示例。0.2.0-alpha.4 是 overlay 生命周期、多窗口；0.2.0-alpha.3 是自定义 HTML overlay、page↔host 消息、跨宿主几何一致、process.spawn。0.2.0-alpha.2 是 v2 资源/配置页/主题顺序化。范围见 [v2-compat-scope.md](v2-compat-scope.md)；证据见 [v2-overlay-window-evidence.md](v2-overlay-window-evidence.md)、[v2-process-evidence.md](v2-process-evidence.md)。

## 0.2.0（2026-12-28：首个非预发布）

- [x] `V2_EXTRA_BASELINE` 1.1.25 → **1.1.34**；v2 engine gate 测试接受 >=1.1.33/1.1.34、拒绝 >=1.1.35。
- [x] 版本 0.2.0（去 alpha）；README/scope/install 改为 0.2.0 限定范围，并写清安装/更新/市场由主 ExtraNCM 管理器的 Open Orpheus 模式提供。
- [x] 升级验收：alpha.10→0.2.0（OO 0.22.4）guard ok，v1 loaded5 / v2 `menu-custom` loaded1，errors []；见 [0.2.0-acceptance-2026-12-28.md](0.2.0-acceptance-2026-12-28.md)。
- [x] adapter **99 pass** / main **310 pass**；`check` / `check:links`。
- [x] 资产：`extrancm-openorheus-0.2.0.zip` — 137,210 B / 41 files / sha256 `fde602dd0b647f66a17f6b2a3e80e987273141b06fce08044baa36bffad83e34`。
- [x] 已发布 GitHub 正式 release（非 pre-release）：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0（tag `v0.2.0` → 6248373；isPrerelease=false，isDraft=false，latest=true；发布于 2026-12-28T15:53:09Z；zip 137,210 B / 41 files，sha256 fde602dd…；manifest `1c49151e…`，sha256 文件 `b5c9435d…`）。

## Alpha 0.2.0-alpha.10（2026-12-28：ctx.menu 回归修复）

- [x] 同步 main 1.1.34：channel.call 原调用同步抛错不再重复；window.channel 对象替换后 rehook；新增回归测试。
- [x] adapter **99 pass** / main **309 pass**；main 官方 smoke 17/17 / P0 10/10。
- [x] 资产：`extrancm-openorheus-0.2.0-alpha.10.zip` — 137,216 B / 41 files / sha256 `3a1ccac2f54433ae6fd72e01d31a536c19b1884f0cfdbd84d1aebe44ce7942c8`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.10（tag `v0.2.0-alpha.10` → 9f80de8；zip 137,216 B / 41 files，sha256 3a1ccac2…，发布于 2026-12-28T15:13:20Z）。

## Alpha 0.2.0-alpha.9（2026-12-28：ctx.menu 收口）

- [x] `onClick(info).appMode` 更正（原 hotkey）；early `channel.call` hook 让 v1 theme wrapper 在外；OO 0.22.4 真机（alpha.8 同核心）歌曲/托盘菜单 add/hide/onClick 通过。
- [x] adapter **99 pass** / main **308 pass**；OO bootstrap VM 覆盖。
- [x] 资产：`extrancm-openorheus-0.2.0-alpha.9.zip` — 136,940 B / 41 files / sha256 `0191fc614b7a05d170aa0ca8da7f9ae418731e3d57dd2deae28ecb630b34a444`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.9（tag `v0.2.0-alpha.9` → 40658cd；zip 136,940 B / 41 files，sha256 0191fc61…，发布于 2026-12-28T14:27:59Z）。

## Alpha 0.2.0-alpha.8（2026-12-28：v2 ctx.menu payload-only 原生右键菜单）

- [x] 移植 main 1.1.32 的 `ctx.menu`：onOpen(menu) hide/update/addAfter/addBefore/append/prepend、iconColor CSS↔AABBGGRR、setIconColor、onClick（追加 pc-new winhelper.onmenuclick，不覆盖 websdk）；不渲染 HTML、默认透传、卸载清理。
- [x] adapter **99 pass** / main **307 pass**；OO bootstrap VM 覆盖；main 官方 3.1.44 真机 add/hide/icon color/onClick 验证。
- [x] 资产：`extrancm-openorheus-0.2.0-alpha.8.zip` — 136,699 B / 41 files / sha256 `4946c5f2327967fdd61fb933f51ec74ce9dcafaa432be062587abaf75ec96536`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.8（tag `v0.2.0-alpha.8` → 6df6bd9；zip 136,699 B / 41 files，sha256 4946c5f2…，发布于 2026-12-28T13:28:54Z）。

## Alpha 0.2.0-alpha.7（2026-12-28：overlay 位置记忆 opt-in）

- [x] 2026-12-28 bootstrap-v2 showPage 支持 `rememberPosition: true | string`：true 按 page key、字符串自定义 key；从 `ctx.storage` 的 `__extrancm.overlayPositions` 恢复上次 x/y，setBounds/showPage 后回写；不传则每次按请求位置显示（不读不写）。
- [x] adapter **97 pass** / main **302 pass**；OO bootstrap 行为测试通过；main 官方客户端实机拖动 + reload 记忆 + 越界（99999/-9999 → 1287,0）钳制通过。
- [x] 资产：`extrancm-openorheus-0.2.0-alpha.7.zip` — 131,417 B / 40 files / sha256 `cf336904e4d06733ddb6eb8a5ed14460f887a7c51a7daae5b98f55e75cdbd50b`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.7（tag `v0.2.0-alpha.7` → e11c09d；zip 131,417 B / 40 files，sha256 cf336904…，发布于 2026-12-28T12:35:58Z）。

## Alpha 0.2.0-alpha.6（2026-12-28：overlay partial setBounds 150% 漂移修复）

- [x] 2026-12-28 `v2-overlay.setBounds` 的 partial x/y 基准改用上次请求的 DIP `cur.bounds`（不再用会漂移的 `win.getBounds()`），避免连续拖动后窗口尺寸逐次放大；regression test 加入，adapter **96 pass** / main **299 pass**。
- [x] OO 0.22.4 实机：真实 OS 拖动控制条 40,40→160,70 后 inner 仍 420×92；窗口开着时 disable/reload 释放 owner；Page.crash lyric → onError render-process-gone + onClosed crashed 联动清理。
- [x] 资产：`extrancm-openorheus-0.2.0-alpha.6.zip` — 130,901 B / 40 files / sha256 `3d0648ed7cff59c2f13106015f62fb2b3654c65d39f4ea88f29741ef7259e578`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.6（tag `v0.2.0-alpha.6` → 82417f6；zip 130,901 B / 40 files，sha256 3d0648ed…，发布于 2026-12-28T07:51:57Z）。

## Alpha 0.2.0-alpha.5（2026-12-28：v2 兼容基线 1.1.25）

- [x] 2026-12-28 `V2_EXTRA_BASELINE` **1.1.21 → 1.1.25**；overlay 生命周期/多窗口已移植，engines.extrancm >=1.1.25 的插件可加载。
- [x] overlay-board 示例（歌词条+控制条双窗口）在 OO 0.22.4 经真实 DOM 按钮 next/through/close 验证；`alpha-results-v2` loaded。
- adapter **95 pass** / main **299 pass**；详见 [release notes](release-notes-0.2.0-alpha.5.md) 与 main [overlay-board-dogfood-2026-12-28.md](https://github.com/wmrasw/ExtraNCM/blob/master/docs/quality/overlay-board-dogfood-2026-12-28.md)。
- 资产：`extrancm-openorheus-0.2.0-alpha.5.zip` — 130,770 B / 40 files / sha256 `9a354c58236c4715c7b1d57064e2049a7c04548348adeea3e790a87c66409786`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.5（tag `v0.2.0-alpha.5` → e9b8953；zip 130,770 B / 40 files，sha256 9a354c58…，发布于 2026-12-28T06:16:35Z）。

## Alpha 0.2.0-alpha.4（2026-12-28：overlay 生命周期 + 多窗口）

- [x] 2026-12-28 overlay 生命周期：`handle.onReady/onClosed/onError`、页面 `window.extrancmOverlay.close()`（onClosed reason=page/plugin）、状态粘性补发、helper loader.evalPage 事件与 page-close owner 释放。
- [x] 2026-12-28 overlay 多窗口：同 owner 最多 4 个 page 窗口，handle 带 `id`，message/lifecycle 与窗口方法逐窗口隔离；只关单个窗口时保留 owner，最后一个关闭才释放；page 与 legacy `showText` 互斥。
- adapter **95 pass** / main **297 pass**；OO 0.22.4 两窗口实机 + helper 直连多窗口验证；见 [overlay-lifecycle-2026-12-28.md](https://github.com/wmrasw/ExtraNCM/blob/master/docs/quality/overlay-lifecycle-2026-12-28.md)、[overlay-multiwindow-2026-12-28.md](https://github.com/wmrasw/ExtraNCM/blob/master/docs/quality/overlay-multiwindow-2026-12-28.md)。
- 资产：`extrancm-openorheus-0.2.0-alpha.4.zip` — 130,768 B / 40 files / sha256 `32ae518d1d9228d4659e9ddda22eb411ce1e922bc39031bd9ffe9bd6bd3788df`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.4（tag `v0.2.0-alpha.4` → dc2fb64；zip 130,768 B / 40 files，sha256 32ae518d…，发布于 2026-12-28T05:05:40Z）。

## Alpha 0.2.0-alpha.3（2026-12-28：HTML overlay + page↔host 消息 + 跨宿主一致 + process.spawn）

- [x] 2026-12-27 `ctx.process.spawn` / `ctx.process.kill`：manifest binaries + sha256/platform/path + cwd/env/windowsHide + per-slug PID ownership；disable/uninstall/restart/deactivate/quit 清进程树；实机 ping.exe spawn/kill/disable/uninstall；见 [v2-process-evidence.md](v2-process-evidence.md)。
- [x] 2026-12-28 自定义 HTML overlay 页面两端对齐：`ctx.host.overlay.showPage` 返回 handle（update/setBounds/setOpacity/setClickThrough/hide/show/close）、旧 showText 文本模板；sandbox preload、capability asset URL；OO Electron 实机透明置顶卡片/数据更新/点透开关/cleanup；`postMessage` ↔ `onMessage` 与首开 720 DIP 归一。
- [x] 2026-12-28 main helper WebView2 parity：`overlay.showPage/updatePage/setBounds/setOpacity`、DWM 透明/置顶/点透、DIP、共享 onData shim、page 路径校验；main host HTTP→helper→page 端到端通过。见 [helper-overlay-page-e2e-2026-12-28.md](https://github.com/wmrasw/ExtraNCM/blob/master/docs/quality/helper-overlay-page-e2e-2026-12-28.md)。
- 跨宿主几何对齐：同一 HTML 720×230@150% 下 innerWidth/DPR/字体/titleRect 完全一致（`docs/quality/overlay-parity-2026-12-28.md`）。
- adapter **90 pass**；main **292 pass**；
- 资产：`extrancm-openorheus-0.2.0-alpha.3.zip` — 129,524 B / 40 files / sha256 `0a207f256adfdaf2ba304c3c95281c32414508df4de92982676fd8b9d2f9a493`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.3（tag `v0.2.0-alpha.3` → f01de14；zip 129,524 B / 40 files，sha256 0a207f25…，发布于 2026-12-27T17:57:51Z）。

## Alpha 0.2.0-alpha.2（2026-12-27：ctx.assets.url + config.page + 主题冲突顺序化）

- [x] `ctx.assets.url`：capability loopback URL；`pluginAssets` capability；实机 `<img>` naturalWidth=256；见 [v2-assets-evidence.md](v2-assets-evidence.md)。
- [x] `config.page`：管理器通过 capability sandbox iframe 加载自定义配置页；init/ready/save → OO config + onConfigChange；reload 后预填；见 [v2-config-page-evidence.md](v2-config-page-evidence.md)。
- [x] 主题冲突改按“停旧启新”：显式 enable 顺序（新启用者胜），无记录按 name/slug 兜底；落选 v2 theme 持久 disabled + conflictWinner；main overview 纳入 v2 disabled。
- [x] 旧账清理：移除 RNP 专属 cover selector、`rnpDispatchHook`/`onProcessLyrics` 默认探针、rnpDiag/rnpBottom 等旧诊断块、插件名 DOM 探针；`coverCors` 改为 URL 驱动（`img`，仅 music.126.net/orpheus cache）宿主差异垫片，实机 naturalWidth=447。
- [x] main：`list-plugin-secrets` 只对声明 secrets 权限的 v2 插件调用。
- adapter **80 pass**；main **286 pass**；`check` / `check:links` 通过；详见 [release-notes-0.2.0-alpha.2.md](release-notes-0.2.0-alpha.2.md)。
- 资产：`extrancm-openorheus-0.2.0-alpha.2.zip` — 120,334 B / 37 files / sha256 `1bd585b57fe001f0b7298a774f898075433b4b206e5f14f4ee7d06a462af24f7`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.2（tag `v0.2.0-alpha.2` → cf3205c；zip 120,334 B / 37 files，sha256 1bd585b5…，发布于 2026-12-27T15:29:32Z）。

## Alpha 0.2.0-alpha.1（2026-12-27：Open Orpheus v2 兼容预览）

- 同一个 OO 插件（`com.wmrasw.extrancm-openorpheus`）内新增 v2 兼容预览：manifest_version 2 校验/加载、v2 results / toggle / uninstall / config 状态；v1 loader 与 v1 插件行为保持。
- `ctx.theme`、config.schema 保存/onConfigChange 热更新、v1/v2 theme 槽位冲突；`ctx.events`/`ctx.ncm`；权限 host 服务（files/net.fetch/local.net/secrets + capability ticket）与 secret 字段；`ctx.pages`/`ctx.layers`。
- manager 主仓已可显示 v2 row、本地安装 v2 .plugin、配置 secret 字段、启停/卸载；API E2E 与 UI 点击 E2E 均通过。
- adapter **72 pass**；main **285 pass**；`check` / `check:links` 通过；详见 [release-notes-0.2.0-alpha.1.md](release-notes-0.2.0-alpha.1.md)。
- 资产：`extrancm-openorheus-0.2.0-alpha.1.zip` — 120,557 B / 36 files / sha256 `5e6ef3ccca41aff214f8093bec340b84c4160f47bcf9fe22efbbfa64bb53938f`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.1（tag `v0.2.0-alpha.1` → 6a1be04；zip 120,557 B / 36 files，sha256 5e6ef3cc…，发布于 2026-12-27T14:21:57Z）。

## Alpha 0.1.0-alpha.18（2026-12-27：管理器热键回退 + 空插件注入修复）

- 问题：OO-only 启动（ExtraNCM host/manager 未运行）时，Ctrl+Alt+Shift+M 无人注册，按了没反应；adapter 也不加载官方页 runtime 的 DOM hotkey fallback。
- 修复：adapter 激活时读 `%LOCALAPPDATA%/ExtraNCM/config.json` 的 `app.managerHotkey`（默认 Ctrl+Alt+Shift+M）；无运行中 host 时用 Electron `globalShortcut` 接管，按下调 `openExtraNcmManager()`（会先找 host，否则 spawn `ExtraNCM.exe --manager`）。host 可达后通过 `/api/app/config` 回写同一热键 → host `onConfigWrite → applyGlobalHotkey()` 接管；hand off 失败自动重新接管，host 消失后按 grace 重新接管；`deactivate()` 注销。新增 `plugin/manager-hotkey.mjs`、`test/manager-hotkey.test.mjs`，并加入 pack 清单。
- 实机 OO 0.22.4-only：停止 host/manager 后启动 OO → alpha.log `manager hotkey fallback: armed`；模拟 Ctrl+Alt+Shift+M → `triggered` → `open result {ok:true,via:'launcher'}` → ExtraNCM manager 启动 → `handed-off`；host 日志从最初的「全局热键注册失败」变为「全局热键已注册」，再次按快捷键 fallback 不再触发（host 接持）；overview loaded5 / guardOk / injected true。
- 空插件修复：OO 新装/未安装任何 v1 插件时，`readBootstrap` 不再 throw `no valid BetterNCM v1 .plugin`；空列表仍跑空 bootstrap，`pluginCount:0`/`loadedPluginsAfter:[]`/`runtimeErrors:[]` 写入 `alpha-results.json`，页面正常标记 injected。实机临时清空 plugins → inject start → injection resolved（pluginCount0）→ 恢复5插件 → loaded5。
- 「打开管理器」回退：兼容层配置页在 host 已退出时，原逻辑只按标准安装路径找 `ExtraNCM.exe`，便携版/非默认路径下找不到就报「未检测到运行中的 ExtraNCM 管理器…请先打开…」。现从 `manager-link.json` 的 `managerRoot` / `managerHostExe` / `mainEntry` 向上找 `ExtraNCM.exe` 并自动 `--manager` 启动；失败文案改为「未检测到运行中的 ExtraNCM 管理器，也未能自动启动它。请从开始菜单或桌面重新打开 ExtraNCM 管理器后再试。」
- 测试：adapter 47 pass；`npm run check` / `check:links` 通过。版本号 0.1.0-alpha.18 / pack：76,511 B / 23 files / sha256 `f88370cf…`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.18（tag `v0.1.0-alpha.18` → `b141dd9`；zip 76,511 B / 23 files，sha256 `f88370cf…`，发布于 2026-12-27T11:25:46Z）。

## Alpha 0.1.0-alpha.17（2026-12-26）

- v1 Open Orpheus 兼容层新增只读 `betterncm.env`：`framework:'extrancm'`、`frameworkVersion:适配层版本`、`host:'open-orpheus'`、`hostVersion:Open Orpheus 版本`、`adapterVersion`；`main.mjs` 将 `hostVersion: app.getVersion()` 传入 bootstrap。
- 与主仓 1.1.20 的 `ctx.env` / `betterncm.env` 保持同一形状；adapter 测试 40 pass；主仓 276 pass。实机 OO 0.22.4：`betterncm.env = {framework:'extrancm',frameworkVersion:'0.1.0-alpha.17',host:'open-orpheus',hostVersion:'0.22.4',adapterVersion:'0.1.0-alpha.17'}`，Object.isFrozen=true，loaded 5。
- [x] 版本号 0.1.0-alpha.17 / 重新打包：73,885 B / 22 files / sha256 `9debfa25…`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.17（tag `v0.1.0-alpha.17` → `ae68192`；zip 73,885 B / 22 files，sha256 `9debfa25…`，发布于 2026-12-26T05:31:04Z）。

## Alpha 0.1.0-alpha.16（2026-12-25）

- 兼容 Open Orpheus 0.22.4：`hostVersions: [0.22.3, 0.22.4]`；Electron 45.7.0 / client 3.1.44.205670 不变；未知 host 仍 fail closed。
- 本机以官方 0.22.4 x64 Setup 手动升级（sha256 `dd250f10…` 与 release 一致），app-0.22.3 → app-0.22.4；guard ok true / hostVersion 0.22.4 / control injected / loaded 5 / runtimeErrors [] / hijack applied 1。
- `npm test` 39 pass；ExtraNCM 1.1.19 `npm test` 273 pass；`npm run check` / `check:links` 通过；详见 [open-orpheus-0.22.4-evidence.md](open-orpheus-0.22.4-evidence.md)。
- [x] 版本号 0.1.0-alpha.16 / 重新打包：73,805 B / 22 files / sha256 `199c44f1…`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.16（tag `v0.1.0-alpha.16` → `86addfb`；zip 73,805 B / 22 files，sha256 `199c44f1…`，发布于 2026-12-25T16:06:17Z）。

## Alpha 0.1.0-alpha.15（2026-12-22）

- OO boot mask 读取 ExtraNCM 的 `app.bootMask`（`%LOCALAPPDATA%/ExtraNCM/config.json`）：`enabled`、`backgroundColor`、`textColor`、`spinnerColor`、`backgroundImage`、`spinnerImage`、`fontFamily`、`showSpinner`、`position`、`scalePercent`、`backgroundBlur`、`backgroundDim`；本地图片路径由 adapter 读成 data URL 后以 `window.__OO_BOOT_MASK_SETTINGS__` 随 pre-document source 注入。
- 新增 `plugin/boot-mask-config.mjs`（归一化/默认值），并加入 `scripts/pack.mjs` RUNTIME_FILES。
- 实机：自定义配色/data 图/字体 → 计算样式正确、history 0/5→5/5、hidden；`enabled=false` → 不创建遮罩；恢复默认 → visible→hidden，loaded5。
- 扩展（第二轮）：本地 PNG/GIF 路径 + `showSpinner:false`（只隐藏转圈/动图，n/N 文案继续显示）；本地背景/GIF/bottom-right 先前实机通过；恢复默认后居中转圈与 n/N 恢复。
- 第三轮：`加载动画` 文案；bottom-right 改 row-reverse，文案左、spinner 右；`scalePercent` 50–200%（150% → fontSize19.5, spinner42×42, gap15）。
- 第四轮：bottom-right 用 content 包装并 align-items:center（文本/动画中轴对齐）；新增 backgroundBlur（blur14px）与 backgroundDim（35% 黑）开关；官方+OO 实机通过。
- 第五轮：backgroundBlur/backgroundDim 仅在 backgroundImage 有效时启用；adapter normalize 无图强制 false，runtime dim 条件也要求 backgroundImage。
- `npm test` 39 pass；`npm run check` / `check:links` 通过。
- 本机升级 smoke（主仓 1.1.11 candidate）：clean alpha.14 zip → loaded5 基线，覆盖 alpha.15 zip 重启 → loaded5/injected=true、adapter 0.1.0-alpha.15、默认 boot mask history 0/5→5/5 hidden。
- [x] 版本号 0.1.0-alpha.15 / 重新打包：73,684 B / 22 files / sha256 `4e95fd75…`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.15（tag `v0.1.0-alpha.15` → `7b8f4b1`；zip 73,684 B / 22 files，sha256 `4e95fd75…`，发布于 2026-12-22T12:48:28Z）。

## Alpha 0.1.0-alpha.14（2026-12-22）

OO main 页面启动遮罩：首帧前深色加载遮罩 + `正在加载插件 n/N…`，随 startup hijack pre-document 注入；成功/失败/20s 兜底释放。

- [x] 新增 `plugin/boot-mask.js`：OO main 页面在首帧前显示深色加载遮罩；`bootstrap-multi.js` 按插件评估进度更新 `正在加载插件 n/N…`；main 注入成功/失败后 `hideBootMask(wc)`，20s 兜底。
- [x] 经 startup hijack 的 `Page.addScriptToEvaluateOnNewDocument` 注入；无 startup hijack 时在 bootstrap 前幂等补装；extra page / pet-desktop 不显示。
- [x] 实机：强制 reload 约 1.275s 见 visible；history 0/5→5/5；3.411s 后 `hideReason=done` 并移除 DOM；之后 loaded5。截图 `runtime/oo-compat/screens/oo-boot-mask.png`，详见 [boot-mask-evidence.md](boot-mask-evidence.md)。
- [x] `npm test` 38 pass / `npm run check` 通过；`scripts/pack.mjs` RUNTIME_FILES 已加 `boot-mask.js`。
- [x] 版本号 0.1.0-alpha.14 / 重新打包：71,102 B / 21 files / sha256 `b935fd59…`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.14（tag `v0.1.0-alpha.14` → `f0d351d`；zip 71,102 B / 21 files，sha256 `b935fd59…`，发布于 2026-12-22T08:29:54Z）。

## Alpha 0.1.0-alpha.13（2026-12-22）

- 问题：ExtraNCM/OO 的 extra-target hijack 会对 `route=pet-desktop` 窗口做 hijack 后 reload；该窗口 `modalReady`/runtime-input 为一次性握手，reload 后 `pendingInputs` 已空 → `rendererFailed missing-input` → 「宠物渲染失败」。官方 1.1.8 同复现。
- 修复：`plugin/page-injects.mjs` 新增 `isPetDesktopPageUrl()`；`plugin/main.mjs` 的 `scanExtraPages()` 在 URL 过滤后跳过 pet-desktop（不 attach/startup hijack/reload）；其它 `/pub/*.html` 保持。
- 验证：`npm test` 37 pass；安装补丁并重启 OO，小欧 pet window 存活/可见并正常渲染（`petWindowCreated=true`, `visibility=visible`, 无 toast）。证据见主仓兼容记录第 24 轮与 `runtime/oo-compat/screens/pet-desktop-fixed.png`。已发布。

- [x] 版本号 0.1.0-alpha.13 / 重新打包：68,955 B / 20 files / sha256 `188f19f7…`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.13（tag `v0.1.0-alpha.13` → `6ed64ac`；zip 68,955 B / 20 files，sha256 `188f19f7…`，发布于 2026-12-22T03:39:23Z）。
- [x] 本机升级 smoke：恢复 clean alpha.12 zip → loaded5，覆盖 alpha.13 zip 并重启 OO → adapter 0.1.0-alpha.13、loaded5/error0、hijack applied1、pendingHijackRestart=[]；小欧 pet window 自动恢复存活、无错误 toast（主仓 1.1.9）。

## Alpha 0.1.0-alpha.12（2026-12-21）

extra page startup hijack（subApp / 其它 `/pub/*.html`）：按官方 `attachExtraTarget → installHijack` 补齐；继承 alpha.11 的多页面 injects。

- [x] 官方对照：`attachExtraTarget()` 在给 extra target 装 runtime 前也会 `installHijack(c)`。
- [x] 实现：`buildExtraHijackSource(wc)` + `installExtraStartupHijack(wc,url)`（debugger.attach → Page.enable → addScriptToEvaluateOnNewDocument → reload → did-finish-load 后 detach，`extraHijackBusy` 防重入）；`scanExtraPages` 以 `__OO_STARTUP_PROBE__` 判断尚未 hijack，等待生效后才额外 bootstrap；pageEpoch 变更也重装 hijack + 重注入。
- [x] 实测：subApp `startup=1, rulesSel=2, ruleApplied=1`（RNP redux rule applied1，core 0）与 daily-recommend-history-30 loaded1/runtimeErrors0 同时成立；main reload 后 epoch 变化自动重新 hijack + 重注入；卸载 daily 后重新 hijack 再 no-match；关窗 loaded5 恢复。详见 [extra-hijack-evidence.md](extra-hijack-evidence.md)。
- [x] `npm test` 36 pass；`npm run check` / `check:links` 通过。
- [x] 版本号 0.1.0-alpha.12 / 重新打包：68,555 B / 20 files / sha256 `71fb7162…`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.12（zip 68,555 B / 20 files，sha256 `71fb7162…`，发布于 2026-12-21T14:40:55Z）。
- [x] 本机升级 smoke：alpha.11→alpha.12 zip 覆盖并重启 OO → adapter 0.1.0-alpha.12、loaded5/error0、hijack applied1、comment-filter ready、pendingHijackRestart=[]（主仓 1.1.7）。

阶段：**Alpha 0.1.0-alpha.12** — extra page startup hijack（subApp）；继承 alpha.11 的 multi-page injects。

## Alpha 0.1.0-alpha.11（2026-12-21）

多页面 injects（subApp / 其它 `/pub/*.html`）支持；继承 alpha.10 的 disabled hijack 过滤、BetterMV 二进制 CORS fetch、app.readConfig/writeConfig。

- [x] 新增 `plugin/page-injects.mjs`：官方顺序匹配 `injects`（含 `subApp` 别名）；`main.mjs` extra page 3s `webContents.getAllWebContents()` 扫描与 page-specific bootstrap 注入，`plugin.target` = main/subApp/path；main reload 的 pageEpoch 触发 extra page reload/重注入；未匹配只记一次 no-match；deactivate 清 timer。
- [x] 真机：WindowHelper 测试 route 打开 subApp → daily-recommend-history-30 注入成功（pageTarget=subApp、plugin.target=subApp、runtimeErrors=0）；main reload 后 epoch 变化自动 reload/重注入；卸载 daily 后 reload 清空且不再注入；loaded5/error0 基线恢复。
- [x] `npm test` 35 pass；`npm run check` / `check:links` 通过。详见 [page-injects-evidence.md](page-injects-evidence.md)。
- [x] 版本号 0.1.0-alpha.11 / 重新打包：67,815 B / 20 files / sha256 `6540609804…`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.11（zip 67,815 B / 20 files，sha256 `6540609804…`，发布于 2026-12-21T12:07:27Z）。
- [x] 本机升级 smoke：alpha.10→alpha.11 zip 覆盖并重启 OO → adapter 0.1.0-alpha.11、injected=true、loaded5/error0、hijack applied1、comment-filter ready、pendingHijackRestart=[]（主仓 1.1.7）。

阶段：**Alpha 0.1.0-alpha.11** — 多页面 `manifest.injects`（subApp / 其它 `/pub/*.html`）支持；继承 alpha.10 的 disabled hijack 过滤、BetterMV 二进制 CORS fetch、app.readConfig/writeConfig。

## Alpha 0.1.0-alpha.10（2026-12-21）

禁用 hijack 插件过滤 + BetterMV 二进制 CORS fetch + app.readConfig/writeConfig 三项收口。

- [x] 禁用 hijack 插件后 reload 仍套用规则 → `collectManifestHijackRules(clientVersion, disabledSlugs)` 跳过 disabled，启动探针先读 `bnm-compat.disabledPlugins.v1`；实测 disable+restart → loaded 4 / selected0 / applied0 / skipped=`plugin-disabled`，enable → loaded5 / selected2 / applied1。`npm test` 23 pass。详见 [disabled-hijack-evidence.md](disabled-hijack-evidence.md)。
- [x] BetterMV 490 MB 对齐包二进制 CORS fetch：新增 `netFetch`（Node fetch → bodyBase64），GET fallback 先 HEAD 看 content-type，二进制走 netFetch；实测 464/464 MB、installed.json v2、6 个模型 size+sha256 全匹配、loaded 6、对齐包已安装、重新检测通过；`npm test` 25 pass。详见 [bettermv-aligner-evidence.md](bettermv-aligner-evidence.md)。
- [x] `app.readConfig` / `app.writeConfig`：host `dataDir/config.json` 对象；`readConfig(key, def)` own-key 否则 def（undefined→null）；`writeConfig(key, value)` 合并且返回 true。真机 mixed types、持久化、AdvancedPlayBar 5→12 清 localStorage 后读回 12 验证并恢复 baseline。`npm test` 30 pass。详见 [app-config-evidence.md](app-config-evidence.md)。
- [x] `npm run check`、`npm run check:links` 通过（发布前复跑）。
- [x] 版本号 0.1.0-alpha.10 / 重新打包：65,364 B / 19 files / sha256 `4b028590…`。
- [x] 已发布 GitHub pre-release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.10（zip 65,364 B / 19 files，sha256 `4b028590…`，发布于 2026-12-21T05:48:26Z）。
- [x] 本机升级 smoke：alpha.9→alpha.10 zip 覆盖并重启 OO → adapter 0.1.0-alpha.10、state.injected=true、loaded5/error0、hijack selected2/applied1、comment-filter ready、pendingHijackRestart=[]（主仓 1.1.7）。

阶段：**Alpha 0.1.0-alpha.10** — disabled hijack 过滤、BetterMV 二进制 CORS fetch、app.readConfig/writeConfig；继承 alpha.9 的 RNP 显示/reload hijack 与 comment-filter hijack 兼容。

## Alpha 0.1.0-alpha.9（2026-12-20）

RNP now-playing 显示修复 + reload 后 re-hijack 修复 + comment-filter hijack 兼容。发布资产：63,053 B / 18 files / sha256 `810d0c0c…`。

- [x] RNP 歌词颜色/进度条：coverCors 选器加入 `.n-single .cdimg img`，canvas 取色恢复（同曲 OO accent `rgb(237,231,101)`，官方 `237,231,109`）；详见 [rnp-display-evidence.md](rnp-display-evidence.md)。
- [x] reload 后重新 arm manifest hijack gate，修复 reload/插件启停后 RNP 再次 Hijack 错误；reload 后 `hijackRuleApplied=1`。
- [x] comment-filter 在 RNP hijack 下黑名单接口识别：hijack wrapper 保留原 factory 的 `Function.prototype.toString` 源码；重启/ reload 后 `cf.state=ready`；详见 [comment-filter-hijack-evidence.md](comment-filter-hijack-evidence.md)。
- [x] `npm test` 22 pass；`npm run check` / `check:links` 通过。
- **已发布 GitHub pre-release**：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.9 （zip 63,053 B sha256 `810d0c0c8598f3069fa3fc025e1d19bc4204e61a26297c7d80556f4ff1ddb8e8`，18 files）。
- [x] 版本号 0.1.0-alpha.9 / 重新打包 / 预发布。

阶段：**Alpha 0.1.0-alpha.9** — RNP now-playing 显示/ reload hijack 修复与 comment-filter hijack 兼容；继承 alpha.8 的 v1 fs/app API 补齐、alpha.7 的配置页/管理器/卸载清理。

## Alpha 0.1.0-alpha.8（2026-12-20）

兼容层 v1 fs/app API 补齐；BetterMV 场景预览恢复。发布资产：62,441 B / 18 files / sha256 `1a1df448…`。

- [x] 补 v1 `betterncm.fs.readFile`（Promise<Blob>；复用现有 `mountFile` bridge 的 data URL → `atob` → `Uint8Array` → `Blob`）。修复 `ncm-better-mv` 设置页场景预览空白（修复前 132 个 img src 空、CSS `url(undefined)`；修复后 62 个 blob src、130 个 naturalWidth>0、4 张封面显示）。实机重载 loaded 5 / runtimeErrors []；adapter test 14 pass。详见 [readfile-evidence.md](readfile-evidence.md)。
- [x] 补 `fs.writeFile` / `fs.unzip`（官方语义：Blob/ArrayBuffer、768 MiB、zip-slip、64 MiB/4096/64 MiB/256 MiB 上限）与 `app.exec`（官方 v1 语义：`child_process.exec`、`windowsHide`、`maxBuffer` 1 MiB、无 timeout、忽略 elevate）。实机通过；adapter test 19 pass。详见 [write-unzip-exec-evidence.md](write-unzip-exec-evidence.md)。
- [ ] `app.readConfig` / `app.writeConfig` 仍未补。
- **已发布 GitHub pre-release**：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.8 （2026-12-20T12:29:16Z；zip 62,441 B sha256 `1a1df4484ecedc869595ee1413d8953f9ebbeb04c596c9db46542e53daeb200c`，manifest 2,069 B，zip.sha256 104 B）。
- [x] 版本号 0.1.0-alpha.8 / 重新打包 / 预发布：v0.1.0-alpha.8（2026-12-20T12:29:16Z，zip 62,441 B sha256 `1a1df448…`，18 files）。



## 目标环境

- 宿主：Open Orpheus 0.22.3（Electron 45.7.0）Windows x64；
- 页面资源 payload：3.1.44.205670；
- 其他版本 / 其他平台：不支持。

## 已验证背景（来自主仓库 PoC 归档）

- 多插件加载、生命周期、配置宿主、cleanup、依赖排序；
- 8 插件真实加载回归与真实功能抽查（BGEnhanced 背景、daily 导出、AppleNowPlaying 歌词）；
- hijack 临时替代路线：startup pre-script + `webpackJsonp.push` accessor / factory 包装；manifest 版本门、URL 前缀、replace/regex/prepend/append、builtin 展开；
- RNP 3.0.2 now-playing：`#rnp-view`、55 行歌词；
- 冲突：RNP 与 AppleNowPlaying 竞争同一 mini-bar click（实测）；两者都未声明互相 incompatible，按主仓模型只是文档记录，不做核心拦截。

证据和数字以主仓库归档为准：<https://github.com/wmrasw/ExtraNCM/tree/master/docs/archive/open-orpheus-bnm-compat-2026-12>。

## M0 已完成

- `plugin/metadata.json` 改为独立身份 `com.wmrasw.extrancm-openorpheus`（version 0.0.1）；
- `scripts/install-dev.mjs` / `uninstall-dev.mjs`：复制/删除插件目录，不改 DB，启用走 Plugin Manager；
- `plugin/version-guard.mjs`：host 0.22.3 / Electron 45.7.0 / client 3.1.44.205670 精确匹配；不匹配 throw，不注册 bridge；
- 用户插件目录：`<Open Orpheus data>/extrancm-openorheus/plugins/*.plugin`（`OPEN_ORPHEUS_CUSTOM_DATA_DIR` 可覆盖），不再依赖 `fixture/plugins`；无插件时保持运行并重试；
- 清掉 `lifecycleTest`/`uiTest`/`spotCheck`/`rnpTest` 等测试分支；`hijack-test.json` 由 manifest 驱动 hijack 取代（带 `hijack-builtins.json`）；
- 日志/结果文件改为 `alpha.log`、`alpha-results.json`、`alpha-hijack.json`、`alpha-guard.json`、`alpha-screen.png`；
- 测试 `test/version-guard.test.mjs`，CI 增加 `npm test`。

## M1 实测（2026-12-18）

- 6 个 in-scope 插件从用户插件目录加载：loaded 6；当时 `runtimeErrors` 只有已知 MaterialYou 跨域 `getImageData` SecurityError（2026-12-19 已用封面 CORS 适配修复；alpha.2 回归 loaded 6 + runtimeErrors []）。
- RNP 3.0.2（无 AppleNowPlaying）：manifest hijack 2 条选中、1 条 applied；`#rnp-view` 1 个，`.rnp-lyrics-line` 55 行，rect 1057×654。
- 停用回归：发现“停用后刷新会重新注入”，已修复（`active` gate + 移除 `did-finish-load` listener + `deactivate()` 刷新主页面）；UI 停用后 `bodyClass` 空、无 `betterncm`、`#rnp-view` 0；再次启用 loaded 7。
- UI 停用 → 关闭 → `uninstall-dev` → 重启：宿主正常（`bodyClass` 空、无 `betterncm`）。
- 详见 [m1-evidence.md](m1-evidence.md)。

## Alpha 0.1.0-alpha.7（2026-12-19）

- 原生配置页精简：去掉 «OPEN ORPHEUS · 兼容层» kicker、`BetterNCM 插件自身的配置仍在客户端内的 BNM 浮窗中。` 与 `这是只读状态页（MVP）。修改用户插件文件后，一般需要完整退出并重启 Open Orpheus 才会重新发现。`。
- 原生配置页新增「打开管理器」：`plugin/main.mjs` 的 config bridge 新增 `open-manager` action；`plugin/extra-ncm-link.mjs` 优先读管理器写入的 `manager-link.json` → 读取 runtime.json → `POST /api/manager/open`；无 hint 时做有界 runtime 候选/已安装启动器回退；都检测不到时提示「可能尚未安装，或还没有通过管理器安装/更新兼容层插件」。
- 主管理器写入 manager-link.json：适配器安装/更新时与每次启动时写入 managerRoot/runtimeFile/managerHostExe/nodeExe/mainEntry/managerVersion；重新安装适配器时保留。
- 测试：adapter 新增 `test/extra-ncm-link.test.mjs`（3 项：hint 优先 + token 请求、无管理器提示、EXTRANCM_RUNTIME_FILE 候选）；主仓新增 manager-link 写/保留测试；adapter 总测试 13 pass；实机已验证精简后配置页和打开管理器成功（见 docs/config-page-alpha7-evidence.md）。
- OO 插件卸载清理：`control-server` 增加 `pluginUninstall` capability / `/v1/actions/uninstall-plugin`；`compat.uninstallPlugin(slug)` 依次跑 `onUninstall` hooks、`unloadPlugin`、清 disabled 列表、`config.betterncm.<slug>`、`storage.betterncm.<slug>`。主管理器在删文件前调用并返回 cleanup 结果，随后清 `unpacked/<NN>-<slug>`。
- 统一卸载补齐：`uninstallPlugin(slug, keepData)` 支持 keepData；bootstrap 在加载前采 localStorage baseline 并在卸载时返回 `residueKeys`；control 增加 `pluginStorageCleanup` / `/v1/actions/cleanup-storage-keys` 供残留确认后清理。依赖保护/统一 Modal/结果字段在主仓。
- 客户端内 UI 收口：删除 BNM 悬浮按钮/列表 modal，configHost 改为官方 config-page.js 单插件 640px 页；`app.showClientPanel` 经 manager-link.clientPanel 传入，默认关闭时注入官方同款「插件」排障面板（OO 数据源）。
- **已发布 GitHub pre-release**：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.7 （2026-12-20T03:36:10Z；zip 60,456 B sha256 `ff159e622873ece61547bd15d58f3bcde681ffbdc709602453f9e2caf332af95`，manifest 1,973 B，zip.sha256 104 B）。

## Alpha 0.1.0-alpha.6（2026-12-19）

- **restart 控制动作**：`POST /v1/actions/restart` → `controlRestartApp` 返回 `{restarting:true,pid}`，350ms 后停 control bridge、`app.relaunch()`、`app.exit(0)`；health capabilities 增加 `restart:true`。
- 主管理器 Open Orpheus 模式的「重启客户端」（详情里 `requireRestart`）不再是占位：确认 Modal 文案改为重启 Open Orpheus → `POST /api/open-orpheus/action {action:"restart"}` → 依次 0.8/1.8/3.5/6/10/16/24/35s 刷新快照，等待新 control 注入。
- capability 缺失（旧 alpha.5 兼容层）时点击会提示先到 Orpheus 页更新，不会误调用。
- 测试：adapter control-server 补 restart capability/action；manager provider 补 restart capability gating + action allowlist。
- **已发布 GitHub pre-release**：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.6（zip sha256 `02e29e0d0fec8519d0ba832b5c16442a2f5bf52a7af221c16aa25a4d87846fb9`）；验证见 [restart-evidence.md](restart-evidence.md)。

## Alpha 0.1.0-alpha.5（2026-12-19）

- **open-config 控制动作**：`POST /v1/actions/open-config {slug}` → 调用页面内已有的 `window.__bnmCompat.configHost.open(slug)`，打开兼容层 onConfig 配置窗口并聚焦 Open Orpheus 主窗口；health capabilities 增加 `pluginConfig:true`。
- 主管理器「配置」页接回：通过兼容 snapshot 的 `hasConfigPage`（adapter results `onConfigDeclared`）列出 6 个插件；点击「配置」调用新 action，在 Open Orpheus 内打开对应配置页。
- 六插件 onConfig 实测：6/6 打开 `已加载 · 配置界面已挂载`（configHtmlLen 4069/75/2138/14244/1219/1023），无 onConfig 错误。
- 测试：control-server 测试补 open-config 与 pluginConfig capability；`npm test` 10 pass。
- 仍不支持：配置保存（v1 的配置改动由插件在配置宿主内自行保存）、市场、v2。
- **已发布 GitHub pre-release**：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.5（tag `v0.1.0-alpha.5`；zip / sha256 / manifest；zip sha256 `93259faca4e6b0eb3255e4b29d90a8010cb13e7f33ef4a2186104a6b3ebb8e79`）。

## Alpha 0.1.0-alpha.4（2026-12-19）

- **live control channel**：`plugin/control-server.mjs` 绑定 127.0.0.1 临时端口 + 随机 token（`control.json`，0600），实现 `GET /v1/health`、`POST /v1/actions/reload`、`POST /v1/actions/plugin-enabled`；deactivate 停服并删 descriptor。
- 主管理器 provider 已切到 live：`host.mode=controlled`，`pluginToggle:true` / `reload:true`，`control.state` 提供 active/injected/tickCount；control 不可达时自动回退只读快照。
- 实测：reload → 再次 injected + loaded 6；禁用 ncm-comment-filter → loaded 5 + disabled；启用 → loaded 6；runtimeErrors 均 0；详见 [control-channel-evidence.md](control-channel-evidence.md)。
- alpha.4 zip：16 个文件，54,098 bytes，sha256 `1127c078647b063099f1cb263b6f8abe52ddecb133ff07d7f0c7db2df14f8568`。
- 写操作仍仅 reload / pluginToggle；不提供配置编辑、安装/卸载、市场。
- **已发布 GitHub pre-release**：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.4（tag `v0.1.0-alpha.4`；zip / sha256 / manifest；zip sha256 `1127c078647b063099f1cb263b6f8abe52ddecb133ff07d7f0c7db2df14f8568`）。

## Alpha 0.1.0-alpha.3（2026-12-19）

- **原生配置页 MVP（只读）**：新增 `configuration`（`assets/configuration/index.mjs` + `config.css`）与 `plugin-manager` realm（`plugin-manager.cjs`）；页面显示环境守卫、payload、已加载插件/错误、插件列表与路径，支持刷新、5 秒轮询、打开插件目录/日志位置。
- 实机：Plugin Manager → ExtraNCM OpenOrpheus → 插件详情与配置 → 配置，页面显示 6/6 已加载、0 待处理问题；关闭后 cleanup 清空 DOM，重开可挂载；详见 [config-page-evidence.md](config-page-evidence.md)。
- alpha.3 zip：15 个文件，50,637 bytes，sha256 `9df359ce62903c77aebe5e11a622d639161ebddfe1cd7dacb5c4eb0cb2af4b39`；覆盖安装后 installed metadata = 0.1.0-alpha.3，六插件 loaded 6、runtimeErrors []。
- **已发布 GitHub pre-release**：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.3（tag `v0.1.0-alpha.3`；zip / sha256 / manifest；zip sha256 `9df359ce62903c77aebe5e11a622d639161ebddfe1cd7dacb5c4eb0cb2af4b39`）。

## Alpha 0.1.0-alpha.2（2026-12-19）

- **MaterialYou 封面 CORS 适配**：把 5 个封面选择器的 `orpheus://cache/?https://…music.126.net/…` 解包为 https 并设 `crossOrigin=anonymous`；初始 await + 动态 src observer/patch + 加载失败回退原 src；不全局关 webSecurity。
- alpha.2 zip 覆盖安装验证：installed metadata `0.1.0-alpha.2`；六插件 loaded 6、`sourceErrors:[]`、`runtimeErrors:[]`、`coverCors {rewritten:1, loaded:1, errors:[]}`。
- **已发布 GitHub pre-release**：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.2（tag `v0.1.0-alpha.2`，zip / sha256 / manifest；本次 zip sha256 `ec01ef695ca1bd86ea4cf986217d411d3af218cea2985ac9809b30f251aa10b0`）；
- alpha.1 已发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.1

## Alpha 0.1.0-alpha.1（2026-12-18）

- `package.json` / `plugin/metadata.json` → **0.1.0-alpha.1**；
- `npm run pack:alpha` → `dist/extrancm-openorheus-0.1.0-alpha.1.zip`（约 4 万字节，11 个文件：运行时 9 + LICENSE/NOTICE），同目录生成 `.sha256` 与 `.manifest.json`；
- zip 只含运行时与许可，不含 alpha.log / alpha-results / 第三方 .plugin；顶层目录为 `com.wmrasw.extrancm-openorheus/`，与 install-dev 的安装路径一致；
- 已用 Python zipfile 与 PowerShell Expand-Archive 验证可解压、内容与源一致；
- 最终启用回归（09:27）：每次停用→启用都出现 `activate: reload loaded main page before injection`，loaded 6，runtimeErrors []，bridge true/syncBridge true；
- **已发布 GitHub pre-release**：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.1（tag `v0.1.0-alpha.1`，附 zip / sha256 / manifest；zip sha256 `5bf815566da2b9191e9c25855696966773023102671e81103648557554485d0d`）。

## 现在缺什么

- 没做独立 OS profile 的全新流程（本轮清空 adapter 状态/用户实装，不是全新账号）；
- 托盘点选的真实鼠标路径仍未用 cua 验证（本轮通过 winhelper.popupMenu 合成同一菜单并打开 Manage）；
- 六插件只做加载/错误回归与 RNP now-playing，其他配置/功能未逐项重测；
- 仍有较大的 PoC 诊断 payload；CI 无真机；可选 `incompatibleWith` 提示未做；
- 原生配置页仍是只读 MVP；写操作目前只在主管理器 live control 的 reload / pluginToggle，仍不支持写配置/安装；

## 下一个 gate

1. 收集 alpha 使用反馈，优先处理配置宿主/兼容性残留；
2. 修剪 `alpha-results` 诊断 payload；
3. 扩展原生 configuration 面板（写操作 / 重载 / 启停）与 `incompatibleWith` 提示；
4. 稳定后再谈 beta / 版本承诺。

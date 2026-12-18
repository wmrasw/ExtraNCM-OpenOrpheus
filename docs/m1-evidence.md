# M1 evidence（2026-12-18）

> 本机临时验证，测试后已清理；不是 CI 真机验证。`fresh` 指清空 adapter 状态（settings row / 安装目录 / 用户插件目录），不是新建操作系统账号。

## 1. 六插件干净回归

- 起始：`plugins.enabled` = null、adapter 安装目录与用户插件目录都不存在。
- 用户插件目录放入 6 个 in-scope 包：MaterialYouTheme 1.0.4、advanced-playbar 1.3.0、ncm-comment-filter 0.2.5、BGEnhanced 0.3.8、TinyNCM 1.0.3、daily-recommend-history-30 2.2.1；`node scripts/install-dev.mjs --force` 显示 `Found 6 .plugin file(s)`。
- 加载成功：`pluginCount:6`，`loadedPluginsAfter` 为这 6 个；`sourceError` 为空。
- `runtimeErrors` 只出现已知的 MaterialYou 跨域 `getImageData` SecurityError（不同 reload 次数为 0–2 条）；本轮 TinyNCM/advanced-playbar/daily 等无新增 error。
- 这次 6 插件时 `hijack config` 为 `{mode:'none'}`（无 RNP/manifest 规则）。

## 2. RNP now-playing（无 AppleNowPlaying）

- 加入 `05-RefinedNowPlayingNext-3.0.2.plugin` 后重启：`pluginCount:7`，含 RNP；`hijack config {mode:'startup',manifestRules:true,rules:2}`。
- `hijackRuleStats`：core 规则 urlSeen=false；`redux-dispatch-hook` urlSeen=true, fromMatched=1, applied=1。`betterncm.app.getSucceededHijacks()` = `['RefinedNowPlayingNext::redux-dispatch-hook']`。
- 点击底部播放后，用 CDP 对 `document.querySelector('.miniVinylWrapper')` 派发 click；结果：
  - `#rnp-view` 数量 1；`.rnp-lyrics-line` 数量 **55**；rect `1057.33 × 654`（与 PoC 一致；1057 裁切仍在）。
  - body class 含 `rnp-lyric-page-open mq-playing rnp-auto` 等；页面截图显示歌词页正常。
- （此前 unhandled 的 `RefinedNowPlayingNext` 插件加载和 `getSucceededHijacks` 都是通过 manifest 规则，而不是 `hijack-test.json`。）

## 3. 停用回归：发现并修复

- 第一次 UI「停用」后：`alpha.log` 只有 `deactivate`，但页面仍保留 55 行 RNP 和 plugin DOM；手动 `location.reload()` 后 `did-finish-load` 监听仍按旧 `injected` 继续注入，`alpha.log` 出现 `main page reload detected` → 7 插件重新加载。
- 修复 `plugin/main.mjs`：增加 `active` gate；`watchForReload` 保存并移除 `did-finish-load` listener；`deactivate()` 清定时器、重置状态、移除 listener、并在仍激活时 `wc.reload()` 主页面。
- 修复后同一 UI 流程：
  - 点「停用」→ `alpha.log`: `deactivate: reload main page` → `deactivate`；CDP 新 document：`bodyClass:''`, `typeof window.betterncm === 'undefined'`, `#rnp-view:0`。没有再出现 `main page reload detected` 或二次注入。
  - 点「启用」→ 新 `activate`（guard true）→ hijack 2 rules → `loadedPlugins` 7 个；`#rnp-view` 0（未触发 now-playing）。
  - 再次点「停用」→ 页面再次回到 `bodyClass:''` / 无 betterncm。
- 说明：停用现在会主动刷新主页面来撤掉已注入的页面状态；这是当前 alpha 的回退路径。

## 4. 卸载 → 重启宿主

- UI 停用后关闭 Open Orpheus → `node scripts/uninstall-dev.mjs` 删除安装目录；用户插件目录保留（设计如此）。
- 重启后 CDP：`bodyClass:''`, `typeof window.betterncm === 'undefined'`, title `网易云音乐`；插件管理器目录为空。
- 测后清理：删除测试用户插件目录；清掉临时 `plugins.enabled` row（回 null）；关闭 Open Orpheus。

## 5. 测试用钩子/限制

- 为进入 Manage 窗口，测试时在**临时安装副本**中加了 `runtime.registry.load('@main/windows/manage')` 的 flag 触发（`open-manage.flag`）；**未进仓库**。正常的托盘/菜单入口没有用 cua 点到。
- 初始 enabled 也由临时 settings row 促成（否则无法先打开 Manage）；之后真实 Plugin Manager UI 完成 停用→启用→停用。
- 没有验证完整全新 OS profile、没有重复全部配置宿主/播放功能抽查（本轮是加载与 now-playing 验收）。

## 用户自行测试补充（2026-12-18）

- Open Orpheus 只在启动时扫描插件目录：安装 adapter 后未重启客户端，Plugin Manager 里不会出现新插件（host 行为，不是 adapter 代码）。
- 首次启用后 `alpha.log` 显示 loaded 5：缺 `MaterialYouTheme`（`sourceError: SecurityError ... getImageData`）。用户进一步指出：BGEnhanced 配置页与 advanced-playbar 模糊效果也不正常，重载页后才恢复。
- 对比 `alpha-results-run1.json` / `run2`：run1 `bridgePresent:false`, `syncBridgePresent:false`；BGEnhanced `onLoadError: ... __bnmCompatBridge.requestSync is not available`；run2 两者均为 true 且 loaded 6。根因是**运行时启用时 main realm 很快注入 bootstrap，而 preload realm 的 `__bnmCompatBridge` 还没 expose**，并非只有 MaterialYou 的独立异常。
- 修复尝试：`tick()` 注入前 await 探测 `window.__bnmCompatBridge.request` + `requestSync`；未就绪则等下一 tick，5 秒仍未就绪自动 reload 主页面一次。**待实机重测。**

## 第二轮实测与 reload-on-enable（2026-12-18）

- 装 `ea1efb4` 后复测：停用 → `deactivate: reload main page` / `deactivate`、主窗口干净重载；启用 → `waiting for compat bridge {tickCount:1}` → ~0.5s 后注入。
- 启用后 run1：`bridgePresent:true`, `syncBridgePresent:true`，BGEnhanced 的 `onLoadError` 消失；但 loaded 5，仍缺 `MaterialYouTheme`（`sourceError: SecurityError ... getImageData`）。用户立即手动 reload 后 run2 loaded 6。
- 连续几次启用都能复现 loaded 5 → 手动 reload 后 loaded 6；另有 1 次启用直接 loaded 6 但 runtimeErrors 有 1 条同类 SecurityError。说明 bridge 时序修复生效，剩余的是启用后首轮 MaterialYou 的 getImageData 失败。
- 新一轮修复：`activate()` 若发现主页面已经加载完，先 `wc.reload()`（重新走新文档），等 did-finish-load 后下一 tick 再等 bridge 并注入——等同用户手动重载路径。**待实机重测。**

## 最终启用回归（09:27 用户实测，已通过）

- 安装 `80c1b93` 后重复停用→启用：每次启用日志都有 `activate: reload loaded main page before injection`，之后 loaded 6、`runtimeErrors:[]`。
- `bridgePresent:true`、`syncBridgePresent:true`；MaterialYou/BGEnhanced/advanced-playbar 均正常，无需手动重载。
- 即：bridge 等待修复解决 preload 时序；启用前 reload 解决首轮 MaterialYou getImageData sourceError。

## 0.1.0-alpha.1 zip 实装验收（用户，2026-12-18）

- 用 `npm run pack:alpha` 产出的 zip 覆盖安装；installed `metadata.json` 显示 `0.1.0-alpha.1`。
- 启动 loaded 6、runtimeErrors []；停用→启用经过 `deactivate: reload main page` → `activate: reload loaded main page before injection` → loaded 6。
- 当时 dist zip sha256：`5bf815566da2b9191e9c25855696966773023102671e81103648557554485d0d`（每次重建 zip 时间戳会变，以 `.sha256` 文件为准）。

## MaterialYou getImageData 的兼容层修复（2026-12-19）

- 归因纠正：官方旧注入链（chromatic-v2 recon）在 CEF 启动参数加了 `disable-web-security`，官方客户端里 canvas 不 taint；Open Orpheus 默认 `webSecurity:true`，而封面 `orpheus://cache/?https://…music.126.net/…` 对 `orpheus://orpheus` 页面是跨源 → `getImageData` 抛 SecurityError。属于宿主安全策略差异/兼容层适配项。
- 修复：bootstrap 在插件求值前把 MaterialYou 的 5 个封面选择器里的 `orpheus://cache/?<url>` 解包成 `https://…music.126.net/…`，先设 `crossOrigin=anonymous` 再 load（CDN 实测 `Access-Control-Allow-Origin: *`）；同时监听后续 src 变更 / 新节点，加载失败回退原 src；初始候选会 await 后再加载插件。
- 本机验证（当前 3 插件集：AppleNowPlaying、MaterialYouTheme、ncm-better-mv）：`coverCors {rewritten:1, loaded:1, errors:[]}`、`sourceErrors:[]`、`runtimeErrors:[]`；`window.mdCoverDominantColor` 有值、`#md-token-override` 存在；点下一首后仍无 error。
- 六插件全集已在 alpha.2 回归中重跑：installed 0.1.0-alpha.2，loaded 6，`sourceErrors:[]`，`runtimeErrors:[]`，`coverCors {candidates:10, rewritten:1, crossOriginSet:2, loaded:1, errors:[]}`。

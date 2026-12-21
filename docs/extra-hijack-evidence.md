# extra page startup hijack（subApp）实测

日期：2026-12-21；环境：ExtraNCM 1.1.7 + adapter 0.1.0-alpha.12 + Open Orpheus 0.22.3 / payload 3.1.44.205670。

## 官方对照

- 官方 `src/loader/index.mjs` 的 `attachExtraTarget()` 在给 extra page 注入 runtime 前调用 `installHijack(c)`（与主页面同样的 manifest hijack 规则；之后注入 runtime / 可能 reload）。本补丁按这个行为补齐 subApp 的 startup hijack。

## 实现

- `plugin/main.mjs` 新增 `buildExtraHijackSource(wc)`：从该页 localStorage 读 disabled 列表、重新收集当前 manifest hijack 规则，替换 `__OO_HIJACK_RULES_JSON__`。
- 新增 `installExtraStartupHijack(wc,url)`：debugger.attach → Page.enable → Page.addScriptToEvaluateOnNewDocument → reload；did-finish-load 500ms 后 detach（8s 兜底），`extraHijackBusy` 防重入。
- `scanExtraPages()`：hijack 配置为 startup 且当前文档没有 `__OO_STARTUP_PROBE__` 时，先装 extra hijack 并 reload，等 startup 生效后才 run page-specific bootstrap；main reload 的 pageEpoch 变更时也用该路径，从而同时重装 hijack + 重注入。

## 实测

- 主 loaded6（含 daily）→ 用 `winhelper.launchWindow` 开 subApp（测试 route `subapp-hijack-smoke`）。
- 首次：`13:36:04.336Z` extra hijack script added（rules=2、sourceLength=9431）→ reload → `13:36:05.125Z` detach → `13:36:07.469Z` extra injection start → `13:36:22.642Z` resolved。subApp 状态：`startup=1`、`hijackRulesSelected=2`、`hijackRuleApplied=1`；stats `redux-dispatch-hook {urlSeen:true,fromMatched:1,applied:1}`，`core` `urlSeen:false`；`loadedPluginsAfter=[daily-recommend-history-30]`、`plugin.target=subApp`、`runtimeErrors=0`。
- main reload：epoch 1797860155395 → 1797860193713；`13:36:37.457Z` 重新 addScript（rules2）→ reload → detach → `13:36:40.467Z` inject → `13:36:55.648Z` resolved；`startup=1 rulesSel=2 ruleApplied=1 loaded=[daily]`。
- 卸载 daily + reload：epoch → 1797860220867；重新 hijack 后 `13:37:07.604Z` `page injects: no plugin entry for extra page` 一次；subApp `startup=1 rulesSel=2 ruleApplied=1 has=false loaded=null`。关闭 subApp 后只剩 app.html，主 loaded5/error0/hijack applied1。

## 测试

- `test/page-injects.test.mjs` 加 wiring 断言（`installExtraStartupHijack`、`Page.addScriptToEvaluateOnNewDocument`、`__OO_STARTUP_PROBE__`）。
- `npm test` **36 pass**；`npm run check` / `check:links` 通过。

## 边界

- 未走真实 login / pet-desktop 业务入口（WindowHelper 测试 route）。
- extra page 的 hijack 状态是 page-local；管理器主快照仍只显示主页 hijack 统计（与官方主状态一致）。


## 例外：pet-desktop（2026-12-21，主仓第24轮）

`route=pet-desktop` 的 modalReady/runtime-input 是一次性握手，extra hijack 的 reload 会打断它（rendererFailed missing-input → 宠物渲染失败）；`scanExtraPages()` 现直接跳过该 route。其它 `/pub/*.html` 不变。

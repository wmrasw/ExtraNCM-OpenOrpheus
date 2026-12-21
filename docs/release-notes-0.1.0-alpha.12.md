# ExtraNCM OpenOrpheus 0.1.0-alpha.12（2026-12-21）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.12

补齐 extra page startup hijack（subApp / 其它 `/pub/*.html`）；继承 alpha.11 的多页面 `manifest.injects` 支持。

## extra page startup hijack（subApp）

- 官方对照：`src/loader/index.mjs` 的 `attachExtraTarget()` 在给 extra page 注入 runtime 前也会调用 `installHijack(c)`，使用同一套 manifest hijack 规则。
- 实现：`buildExtraHijackSource(wc)` 按该页 disabled 列表收集当前 manifest 规则；`installExtraStartupHijack(wc,url)` 执行 debugger.attach → Page.enable → `Page.addScriptToEvaluateOnNewDocument` → reload → `did-finish-load` 后 detach（8s 兜底，`extraHijackBusy` 防重入）。`scanExtraPages` 在 hijack enabled 且 `__OO_STARTUP_PROBE__` 未出现时先装 hijack，生效后才 bootstrap；main reload 的 pageEpoch 变更同时重装 hijack + 重注入。
- 实测：主 loaded6（含 daily）→ `winhelper.launchWindow` 打开 subApp（测试 route `subapp-hijack-smoke`）→ `startup=1`、`hijackRulesSelected=2`、`hijackRuleApplied=1`（RNP redux rule urlSeen/fromMatched/applied 1/1/1；core urlSeen false），同时 `daily-recommend-history-30` loaded1、`plugin.target=subApp`、`runtimeErrors=0`。main reload 后 epoch 变化 → 重新 hijack + 重注入；卸载 daily 后重新 hijack → no-match；关窗后主 loaded5/error0/hijack1。详见 [extra-hijack-evidence.md](extra-hijack-evidence.md)。

## 验证与升级

- 适配器：`npm test` **36 pass**；`npm run check`、`npm run check:links` 通过。
- 本机升级：解压 alpha.12 zip 覆盖 `%APPDATA%\open-orpheus\plugins\com.wmrasw.extrancm-openorheus`，**完整重启 Open Orpheus**；配置页应显示 adapter `0.1.0-alpha.12`。
- 本机升级 smoke（2026-12-21）：alpha.11→alpha.12 zip 覆盖并重启 OO；adapter `0.1.0-alpha.12`、loaded5/error0、hijack applied1、comment-filter ready、pendingHijackRestart=[]。

## 仍未包含

- 真实 login / pet-desktop 业务入口未走（用 WindowHelper 的测试 route 验证注入管线）；extra page hijack 是 page-local，管理器主快照仍只显示主页 hijack 统计。
- AppleNowPlaying 0.6.0 × RNP 3.0.2 同时安装的真实点击冲突仍为已知（双方未声明 incompatibleWith，官方 v1 不自动推断；建议二选一）；1057px RNP 长标题裁切、偶发 ResizeObserver 不变。

## 资产

- `dist/extrancm-openorheus-0.1.0-alpha.12.zip` — 68,555 bytes, 20 files, sha256 `71fb7162322364a632023b256528919e2033f6fd2c6ddb0de04355a4c3e885f9`。
- `dist/extrancm-openorheus-0.1.0-alpha.12.zip.sha256` / `.manifest.json`（`package.json` / `plugin/metadata.json` 均为 0.1.0-alpha.12）。

# 路线：从 scaffold 到 alpha

## 0.2.0（2026-12-28：首个非预发布）

- [x] v2 baseline 1.1.25 → 1.1.34（ctx.menu 等 1.1.32–1.1.34 收口）；版本 0.2.0。
- [x] 升级验收：OO 0.22.4 guard ok、v1 loaded5、v2 menu-custom loaded1。
- [x] adapter 99 pass / main 310 pass；资产 137,210 B / 41 files / sha256 fde602dd…。
- [x] 已发布 GitHub 正式 release（非 pre-release）：`v0.2.0` → 6248373，2026-12-28T15:53:09Z，latest；zip 137,210 B / 41 files / sha256 fde602dd…。

## Alpha 0.2.0-alpha.10（2026-12-28：ctx.menu 回归修复）

- [x] channel.call 原调用抛错单调用；channel 对象替换 rehook；主仓 1.1.34 回归（smoke17/17, P0 10/10）。
- [x] adapter **99 pass** / main **309 pass**。
- [x] 资产：extrancm-openorheus-0.2.0-alpha.10.zip（137,216 B / 41 files / sha256 3a1ccac2…）。
- [x] 已发布 GitHub pre-release：`v0.2.0-alpha.10` → 9f80de8，发布于 2026-12-28T15:13:20Z；见 [release notes](release-notes-0.2.0-alpha.10.md)。

## Alpha 0.2.0-alpha.9（2026-12-28：ctx.menu 收口）

- [x] onClick.info.appMode 更正；early channel.call hook 修复与 v1 theme 顺序；OO 真机歌曲/托盘 ctx.menu。
- [x] adapter **99 pass** / main **308 pass**。
- [x] 资产：extrancm-openorheus-0.2.0-alpha.9.zip（136,940 B / 41 files / sha256 0191fc61…）。
- [x] 已发布 GitHub pre-release：`v0.2.0-alpha.9` → 40658cd，发布于 2026-12-28T14:27:59Z；见 [release notes](release-notes-0.2.0-alpha.9.md)。

## Alpha 0.2.0-alpha.8（2026-12-28：v2 ctx.menu payload-only 右键菜单）

- [x] 移植 main ctx.menu：onOpen hide/update/addAfter、iconColor、setIconColor、pc-new onClick；payload-only，不自绘。
- [x] adapter **99 pass** / main **307 pass**；OO bootstrap VM；main 官方 3.1.44 实机。
- [x] 资产：extrancm-openorheus-0.2.0-alpha.8.zip（136,699 B / 41 files / sha256 4946c5f2…）。
- [x] 已发布 GitHub pre-release：`v0.2.0-alpha.8` → 6df6bd9，发布于 2026-12-28T13:28:54Z；见 [release notes](release-notes-0.2.0-alpha.8.md)。

## Alpha 0.2.0-alpha.7（2026-12-28：overlay 位置记忆 opt-in）

- [x] bootstrap-v2 `rememberPosition`（true|string）经 ctx.storage 记忆 x/y；默认不记忆。
- [x] adapter **97 pass** / main **302 pass**；main 官方 helper 实机：拖动 → host reload 恢复，越界被钳制。
- [x] 资产：extrancm-openorheus-0.2.0-alpha.7.zip（131,417 B / 40 files / sha256 cf336904…）。
- [x] 已发布 GitHub pre-release：`v0.2.0-alpha.7` → e11c09d，发布于 2026-12-28T12:35:58Z；见 [release notes](release-notes-0.2.0-alpha.7.md)。

## Alpha 0.2.0-alpha.6（2026-12-28：overlay partial setBounds 漂移修复）

- [x] `v2-overlay.setBounds` partial x/y 用 `cur.bounds`（上次请求 DIP）作基准，修复 150% 缩放下连续拖动窗口逐次放大；regression test。
- [x] adapter **96 pass** / main **299 pass**；OO 0.22.4 真实 OS 拖动尺寸保持 420×92。
- [x] 资产：extrancm-openorheus-0.2.0-alpha.6.zip（130,901 B / 40 files / sha256 3d0648ed…）。
- [x] 已发布 GitHub pre-release：`v0.2.0-alpha.6` → 82417f6，发布于 2026-12-28T07:51:57Z；见 [release notes](release-notes-0.2.0-alpha.6.md)。

## Alpha 0.2.0-alpha.5（2026-12-28：v2 兼容基线 1.1.25）

- [x] `V2_EXTRA_BASELINE` 1.1.21→1.1.25；overlay-board 示例在 OO 通过真实 DOM 按钮验证。
- [x] adapter 95 pass / main 299 pass。
- [x] 资产：extrancm-openorheus-0.2.0-alpha.5.zip（130,770 B / 40 files / sha256 9a354c58…）。
- [x] 已发布 GitHub pre-release：`v0.2.0-alpha.5` → e9b8953，发布于 2026-12-28T06:16:35Z；见 [release notes](release-notes-0.2.0-alpha.5.md)。

## Alpha 0.2.0-alpha.4（2026-12-28：overlay 生命周期 + 多窗口）

- [x] overlay 生命周期：onReady/onClosed/onError、页面 close、状态粘性、helper 事件与 owner 释放。
- [x] overlay 多窗口：同 owner 最多 4 个 page 窗口（id 隔离），只关一个窗口保留 owner，最后关闭才释放。
- [x] adapter 95 pass / main 297 pass；OO 0.22.4 两窗口实机 + helper 直连验证。
- [x] 资产：extrancm-openorheus-0.2.0-alpha.4.zip（130,768 B / 40 files / sha256 32ae518d…）。
- [x] 已发布 GitHub pre-release：`v0.2.0-alpha.4` → dc2fb64，发布于 2026-12-28T05:05:40Z；见 [release notes](release-notes-0.2.0-alpha.4.md)。

## Alpha 0.2.0-alpha.3（2026-12-28）

- [x] ctx.process.spawn / kill：manifest 声明二进制；sha256/platform/path 校验；cwd/env/windowsHide；per-slug 生命周期；实机 ping.exe + disable/uninstall 清进程树。
- [x] OO Electron 自定义 overlay 页面原型 + main helper WebView2 parity：showPage/handle、sandbox preload / DWM+onData shim、page 校验、page→host postMessage ↔ onMessage、跨宿主视口对齐；两端实机验证，官方客户端 3.1.44 真机通过 loader.evalPage。adapter 90 pass / main 292 pass。
- [x] 资产：extrancm-openorheus-0.2.0-alpha.3.zip（129,524 B / 40 files / sha256 0a207f25…）。
- [x] 已发布 GitHub pre-release：`v0.2.0-alpha.3` → f01de14，发布于 2026-12-27T17:57:51Z；见 [release notes](release-notes-0.2.0-alpha.3.md)。

## Alpha 0.2.0-alpha.2（2026-12-27：ctx.assets.url + config.page + 主题冲突顺序化）

- [x] ctx.assets.url + pluginAssets；config.page capability iframe；theme 冲突停旧启新；插件特判旧账清理；URL 驱动 coverCors 宿主差异垫片。
- [x] adapter **80 pass** / main **286 pass**；实机 assets/config.page/theme/coverCors 验证。
- [x] 资产：extrancm-openorheus-0.2.0-alpha.2.zip（120,334 B / 37 files / sha256 1bd585b5…）。
- [x] 已发布 GitHub pre-release：`v0.2.0-alpha.2` → cf3205c，发布于 2026-12-27T15:29:32Z。

## Alpha 0.2.0-alpha.1（2026-12-27：Open Orpheus v2 兼容预览）

- [x] v2 loader + manager 消费 + ctx.theme/config.schema/events+ncm/权限 host+secret/pages+layers；
- [x] adapter 72 pass / main 285 pass；manager-host HTTP E2E + 管理器 UI 点击 E2E + vinyl/back/takeover 实机补测；
- [x] 资产：extrancm-openorheus-0.2.0-alpha.1.zip（120,557 B / 36 files / sha256 5e6ef3cc…）。
- [x] 已发布 GitHub pre-release：`v0.2.0-alpha.1` → 6a1be04，发布于 2026-12-27T14:21:57Z。

## 已完成（脚手架）

- [x] 独立仓库与独立发布节奏；
- [x] 从主仓库 PoC 归档复制 `plugin/` 基线（未清理）；
- [x] 基础文档、许可证、CI 语法/链接门禁。

## M0 — 可安装的骨架

- [x] 定义并实现最小 dev 安装/卸载入口：`scripts/install-dev.mjs` / `uninstall-dev.mjs`；只复制/删除 `plugin/`，不改 DB；启用走 Plugin Manager（[docs/install.md](install.md)）；
- [x] 清理 lifecycle/ui 测试钩子和 fixture 输入路径；用户插件目录 + manifest 驱动 hijack 已接上（真实发布包仍未定义）；
- [x] 版本守卫：放行 Open Orpheus 0.22.3 / 0.22.4 / Electron 45.7.0 / client 3.1.44.205670；不匹配 `activate()` throw，不注册 bridge；
- [ ] （可选）按主仓模型展示插件的 `incompatibleWith` / `incompatible` 作者声明警告；不做强制互斥或核心特判。

## v2 兼容适配（0.2.0-alpha.1，2026-12-27）

- [x] Phase 0 范围/架构：不直搬主仓 runtime，独立 OO-native v2 loader、v1/v2 并行、hello-v2 → theme-accent；见 [v2-compat-scope.md](v2-compat-scope.md)。
- [x] M1 首批：v2 manifest 校验 + 独立 bootstrap + hello-v2 主页面加载；adapter 当时 57（当前全量 60）pass，实机 5 v1 + v2 loaded，[evidence](v2-m1-evidence.md)。
- [x] M1 收口首轮：v2 toggle/uninstall/status 控制通道 + config-status v2 摘要；当前全量 72 pass，实机 disable→reload→enable→unload 验证。
- [x] 主管理器消费 v2：`eed17a5` 合并 alpha-results-v2、snapshot apiVersion2/slots/permissions；本地 v2 .plugin inspect/install 经 validateV2Manifest。
- [x] v2 config.schema 保存/热更新接线：adapter 控制通道 plugin-config + main set-plugin-config + UI 放开 v2 schema 保存；adapter 72 pass。
- [x] v2 ctx.events / ctx.ncm 初版：500ms 轮询 v1 ncm 快照、事件订阅清理；adapter 72 pass。
- [x] 真实 manager-host HTTP E2E：安装→v2 row→config save→toggle→uninstall；发现并修复卸载后 app config plugin.<slug> 残留。
- [x] v1/v2 theme 冲突：v2 theme 优先，加载前 disable 已 loaded 的 v1 theme 并记 themesDisabled；main 过滤 loaded/loadOrder。实机两轮 reload 验证。adapter 72 pass。
- [x] M2 初切：ctx.theme 移植；theme-accent 实机 loaded，强调色生效；adapter 72 pass。
- [x] M2 收口：v1/v2 theme 冲突策略、config.schema 热更新实机、manager-host HTTP E2E。
- [x] 0.2.0-alpha.2：ctx.assets.url（capability loopback URL）+ pluginAssets；adapter 75 pass。
- [x] 0.2.0-alpha.2：config.page（capability iframe + init/ready/save）；adapter 75 pass。
- [x] 0.2.0-alpha.2：主题冲突改为按启用顺序停旧启新（name/slug 兜底）；清掉 RNP 特判与旧诊断；coverCors 改为 URL 驱动通用垫片。adapter 80 pass / main 286 pass。

## M1 — 受支持子集验收

- [ ] 全新 OS profile 安装 → 插件加载 → 禁用 → 卸载（已被“清空 adapter 状态”的等价流程覆盖，见 m1-evidence）；
- [x] 6 个受支持插件的干净回归（`loaded 6`，仅已知 MaterialYou SecurityError）；
- [x] RNP now-playing（无 Apple 时）验收（hijack applied 1、55 行歌词、1057×654）；
- [x] 回退：一键停用后宿主正常（修掉 reload 重注入；deactivate 刷新页面）；

## Alpha 0.1.0-alpha.18（2026-12-27）

- [x] manager hotkey fallback：OO-only 启动也能用 Ctrl+Alt+Shift+M 拉起 ExtraNCM 管理器；host 可达后回写热键 handoff；代码 `plugin/manager-hotkey.mjs` + 5 条测试；adapter 45 pass；实机验证。
- [x] 空 v1 插件目录不再 throw：空 bootstrap 仍写 `pluginCount:0` 的结果并完成注入（实机空目录→恢复5插件验证）。
- [x] 「打开管理器」在便携/非默认路径下 auto-launch：从 manager-link 的 managerRoot/managerHostExe/mainEntry 上溯找 ExtraNCM.exe；错误文案改善；adapter 47 pass。
- [x] 版本号 0.1.0-alpha.18 / pack：76,511 B / 23 files / sha256 `f88370cf…`。
- [x] 已发布 GitHub pre-release：`v0.1.0-alpha.18` → `b141dd9`（zip 76,511 B / 23 files / sha256 `f88370cf…`，发布于 2026-12-27T11:25:46Z）。

## Alpha 0.1.0-alpha.17（2026-12-26）

- [x] 环境探测：Open Orpheus v1 `betterncm.env`（framework/host/versions）与主仓 1.1.20 `ctx.env` 同形状；adapter 测试 40 pass、主仓 276 pass；实机 OO 0.22.4 env 正确。
- [x] 版本号 0.1.0-alpha.17 / 重新打包：73,885 B / 22 files / sha256 `9debfa25…`。
- [x] tag / GitHub pre-release（v0.1.0-alpha.17 → `ae68192`，zip 73,885 B / 22 files，sha256 `9debfa25…`，发布于 2026-12-26T05:31:04Z）。

## Alpha 0.1.0-alpha.16（2026-12-25）

- [x] 版本守卫允许 0.22.3 / 0.22.4（Electron/client 固定），补 0.22.4 正向与未知版本 fail-closed 测试。
- [x] 本机安装官方 0.22.4 x64 Setup，实机 guard/loaded5/injected/hijack 通过；adapter 39 + 主仓 273 测试通过，详见 [open-orpheus-0.22.4-evidence.md](open-orpheus-0.22.4-evidence.md)。
- [x] 版本号 0.1.0-alpha.16 / 重新打包：73,805 B / 22 files / sha256 `199c44f1…`。
- [x] tag / GitHub pre-release（v0.1.0-alpha.16 → `86addfb`，zip 73,805 B / 22 files，sha256 `199c44f1…`，发布于 2026-12-25T16:06:17Z）。

## Alpha 0.1.0-alpha.15（2026-12-22）

- [x] `app.bootMask` 支持 enabled / 背景 / 文字 / 转圈色 / 背景图片 / fontFamily；OO 读取 host config 并在 pre-document source 中传入；实机 custom / disabled / reset。
- [x] 扩展：本地图片路径 / GIF spinner / showSpinner 关闭（n/N 保留）/ bottom-right；官方与 OO 实机通过。
- [x] 第三轮：加载动画文案、bottom-right 文案左+动画右、scalePercent 50–200%；官方与 OO 150% 实机通过。
- [x] 第四轮：bottom-right 居中对齐 + 背景模糊 / 压暗开关；官方与 OO 实机通过。
- [x] 第五轮：模糊/压暗需背景图 gate；normalize + UI disabled + 清空自动关。
- [x] `npm test` 39 pass。
- [x] 版本 0.1.0-alpha.15 重新打包：73,684 B / 22 files / sha256 `4e95fd75…`。
- [x] tag / GitHub pre-release（v0.1.0-alpha.15 → `7b8f4b1`，zip sha256 `4e95fd75…`，2026-12-22T12:48:28Z）。

## Alpha 0.1.0-alpha.14（2026-12-22）

- [x] OO main boot mask：首帧前深色遮罩 + 插件加载进度（`正在加载插件 n/N…`）；startup pre-document 注入、成功/失败/20s 兜底释放；实机 reload 1.275s 看到遮罩，3.411s 后隐藏。
- [x] 版本 0.1.0-alpha.14 重新打包：71,102 B / 21 files / sha256 `b935fd59…`。
- [x] npm test 38 pass / check 通过；RUNTIME_FILES 加 boot-mask.js。
- [x] 本机升级 smoke：clean alpha.13→alpha.14 覆盖重启，loaded5/injected、boot mask history 0/5→5/5 hidden（主仓 1.1.10）。
- [x] tag / GitHub pre-release（v0.1.0-alpha.14 → `f0d351d`，zip sha256 `b935fd59…`，2026-12-22T08:29:54Z）。

## Alpha 0.1.0-alpha.13（2026-12-22）

- [x] 版本 0.1.0-alpha.13 重新打包：68,955 B / 20 files / sha256 `188f19f7…`。
- [x] 本机升级 smoke：clean alpha.12 → alpha.13 覆盖并重启 → loaded5/error0、hijack1、小欧 pet window 自动恢复存活。
- [x] tag / GitHub pre-release（v0.1.0-alpha.13 → `6ed64ac`，zip sha256 `188f19f7…`，2026-12-22T03:39:23Z）。

- [x] pet-desktop extra hijack exclusion：`scanExtraPages()` 对 `route=pet-desktop` 直接跳过，避免 hijack reload 打断一次性 modalReady/runtime-input 握手；官方 1.1.8 同复现，主仓同步修 `isExtraTarget()`。

## Alpha 0.1.0-alpha.12（2026-12-21）

- [x] extra page startup hijack：按官方 `attachExtraTarget → installHijack` 为 subApp/额外 page 装 startup hijack，pageEpoch 变更同步重装；实测 [extra-hijack-evidence.md](extra-hijack-evidence.md)。
- [x] 版本 bump / 重新打包 alpha.12：68,555 B / 20 files / sha256 `71fb7162…`。
- [x] 本机升级 smoke：alpha.11→alpha.12 zip 覆盖并重启 OO → loaded5/error0、hijack1、comment-filter ready。
- [x] tag / GitHub pre-release（v0.1.0-alpha.12，zip sha256 `71fb7162…`，2026-12-21T14:40:55Z）。

## Alpha 0.1.0-alpha.11（2026-12-21）

- [x] 多页面 injects（subApp / 其它 `/pub/*.html`）：`page-injects.mjs`、3s `webContents` 发现、page-specific bootstrap、`plugin.target`、pageEpoch reload/重注入；实测见 [page-injects-evidence.md](page-injects-evidence.md)。
- [x] 版本 bump / 重新打包 alpha.11：67,815 B / 20 files / sha256 `6540609804…`。
- [x] 本机升级 smoke：alpha.10→alpha.11 zip 覆盖并重启 OO → loaded5/error0、hijack1、comment-filter ready。
- [x] tag / GitHub pre-release（v0.1.0-alpha.11，zip sha256 `6540609804…`，2026-12-21T12:07:27Z）。

## Alpha 0.1.0-alpha.10（2026-12-21）

- [x] disabled hijack 过滤：`collectManifestHijackRules` 跳过禁用插件，启动探针先读 disabled 列表（见 disabled-hijack-evidence.md）。
- [x] BetterMV 490 MB 对齐包二进制 CORS fetch：新增 `netFetch`；464/464 MB、模型 size+sha256 全匹配（见 bettermv-aligner-evidence.md）。
- [x] `app.readConfig` / `app.writeConfig` 官方 host `config.json` 语义与 `<userData>/config.json` 实现、AdvancedPlayBar 集成验证（2026-12-21，见 app-config-evidence.md）。
- [x] 版本 bump / tag / GitHub pre-release（v0.1.0-alpha.10，zip sha256 `4b028590…`）。

## Alpha 0.1.0-alpha.9（2026-12-20）

- [x] coverCors 选器加入 `.n-single .cdimg img`，修复 RNP 取色缺失导致的歌词颜色错误与进度条透明。
- [x] 已注入 reload 后重新 arm hijack gate，修复 reload / 插件启停后 RNP Hijack 错误。
- [x] 实机对照官方 `Clumsy thoughts` 验证；adapter tests 21 pass；见 [rnp-display-evidence.md](rnp-display-evidence.md)。
- [x] RNP hijack 下 comment-filter 黑名单识别：wrapper 保留原 factory 源码并 unwrap Function.toString；`npm test` 22 pass；见 [comment-filter-hijack-evidence.md](comment-filter-hijack-evidence.md)。
- [x] 版本 bump / tag / GitHub pre-release（v0.1.0-alpha.9，zip sha256 `810d0c0c…`）。

## Alpha 0.1.0-alpha.8（2026-12-20）

- [x] 补 `betterncm.fs.readFile` → 修复 ncm-better-mv 场景预览（见 readfile-evidence.md）。
- [x] 补 `fs.writeFile` / `fs.unzip` / `app.exec`（按官方 v1 语义，见 write-unzip-exec-evidence.md）。
- [x] 打 v0.1.0-alpha.8 tag / GitHub pre-release（2026-12-20T12:29:16Z，zip sha256 `1a1df448…`）。

## Alpha 0.1.0-alpha.7（2026-12-19）

- [x] 原生配置页去掉 kicker/BNM 句/MVP footer，新增「打开管理器」。
- [x] manager-link.json：管理器安装/启动写入，适配器读取并调用 /api/manager/open；无提示时显示未检测到管理器。
- [x] OO 插件卸载清理：onUninstall hooks + disabled/config/storage + unpacked 目录；control `/v1/actions/uninstall-plugin`。
- [x] baseline/keepData：localStorage 安装前基线→residueKeys；keepData 跳过 hooks/存储清理；control `/v1/actions/cleanup-storage-keys` + `pluginStorageCleanup`。
- [x] 客户端内 UI 收口：删 BNM；configHost 单插件（官方 config-page.js 样式）；`app.showClientPanel` + manager-link.clientPanel → 官方同款「插件」排障面板。
- [x] 打 v0.1.0-alpha.7 tag / GitHub pre-release（2026-12-20T03:36:10Z，zip sha256 `ff159e62…`）。

## Alpha 0.1.0-alpha.6（2026-12-19）

- [x] control channel 增加 restart（app.relaunch），health restart capability；
- [x] 管理器 OO 模式「重启客户端」接真动作 + 等待重新注入；
- [x] 打 v0.1.0-alpha.6 tag / GitHub pre-release。

## Alpha 0.1.0-alpha.5（2026-12-19）

- [x] control channel 增加 open-config（兼容层 onConfig 配置宿主）+ pluginConfig capability；
- [x] 主管理器 Open Orpheus 配置页接回原 configView（列表 + 打开客户端内配置窗口）；
- [x] 六插件 onConfig 打开回归；adapter tests 10 pass；
- [x] 打 v0.1.0-alpha.5 tag / GitHub pre-release。

## Alpha 0.1.0-alpha.4（2026-12-19）

- [x] 受 token 保护的 loopback control channel（health / reload / plugin-enabled）；
- [x] 主管理器 provider live 状态 + pluginToggle/reload 能力（回退只读）；
- [x] 实机 reload + disable/enable 回归；
- [x] 打 v0.1.0-alpha.4 tag / GitHub pre-release。

## Alpha 0.1.0-alpha.3（2026-12-19）

- [x] 原生配置页 MVP：configuration ESM + plugin-manager realm + main IPC 状态源（只读）；
- [x] 实机验证：plugin manager 入口、6 插件显示、刷新/轮询、打开目录/日志、关闭 cleanup；
- [x] 打 v0.1.0-alpha.3 tag / GitHub pre-release。

## Alpha 0.1.0-alpha.2（2026-12-19）

- [x] MaterialYou getImageData 封面 CORS 适配（不关 webSecurity）；
- [x] alpha.2 zip 覆盖安装 → 六插件 loaded 6、sourceErrors/runtimeErrors 为空；
- [x] 打 v0.1.0-alpha.2 tag / GitHub pre-release。

## Alpha 打包（0.1.0-alpha.1）

- [x] 版本 0.1.0-alpha.1；`scripts/pack.mjs` 生成 dist zip + sha256 + manifest（只含运行时/许可）；
- [x] 安装文档主推 zip，并保留 dev 安装；
- [x] 用 zip 实装验收（0.1.0-alpha.1；loaded 6，停用→启用正常）；
- [x] 打 v0.1.0-alpha.1 tag / GitHub pre-release（zip + sha256 + manifest）。

## 暂不做

wrap-export、完整 v1 API、市场/管理器、跨平台、自动更新。

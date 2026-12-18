# 状态

更新：2026-12-18
阶段：**M1（受支持子集验收）** — 六插件、RNP now-playing、停用/启用、卸载重启均已实测；无 release。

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

- 6 个 in-scope 插件从用户插件目录加载：loaded 6；`runtimeErrors` 只有已知 MaterialYou 跨域 `getImageData` SecurityError，没有新增 error。
- RNP 3.0.2（无 AppleNowPlaying）：manifest hijack 2 条选中、1 条 applied；`#rnp-view` 1 个，`.rnp-lyrics-line` 55 行，rect 1057×654。
- 停用回归：发现“停用后刷新会重新注入”，已修复（`active` gate + 移除 `did-finish-load` listener + `deactivate()` 刷新主页面）；UI 停用后 `bodyClass` 空、无 `betterncm`、`#rnp-view` 0；再次启用 loaded 7。
- UI 停用 → 关闭 → `uninstall-dev` → 重启：宿主正常（`bodyClass` 空、无 `betterncm`）。
- 详见 [m1-evidence.md](m1-evidence.md)。

## 现在缺什么

- 没有 release 包/安装器，仍是 dev 脚本复制树；
- 没做独立 OS profile 的完全全新流程（本轮清空 adapter 状态，不是全新账号）；
- 正常托盘/菜单入口没用 cua 验证（测试用临时 Manage 打开钩子）；
- 六插件只做加载/错误回归与 RNP now-playing，其他配置/功能未逐项重测；
- 仍有较大的 PoC 诊断 payload；CI 无真机；可选 `incompatibleWith` 提示未做；
- 启用时 preload bridge 时序修复已实测生效；启用首轮 MaterialYou sourceError 仍会偶发，新增“启用前 reload 已加载页面”待实机重测。

## 下一个 gate

1. 定义 alpha 发布包/分发（zip 或目录），在全新环境按文档走一次；
2. 修剪 `alpha-results` 诊断 payload；
3. （可选）按主仓模型显示 `incompatibleWith` 提示；
4. 确认 alpha 范围与验收后发 pre-release。

# 状态

更新：2026-12-18
阶段：**M0（可安装骨架 / pre-alpha）** — dev 安装脚本 + 版本守卫 + 插件新身份已落地；无 release。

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

## 现在缺什么

- 没有一键回退/禁用流程；
- 仍有 PoC 诊断 payload（`alpha-results` 内容很大）；没有 release 包；
- 没有 release、没有支持矩阵；CI 只有静态检查/单测，没有真机验证；
- Plugin Manager UI 的停用→启用→停用已用 cua 实测；卸载为脚本删除（Plugin Manager 无卸载按钮），重启后的状态未逐项确认。

## 下一个 gate

1. 定义真实发布包（当前是 dev install 复制树）；
2. 验证卸载后的宿主重启/状态清理；
3. 在受支持插件子集上跑通全新安装—使用—卸载（本轮已冒烟 4 基线 + RNP 5 插件加载，尚未跑 6 插件全集验收）；
4. （可选）按主仓模型显示 `incompatibleWith` 作者声明提示，不写冲突特判。

# 状态

更新：2026-12-18
阶段：**pre-alpha scaffold** — 只有文档、脚手架和从主仓库 PoC 归档复制的 `plugin/` 基线；没有可安装产物，也没有在本仓库重跑过验证。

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

## 现在缺什么

- 没有可安装/可卸载的 alpha 流程（PoC 依赖手动改 Open Orpheus DB）；
- 没有版本守卫、失败自动停用或一键关闭（冲突按主仓模型只做作者声明提示，不做强制互斥）；
- `plugin/` 还是 PoC 基线：仍含测试钩子，缺 fixture，metadata 已改为 0.0.1；
- 没有 release、没有支持矩阵、没有 CI 真机验证。

## 下一个 gate

1. 补齐安装/启用/禁用/卸载路径；
2. 版本守卫按 Open Orpheus + payload 匹配；
3. （可选）按主仓模型显示 `incompatibleWith` 作者声明提示，不写冲突特判；
4. 在受支持插件子集上跑通全新安装—使用—卸载。

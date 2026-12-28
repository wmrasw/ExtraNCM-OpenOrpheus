# 0.2.0 支持范围

目标：一个**可安装、可禁用、可回退**的 Open Orpheus 兼容层 0.2.0（首个非预发布），而不是全量 BetterNCM 承诺。

> 安装、更新与插件市场走 ExtraNCM 主管理器的 Open Orpheus 模式：安装器可选 Open Orpheus 宿主；设置 → 管理模式 →「兼容层」页支持本地 zip / GitHub release 更新；OO 插件页与市场复用主管理器。本仓只发布兼容层 zip。

## In scope

- Open Orpheus 0.22.3 / 0.22.4 / Electron 45.7.0 / Windows x64；
- 外部 main-realm 插件（现有 `plugin/` 基线）；
- 已由 PoC 验证的插件子集：MaterialYouTheme 1.0.4、advanced-playbar 1.3.0、ncm-comment-filter 0.2.5、BGEnhanced 0.3.8、TinyNCM 1.0.3、daily-recommend-history-30 2.2.1；
- RefinedNowPlayingNext 3.0.2：只有在未启用 AppleNowPlaying 时（实测冲突；两者 manifest 未声明对方，按主仓模型不由框架兜底）；
- 主管理器提供的兼容层安装/更新/卸载、v1/v2 插件启停/配置与 OO 插件市场；版本守卫、可回退开关；
- v2 `engines.extrancm` 兼容基线 **1.1.34**（含 ctx.menu / overlay / 1.1.32–1.1.34 收口）。

## Out of scope

- 全部 BetterNCM 插件 / 完整 v1 API 覆盖；
- wrap-export、完整 hijacks 规则引擎、dry-run/回滚诊断；
- 跨平台；本仓不单独构建 installer / 市场 / 自动更新器（这些由主 ExtraNCM 管理器提供）；
- 自动冲突裁决/强制互斥；框架只透传作者 `incompatibleWith` 声明（不阻止启用/禁用）。
- 改动客户端/宿主本体、绕过签名/DRM/会员。

## 0.2.0 验收

- 干净 profile 下按文档安装、启用、禁用、卸载后无残留；
- 不匹配的 Open Orpheus/payload 被拒绝且不会破坏宿主；
- 支持插件子集加载成功，无新增 runtimeErrors（已知 MaterialYou getImageData 除外）；
- RNP now-playing 流程（Apple 未启用时）通过；
- 一条回退路径：停用适配器后宿主仍正常。

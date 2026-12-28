# ExtraNCM OpenOrpheus 0.2.0（2026-12-28）

**首个非预发布版本（GitHub 不再标记 Pre-release）。**

> 2026-12-29 文档修订：修正 release body 中的相对链接为绝对 URL，并校正管理器按钮名；本次修订不改 zip、版本与 tag。

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0

接续 0.2.0-alpha.10；推荐搭配 ExtraNCM main **1.1.34**。这不是 1.0 全量 BetterNCM 承诺，支持范围见 [scope.md](https://github.com/wmrasw/ExtraNCM-OpenOrpheus/blob/master/docs/scope.md)。

## 安装 / 更新

- 通过 **ExtraNCM 主管理器**：设置 → 管理模式「Open Orpheus」→「兼容层」页。「检查更新」只查询最新 release；未安装时用「安装最新版本 v0.2.0」，已装旧版时用「更新到 v0.2.0」；也可用「从本地 ZIP 安装…」选择 zip。OO 插件页/市场复用主管理器。
- 本仓只发布兼容层 zip，不单独构建 installer；手动安装 zip 仍可按 [install.md](https://github.com/wmrasw/ExtraNCM-OpenOrpheus/blob/master/docs/install.md)。
- 本版 zip：`extrancm-openorheus-0.2.0.zip`（41 files）。

## 本版变更（相对 0.2.0-alpha.10）

- **v2 `engines.extrancm` 兼容基线 1.1.25 → 1.1.34**：随 main 1.1.32–1.1.34 收口对齐（ctx.menu payload 改写、onClick appMode、v1 theme 顺序、原调用 throw 单调用、channel rehook）；`engines.extrancm: >=1.1.33` 的 `menu-custom` 示例现可在 OO 通过版本门。
- 版本号 0.2.0（去 alpha）；文档/scope/README 改为 0.2.0 限定支持范围，并明确安装/更新/市场由主 ExtraNCM 管理器提供（本仓只发布兼容层）。
- 自 0.2.0-alpha.1 起全部 v2 能力与修复（ctx.theme / ctx.menu / config.schema / config.page / ctx.assets.url / events+ncm / 权限 host / secrets / pages+layers / overlay / process）汇入此版本；无新增权限。

## 验证

- adapter **104 pass**（发版时 99；2026-12-29 补 baseline range / menu-custom / pack 一致性等 5 项测试）/ main **310 pass**；`check` / `check:links`。
- 升级验收（OO 0.22.4 / Electron 45.7.0 / 3.1.44.205670）：alpha.10 → 0.2.0 覆盖升级，alpha-guard ok；v1 loaded5（MaterialYouTheme、RefinedNowPlayingNext、TinyNCM、advanced-playbar、ncm-comment-filter），runtimeErrors []。
- 装入 `menu-custom` 1.0.0（engines.extrancm >=1.1.33）并重启 OO：v2 loaded `['menu-custom']`, errors []；证明 baseline 1.1.34 gate 生效。
- 未重做：全新 OS profile、全部 v1 配置流程、管理器 UI 全链路点击（管理器 OO 模式安装/更新/市场在 1.1.22–1.1.23 已接并验证）。

## 资产

- `extrancm-openorheus-0.2.0.zip` — 137,210 B / 41 files / sha256 `fde602dd0b647f66a17f6b2a3e80e987273141b06fce08044baa36bffad83e34`
- `extrancm-openorheus-0.2.0.zip.sha256`
- `extrancm-openorheus-0.2.0.manifest.json`

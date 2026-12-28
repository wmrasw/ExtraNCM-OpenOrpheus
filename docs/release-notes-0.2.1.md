# ExtraNCM OpenOrpheus 0.2.1（2026-12-29）

**0.2.0 的维护补丁（非预发布）。**

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.1

接续 0.2.0；推荐搭配 ExtraNCM main **1.1.35**（v2 兼容基线仍为 1.1.34）。

## 变更

- 同步 main 1.1.35：`ctx.menu.setIconColor(null)` / `menu.update(id, { iconColor: null })` 现在真正清除 `image_color`（不再回退原始颜色）；OO 的 `plugin/native-menu-v2.js` 已包含同一修复。
- 非 alpha 的插件 metadata 描述进入发布包（0.2.0 zip 仍是旧描述，未重打）；版本号 0.2.1。
- 文档整理：66 个内部开发文档移出公开仓库，README/docs 索引精简；0.2.0 发布说明内部资料路径与安装按钮名修正；新增 `npm run pack` alias。
- 新增 5 个测试：baseline 精确/范围门、menu-custom manifest gate、pack allowlist/zip 一致性（本地有 dist 时）。
- 无新增权限/API；v2 baseline 保持 1.1.34。

## 安装 / 更新

通过 ExtraNCM 主管理器：设置 → 管理模式「Open Orpheus」→「兼容层」页；未安装用 「安装最新版本 v0.2.1」，旧版用 「更新到 v0.2.1」，或本地 zip。手动安装与卸载见 https://github.com/wmrasw/ExtraNCM-OpenOrpheus/blob/master/docs/install.md 。

## 验证

- adapter **104 pass** / main **311 pass**；`npm run check`、`npm run check:links`。
- 0.2.1 zip：137,232 B / 41 files / sha256 `a5a2394bac7d0ddc52f3fc49b416b8b32bef96e7da69a4e3a73fc53cbc9bf70f`。
- 0.2.0 的实机验收（OO 0.22.4：alpha.10 → 0.2.0 覆盖升级，guard ok，v1 loaded5，menu-custom v2 loaded1）继续适用；0.2.1 为同基线兼容修复，未重新做完整 OS profile 验收。

## 资产

- `extrancm-openorheus-0.2.1.zip` — 137,232 B / 41 files / sha256 `a5a2394bac7d0ddc52f3fc49b416b8b32bef96e7da69a4e3a73fc53cbc9bf70f`
- `extrancm-openorheus-0.2.1.zip.sha256`
- `extrancm-openorheus-0.2.1.manifest.json`

## 发布后

- GitHub release `v0.2.1`：isPrerelease=false / isDraft=false / latest=true；tag → `e226eee`；publishedAt 2026-12-28T16:39:53Z。
- 资产：zip 137,232 B / sha256 `a5a2394b…`；manifest 4,316 B / sha256 `685643c6…`；sha256 文件 96 B / sha256 `c9bff5c4…`。

# ExtraNCM OpenOrpheus 0.2.0-alpha.5（2026-12-28）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.5

接续 0.2.0-alpha.4。仍是同一个 OO 插件 `com.wmrasw.extrancm-openorpheus`；推荐搭配 main **1.1.26** 使用。

## 变更

- **v2 `engines.extrancm` 兼容基线 1.1.21 → 1.1.25**：OO 侧已移植 overlay 生命周期/多窗口与相关 1.1.25 能力，基线随之上调。
- 这让 `engines.extrancm: ">=1.1.25"` 的插件（例如新的 `overlay-board` 歌词条+控制条示例）可以在 OO 0.22.4 正常通过 engine gate 并加载。
- 没有新增其它公开 API；overlay 多窗口/生命周期能力已随 0.2.0-alpha.4 提供，overlay-board 示例与 main 1.1.26 一起发布。

## 验证

- adapter **95 pass**；main **299 pass**；`check` / `check:links` 通过。
- OO 0.22.4 实机加载 `overlay-board`（`alpha-results-v2`: pluginCount 1 / loadedPluginsAfter ['overlay-board'] / runtimeErrors []）；真实 DOM 点击 next / clickThrough / close 通过（`closed=[['controls','page'],['lyric','plugin']]`）。
- main 端同轮：`overlay-board` 在官方客户端 3.1.44.205670（helper WebView2）经 UIA 真按钮验证；多屏混合 DPI 为 main helper 侧改动，见 main [overlay-mixed-dpi-2026-12-28.md](https://github.com/wmrasw/ExtraNCM/blob/master/docs/quality/overlay-mixed-dpi-2026-12-28.md)。
- 旧 alpha.4 用户可直接覆盖安装；未修改 v1 兼容语义。

## 已知限制

- 同 owner 最多 4 个 page 窗口；owner 仍全局单实例；page 与 legacy `showText` 不混用。
- 混合 DPI 多屏只做了合成测试 + 单屏 150% 实机；本机只有一块屏，复杂非对齐跨屏 / 运行时 DPI 切换未实机验证。
- 仍为 alpha pre-release，无兼容承诺。

## 资产

- `extrancm-openorheus-0.2.0-alpha.5.zip` — 130,770 B / 40 files / sha256 `9a354c58236c4715c7b1d57064e2049a7c04548348adeea3e790a87c66409786`
- `extrancm-openorheus-0.2.0-alpha.5.zip.sha256`
- `extrancm-openorheus-0.2.0-alpha.5.manifest.json`

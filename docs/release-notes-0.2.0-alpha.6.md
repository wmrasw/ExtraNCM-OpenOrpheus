# ExtraNCM OpenOrpheus 0.2.0-alpha.6（2026-12-28）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.6

接续 0.2.0-alpha.5。仍是同一个 OO 插件 `com.wmrasw.extrancm-openorpheus`；推荐搭配 main **1.1.27** 使用。

## 变更

- **修复 overlay partial `setBounds({x,y})` 在 150% 缩放下的窗口漂移**：OO Electron 的 `win.getBounds()` 在连续拖动中会报出漂移的宽高，重复用其作为 partial 基准会让窗口逐次放大（实测控制条 420×92 → 494×156）。`v2-overlay.setBounds` 现在用上次请求的 DIP `cur.bounds` 作为基准，连续拖动后尺寸稳定。
- 新增 regression test：`repeated partial setBounds keeps DIP size stable even if win.getBounds drifts`。
- 没有新增公开 API、权限或 `V2_EXTRA_BASELINE` 变化（仍为 1.1.25）；main 1.1.27 的 overlay-board 拖动、圆角修复和 helper hardening 可直接使用。

## 验证

- adapter **96 pass**；main **299 pass**；`check` / `check:links` 通过。
- OO 0.22.4 实机：安装 alpha.6 后真实 OS 鼠标拖动控制条 `40,40,420,92 → 160,70,420,92`，`innerWidth/innerHeight = 420×92`，`screenX/screenY = 160/70`。
- main helper 窗口开着时 disable → page reload、owner 释放；OO `Page.crash` lyric → onError `render-process-gone` + onClosed `crashed` 联动清理（main 1.1.27 hardening 验证）。
- 旧 alpha.5 用户可直接覆盖安装；未修改 v1 兼容语义。

## 已知限制

- 同 owner 最多 4 个 page 窗口；owner 仍全局单实例；page 与 legacy `showText` 不混用。
- 多屏混合 DPI 仍只有合成测试 + 单屏 150% 实机；本机只有一块屏。
- 仍为 alpha pre-release，无兼容承诺。

## 资产

- `extrancm-openorheus-0.2.0-alpha.6.zip` — 130,901 B / 40 files / sha256 `3d0648ed7cff59c2f13106015f62fb2b3654c65d39f4ea88f29741ef7259e578`
- `extrancm-openorheus-0.2.0-alpha.6.zip.sha256`
- `extrancm-openorheus-0.2.0-alpha.6.manifest.json`

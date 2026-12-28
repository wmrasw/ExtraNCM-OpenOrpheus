# ExtraNCM OpenOrpheus 0.2.0-alpha.8（2026-12-28）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.8

接续 0.2.0-alpha.7。仍是同一个 OO 插件 `com.wmrasw.extrancm-openorpheus`；推荐搭配 main **1.1.32** 使用。

## 变更

- **v2 `ctx.menu`（payload-only，原生右键菜单改写）**：移植 main 1.1.32 实现：
  - `ctx.menu.onOpen(menu)` → `hide` / `update` / `addAfter` / `addBefore` / `append` / `prepend` / `find` / `has` / `setIconColor`；`menu.appMode`、`menu.kind`、`menu.items`（id/text/enabled/separator/icon/iconColor/hotkey/children/hidden）。
  - `ctx.menu.setIconColor(color)` 统一所有非分隔项图标色；CSS 颜色与客户端 `#AABBGGRR` 双向转换。
  - 新增项 `onClick(info)`：通过追加 `pc-new` namespace 的 `winhelper.onmenuclick` 监听触发，不覆盖页面 websdk 原订阅。
  - 不渲染 HTML、不改原生菜单背景/圆角/字体；默认不包装、无 handler 原样透传；跳过 `push_*`；卸载清理。
- 打包 allowlist 加入 `native-menu-v2.js`（41 files）；无新增权限或 baseline 变化（仍 1.1.25）。

## 验证

- adapter **99 pass** / main **307 pass**；`check` / `check:links`。
- OO bootstrap VM：onOpen 改写、hide/add/update/iconColor、setIconColor、pc-new onClick、unload 清理。
- main 官方 3.1.44 实机：真实歌曲右键菜单 hide 下载 / 改文案和图标色 / 加 E2E 项 / 点新增项 onClick 触发；证据见 main `docs/quality/native-menu-2026-12-28.md`。
- 未做 OO 0.22.4 真实右键菜单 E2E；OO 端为 bootstrap VM 验证。

## 已知限制

- 原生菜单 CSS（背景/圆角/字体/复选框）不可主题化；v2 不提供自绘菜单。
- `kind` 是 menu_id 启发式；依赖客户端内部 menuclick namespace，属 Experimental。
- 旧 alpha.7 可直接覆盖安装；未修改 v1 兼容语义。

## 资产

- `extrancm-openorheus-0.2.0-alpha.8.zip` — 136,699 B / 41 files / sha256 `4946c5f2327967fdd61fb933f51ec74ce9dcafaa432be062587abaf75ec96536`
- `extrancm-openorheus-0.2.0-alpha.8.zip.sha256`
- `extrancm-openorheus-0.2.0-alpha.8.manifest.json`

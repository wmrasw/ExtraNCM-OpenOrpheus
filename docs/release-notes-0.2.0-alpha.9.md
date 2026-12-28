# ExtraNCM OpenOrpheus 0.2.0-alpha.9（2026-12-28）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.9

接续 0.2.0-alpha.8；推荐搭配 main **1.1.33** 使用。

## 变更

- `ctx.menu.onClick(info)` 的第二个字段更正为 `appMode`（1.1.33 实测：歌曲=0、托盘=2；原 alpha.8 名为 hotkey）。
- `plugin/native-menu-v2.js` 在模块加载时提前安装 `channel.call` 透传 wrapper（早于 v1 theme wrapper），确保 v1 theme 的颜色处理先执行、`ctx.menu` 的修改后应用；同时保留无 handler 时原样透传。
- 同步 main 1.1.33 的文档/边界：OO 0.22.4 MenuPanel 不消费 image_color，`iconColor`/`setIconColor` 在 OO 无可视效果；text/icon path/hide/add/onClick 生效；md3e-glass 自绘主题接管菜单时 ctx.menu 不参与。
- 无新增权限；v2 兼容基线仍为 1.1.25。

## 验证

- adapter **99 pass** / main **308 pass**；`npm run check` / `check:links`。
- OO bootstrap VM：ctx.menu onOpen/hide/add/update/iconColor/onClick/unload。
- OO 0.22.4 真机（alpha.8 同代码核心）：真实歌曲菜单 hide 下载 / 加 E2E项 / 点击 onClick 通过；托盘菜单 appMode2、kind tray，hide 随机播放 + 加 托盘E2E项，点击 onClick 通过（真实 menu-surface DOM）。alpha.9 修正的 appMode 字段与 early hook 顺序经 VM 与 main 官方 3.1.44 真机验证。
- main 官方 3.1.44：`material-u-theme-ncmv3` 1.0.8 共存顺序修复；md3e-glass 1.0.12 自绘接管（ctx.menu 不参与，不双开）。

## 资产

- `extrancm-openorheus-0.2.0-alpha.9.zip` — 136,940 B / 41 files / sha256 `0191fc614b7a05d170aa0ca8da7f9ae418731e3d57dd2deae28ecb630b34a444`
- `extrancm-openorheus-0.2.0-alpha.9.zip.sha256`
- `extrancm-openorheus-0.2.0-alpha.9.manifest.json`

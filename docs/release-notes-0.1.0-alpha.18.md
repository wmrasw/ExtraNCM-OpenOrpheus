# ExtraNCM OpenOrpheus 0.1.0-alpha.18（2026-12-27）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.18

## 修复

- **空 v1 插件目录不再阻断注入**：全新安装、尚未装入任何 `.plugin` 时，`readBootstrap` 不再抛 `no valid BetterNCM v1 .plugin`。空列表仍运行空 bootstrap，写出 `pluginCount:0 / loadedPluginsAfter:[] / runtimeErrors:[]` 的 alpha-results，页面正常标记注入。启用兼容层就注入框架，不需要先安装插件。
- **OO 配置页「打开管理器」**：host 已退出且 ExtraNCM 是便携版/非默认路径时，现在会从 `manager-link.json` 的 `managerRoot / managerHostExe / mainEntry` 向上寻找 `ExtraNCM.exe` 并自动以 `--manager` 启动；标准安装路径仍作为回退。失败文案改为可操作提示。
- **管理器热键 fallback**：只启动 Open Orpheus（ExtraNCM host 未运行）时，由 Electron `globalShortcut` 接管 `app.managerHotkey`，按下可拉起 ExtraNCM 管理器；host 可达后回写配置并交还热键，host 消失后自动重新接管。

## 验证

- adapter `npm test` 47 pass；`npm run check` / `check:links` 通过。
- 实机 OO 0.22.4：临时清空 v1 plugins（0 个）→ `plugin inputs count0` → `inject start` → `injection resolved` → `multi summary pluginCount0`；恢复 5 个插件后 loaded5。
- 热键 fallback 本地 OO-only 验证；`openExtraNcmManager` 便携路径提示回归测试通过。

## 资产

- `extrancm-openorheus-0.1.0-alpha.18.zip` — 76,511 B / 23 files / sha256 `f88370cf5745ab816b8dc7e0194d0eff8292e549091a1f372ddcc6a3092f0e21`
- `extrancm-openorheus-0.1.0-alpha.18.zip.sha256`
- `extrancm-openorheus-0.1.0-alpha.18.manifest.json`

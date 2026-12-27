# ExtraNCM OpenOrpheus 0.1.0-alpha.18 候选（2026-12-27，未发布）

- 管理器热键 fallback：OO-only 启动（ExtraNCM host 未运行）时用 Electron globalShortcut 接管 app.managerHotkey；host 可达后回写配置交接；host 消失后重新接管。
- 修复空 v1 插件目录不注入：`readBootstrap` 不再因 `no valid BetterNCM v1 .plugin` throw；空列表仍运行空 bootstrap，写出 `pluginCount:0 / loadedPluginsAfter:[] / runtimeErrors:[]` 的 alpha-results。
- 「打开管理器」按钮在 host 未运行时：从 manager-link 的 managerRoot/managerHostExe/mainEntry 上溯查找 ExtraNCM.exe（便携/非默认路径也能启动）；失败文案改为可操作提示。
- 测试：adapter 47 pass；npm run check / check:links 通过。
- 实机：临时清空 v1 plugins（0 个）→ plugin inputs count0 → inject start → injection resolved → multi summary pluginCount0；恢复5插件后 loaded5。
- zip：`dist/extrancm-openorheus-0.1.0-alpha.18.zip` — 76,511 B / 23 files / sha256 `f88370cf8408580b3929aaed6875da5c8eccbfe0f8c264656cd9c5a5f71ee582`。

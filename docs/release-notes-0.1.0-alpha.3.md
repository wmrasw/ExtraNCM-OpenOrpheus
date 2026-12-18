# 0.1.0-alpha.3 — 2026-12-19

首个 **Open Orpheus 原生配置页 MVP**（只读）。在 Plugin Manager 的 ExtraNCM OpenOrpheus「插件详情与配置 → 配置」里，不再是「此插件暂无配置项」。

## 新增

- `metadata.json` 声明 `configuration: configuration/index.mjs` 与 `realms.plugin-manager: plugin-manager.cjs`；
- `plugin/plugin-manager.cjs`：plugin-manager preload realm 通过 `runtime.mainWorld.mount("extrancmOpenOrpheus", { getStatus, runAction })` 发布只读状态 API；
- `plugin/assets/configuration/index.mjs` + `config.css`：原生配置页（浏览器 ESM，不依赖 Node/Electron）；
  - 状态卡：环境守卫 / 客户端 payload / 已加载插件数 / 待处理问题；
  - 插件列表（名称、版本、slug、加载/失败状态、错误摘要）；
  - 用户插件文件列表、用户插件目录/适配器目录/日志路径；
  - 手动刷新、每 5 秒自动刷新；打开插件目录、打开日志位置；
  - 只读；BetterNCM 插件自身配置仍在客户端内的 BNM 浮窗中。
- `plugin/main.mjs`：注册 `extrancm-openorpleus:config-status` / `extrancm-openorpleus:config-action` IPC（activate 注册，deactivate 移除）；
- `plugin/config-status.mjs`：把 `alpha-results.json` / `alpha-guard.json` / 插件文件列表规整成配置页视图模型，并补单测 `test/config-status.test.mjs`；
- `scripts/pack.mjs`：zip 纳入新运行时文件与 `assets/configuration/*`（15 个文件）。

## 验证

- alpha.3 zip 覆盖安装（Expand-Archive -Force）→ installed metadata `0.1.0-alpha.3`；六插件 loaded 6，runtimeErrors []；
- 真实入口：托盘菜单 → 管理 Open Orpheus → 插件管理器 → ExtraNCM OpenOrpheus 图标 → 插件详情与配置 → 配置：页面挂载，显示 6/6 已加载、0 待处理问题、六插件行与路径；
- 刷新按钮使更新时间推进；5 秒轮询持续推进；
- 「打开插件目录」→ 资源管理器打开 `<data>\extrancm-openorheus\plugins`；「打开日志位置」→ 打开适配器日志所在目录；UI 均回报已打开；
- 关闭对话框后 `.xno-root` / `[role=dialog]` 数量回到 0；重新打开可正常重挂载；
- `npm run check`（17 files, 0 failed）、`npm test`（9 pass）、`npm run pack:alpha`（15 files，50,637 bytes，sha256 `9df359ce62903c77aebe5e11a622d639161ebddfe1cd7dacb5c4eb0cb2af4b39`）。

## 已知问题

- 配置页是只读 MVP：不能从页面启用/停用插件、写入配置或安装插件；
- 修改用户插件文件后仍要完整重启 Open Orpheus；
- 沿用 alpha.2 的其余已知边界：RNP 1057px 裁切、TinyNCM 旧 skin.ls.css 404、RNP × AppleNowPlaying 插件冲突、安装/更新需重启、Open Orpheus 原生 configuration 只是只读状态入口。

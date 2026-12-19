# 原生配置页优化实机证据（0.1.0-alpha.7，2026-12-19）

环境：Open Orpheus 0.22.3 / Electron 45.7.0 / client 3.1.44.205670 / Windows x64；六插件 loaded 6。

## 入口

管理 Open Orpheus → 插件管理器 → ExtraNCM OpenOrpheus 图标 → 插件详情与配置 → 配置。

本机验证时通过适配器 activate 中的**临时** `runtime.registry.load('@main/windows/manage')` 钩子打开 Manage 窗口（未进仓库）；打开插件管理器后点 ExtraNCM OpenOrpheus 图标，进入「插件详情与配置」。

## 页面结果

- 已移除：`OPEN ORPHEUS · 兼容层`、`BetterNCM 插件自身的配置仍在客户端内的 BNM 浮窗中。`、`这是只读状态页（MVP）。修改用户插件文件后，一般需要完整退出并重启 Open Orpheus 才会重新发现。`
- 保留：`ExtraNCM 兼容层`、`适配器运行状态与插件概览。`、`v0.1.0-alpha.7`。
- 按钮：`刷新状态`、`打开管理器`、`打开插件目录`、`打开日志位置`。
- 截图（gitignored）：`runtime-test-artifacts/config-page-alpha7.png`（实际见主仓 `runtime/screenshots/config-page-alpha7.png`）。

## 打开管理器

- 管理器启动后写到 `...\plugins\com.wmrasw.extrancm-openorpheus\manager-link.json`：schemaVersion=1、managerRoot、runtimeFile、managerHostExe、nodeExe、mainEntry、managerVersion、updatedAt。
- 适配器安装覆盖 alpha.6 → alpha.7 后 `preserved` 含 `manager-link.json`；安装/更新后 updatedAt 刷新。
- 在真实配置页点击 `[data-xno-action=open-manager]`：按钮先禁用再恢复，`[data-xno-updated]` 文本变为 `已打开 ExtraNCM 管理器`。
- 同次点击后 GetForegroundWindow 是 ExtraNCM 管理器窗口；alpha.log 增加 `open-manager {"ok":true,"via":"host","focused":true}`。
- 缺少 hint 且无 runtime 候选时，单元测试确认返回「可能尚未安装」提示；runtime 候选仅有限预算（1200ms / 30 entries）。

## 打包与清理

- 首打包只有 16 files 时实机启动报 `Cannot find module ...extra-ncm-link.mjs`，control 不可达；把 `extra-ncm-link.mjs` 加入 `scripts/pack.mjs` 的 `RUNTIME_FILES` 后重打包为 17 files / 60,456 B / sha256 ff159e62…。
- 重装 clean zip 并重启后：adapter=0.1.0-alpha.7，host controlled，control available=true，injection loaded=6；确认测试钩子不在安装的 main.mjs 中。

## 门禁

- adapter：`npm test` 13 pass；`npm run check`、`npm run check:links` 通过。
- 主仓：`npm test` 236 pass；`npm run check` 通过。
- 新增 `test/extra-ncm-link.test.mjs`（3 tests）；主仓 `open-orpheus-adapter.test.mjs` 新增 manager-link 写/保留测试。

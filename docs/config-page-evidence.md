# 原生配置页 MVP 实机证据（0.1.0-alpha.3，2026-12-19）

环境：Open Orpheus 0.22.3 / Electron 45.7.0 / client 3.1.44.205670 / Windows x64；六个 in-scope 插件 loaded 6，runtimeErrors []。

## 载体

- metadata：`configuration: configuration/index.mjs`；`realms.plugin-manager: plugin-manager.cjs`；
- plugin-manager realm：`runtime.mainWorld.mount("extrancmOpenOrpheus", ...)`；配置页通过 `window.__ooBridge.request("extrancmOpenOrpheus.getStatus", [])` / `.runAction` 调用；
- main realm：`ipcMain.handle("extrancm-openorpleus:config-status")` / `...:config-action`，activate 注册、deactivate 移除（日志出现 `config bridge registered`）；
- 数据来源：`alpha-results.json`、`alpha-guard.json`、用户插件目录 `.plugin` 文件列表、main 进程的 `active/injected/activatedAt`。

## 入口与内容

1. 托盘菜单「管理 Open Orpheus」→ 插件管理器 → ExtraNCM OpenOrpheus 图标 → 插件详情与配置 → 配置；
2. 页面实际文本（alpha.3 zip 安装后）：

```
ExtraNCM 兼容层 — v0.1.0-alpha.3
环境守卫 通过 · 0.22.3 · Electron 45.7.0
客户端 payload 3.1.44.205670 · 当前页面已注入
已加载插件 6 / 6 · 2026-12-19 00:36:05
待处理问题 0 · 无 runtime / source 错误
✓ 上次注入没有 runtimeErrors / sourceErrors。
插件 6 已加载 / 6 个：BGEnhanced、Material You、TinyNCM、AdvancedPlayBar、日推本地记录30天、NCMCommentFilter
用户插件目录 · 6 个 .plugin 文件
```

截图（本机 gitignored 证据）：`runtime-test-artifacts/config-page-alpha3-top.png`、`config-page-alpha3-bottom.png`。

## 交互

- 点「刷新状态」后 `更新于` 时间推进；每 5 秒自动轮询亦推进；
- 点「打开插件目录」→ 资源管理器打开 `C:\Users\su\AppData\Roaming\open-orpheus\extrancm-openorheus\plugins`；UI note = `已打开插件目录`；
- 点「打开日志位置」→ 资源管理器打开 `...\plugins\com.wmrasw.extrancm-openorpheus`（日志所在目录）；UI note = `已打开日志位置`；
- 关闭对话框后 `.xno-root` 与 `[role=dialog]` 数量为 0（cleanup 已跑）；重新打开成功重挂载；
- 配置页 stylesheet 通过 `assets://plugins/com.wmrasw.extrancm-openorpheus/configuration/config.css?t=...` 加载；`.xno-stats` computed grid 为 196px x2（400px 内容宽度）。

## 门禁

- `npm run check`：checked 17 files, failed 0；
- `npm test`：9 pass, 0 fail；
- `npm run pack:alpha`：15 files，50,637 bytes，sha256 `9df359ce62903c77aebe5e11a622d639161ebddfe1cd7dacb5c4eb0cb2af4b39`；
- zip 解包覆盖后 installed metadata = 0.1.0-alpha.3；`metadata.json` 含 configuration + plugin-manager realm。

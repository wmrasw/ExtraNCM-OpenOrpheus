# 0.1.0-alpha.5 — 2026-12-19

新增 **open-config 控制动作**：主管理器 Open Orpheus 模式的「配置」页接回原 `configView`，点击「配置」会在 Open Orpheus 客户端内打开该插件的 onConfig 配置宿主。

## 新增

- `plugin/control-server.mjs`：health `capabilities` 新增 `pluginConfig:true`；新路由 `POST /v1/actions/open-config {slug}`（slug valid 校验、16 KiB body 上限）。
- `plugin/main.mjs`：`controlOpenConfig(slug)` 校验 slug 在最近 `alpha-results.pluginResults` 中，调用页面 `window.__bnmCompat.configHost.open(slug)`，返回 `{slug, opened, snapshot}`；成功时 show/focus Open Orpheus 主窗口。
- 复用 alpha.3 已有的页内兼容层配置宿主（onConfig），不新增第二套配置 UI、不往 Open Orpheus 原生配置页搬功能。

## 主管理器（NextNCM）联动

- 兼容 snapshot 的插件记录 `hasConfigPage` 来自 adapter results 的 `onConfigDeclared`；当前六个插件全为 true。
- `config` 页面不再是 OO 占位：原配置列表显示 6 个插件（`配置方式: 客户端内窗口`）、顶部搜索可过滤、点「配置」→ `POST /api/open-orpheus/action {action:"open-config",slug}`；详情 Drawer 的「打开配置」同样可用。
- `host.capabilities.pluginConfig` 随 live health 为 true；`pluginInstall` 也改为 true（本地安装/卸载已接）。
- 其他占位（市场、ExtraNCM 专属设置）暂不变。

## 验证（2026-12-19）

- 适配器 `npm test`：10 pass（control-server 补 open-config + pluginConfig 断言）。
- 源码 install-dev 后重启：`control server started {"port":65342,"pid":21088}`，health caps `{reload:true,pluginToggle:true,pluginConfig:true}`。
- 逐插件 `open-config` 实测（6/6）全部返回 `opened:true`、`status:"已加载 · 配置界面已挂载"`：configHtmlLen = 4069 / 75 / 2138 / 14244 / 1219 / 1023。
- 主管理器真机：配置页列出 6 项 + Alert；点 BGEnhanced「配置」→ action → Open Orpheus 窗口被聚焦并显示 BGEnhanced onConfig 配置界面。
- 截图/日志与详细响应见 [open-config-evidence.md](open-config-evidence.md)。

## 产物

- `dist/extrancm-openorheus-0.1.0-alpha.5.zip` + `.sha256` + `.manifest.json`（16 文件，54,434 B；sha256 `93259faca4e6b0eb3255e4b29d90a8010cb13e7f33ef4a2186104a6b3ebb8e79`）；
- Release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.5

## 安全边界 / 已知限制

- open-config 仍走既有 loopback + token 控制通道；slug 必须是最近结果中已知插件；只在已加载页面上操作已注入的 configHost。
- 配置编辑/保存仍由插件自己的 onConfig UI（localStorage）处理；管理器不直接读写 v1 配置数据，也未提供跨页自动保存。
- 市场、v2、完整 v1 hijack 规则仍未做。

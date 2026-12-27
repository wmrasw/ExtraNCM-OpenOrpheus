# Open Orpheus v2 config.page（2026-12-27，0.2.0-alpha.2 WIP）

- OO 管理器 v2 插件的自定义 `config.page` 已可打开：manifest `config.page` → v2 results 带 `configPage` + `configPageUrl`（capability loopback URL）→ OO overview / snapshot → 管理器 iframe。
- 主仓：`open-orpheus-host.mjs` v2 row 保留 `configPage` / 新增 `configPageUrl`；`hasConfig` 也考虑 config.page；snapshot 透传 `configPageUrl`。`ui/src/App.jsx` 在 OO 模式优先用 `selectedConfig.configPageUrl`，官方路径仍用同源 `/local/plugins/...`。`npm run build:ui` 已重建。
- adapter：`readV2Bootstrap` 用 per-load capability 组出 `configPageUrl`；plugin result 带出；asset route 设 `Content-Security-Policy`（与主仓 PLUGIN_PAGE_CSP 相同）、`access-control-allow-origin: *`、referrer-policy 与 OPTIONS，支持 HEAD（管理器 iframe HEAD 校验）。
- 安全：iframe sandbox 仍是 `allow-scripts allow-forms allow-modals`（没有 allow-same-origin）；页面来源为 loopback capability URL、CSP `connect-src 'none'`；管理器只接受来自当前 iframe 的 postMessage（沿用主仓既有实现）。

## 实机（OO 0.22.4 + 独立 manager host profile）

- fixture `config-page-probe`：`config:{page:'settings.html'}`，settings.html 使用 inline script（CSP `unsafe-inline` 放行）并处理 init / ready / save。
- 管理器 UI：插件列表 → 详情 → 打开配置；iframe 的 src 为
  `http://127.0.0.1:63712/v1/assets/263628f0907300d350e447fdaada0e0b/settings.html`，
  `sandbox="allow-scripts allow-forms allow-modals"`。截图显示「Config Page Probe」页面和「已收到 init」。
- 在 iframe 输入框输入 `hello config.page 123` → 点击「保存自定义配置」→ toast「配置已保存」。
  - OO app config `userdata/config.json` 的 `plugin.config-page-probe` = `{"message":"hello config.page 123","pageSave":true}`；
  - OO 主页面 `window.__configPageProbe.config` 经 `onConfigChange` 变为同一对象（changedAt 存在）。
- reload 管理器 → 重新打开配置页 → 输入框预填 `hello config.page 123`（init 带入已保存 config）。
- HEAD/GET 资源：200、`content-type:text/html`、主仓同款 CSP、`access-control-allow-origin:*`（跨源 iframe + HEAD 校验可用）。

## 测试

- adapter `npm test`：**75 pass**；main `npm test`：**285 pass**（含 configPageUrl 透传断言 + UI 静态接线断言）；main `npm run build:ui` 成功。
- 控制台残留：管理器看到的一次 502 是 `list-plugin-secrets` 对未声明 secrets 权限的 probe 的预期拒绝；不影响 config.page 的 init/save。

## 限制

- 与主仓一致：同时声明 config.schema 与 config.page 时 schema 优先。
- config.page 的地址不是同源 `/local/plugins`，而是 capability loopback URL；页面无 allow-same-origin，不能访问管理器 DOM。
- theme/colorScheme 固定 dark、locale 固定 zh-CN（同主仓）；
- config.page + secret 字段场景未另测（secret 字段归 schema 路径）。
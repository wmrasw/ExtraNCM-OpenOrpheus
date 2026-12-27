# Open Orpheus v2 config.schema 保存与热更新（2026-12-27，0.2.0-alpha.1）

- 同一个 OO 兼容层插件内：v2 `config.schema` 的 schema/默认值来自 M1；本轮接通 manager → host → adapter 控制通道 → 页面 `state.setConfig` → `onConfigChange`。

## 实现

- adapter `plugin/control-server.mjs` 新增 `POST /v1/actions/plugin-config`（token 保护；body slug/config）；capability 增 `pluginConfigSave`。
- adapter `plugin/main.mjs`：`controlSetV2PluginConfig(slug, config)`：确认 v2 slug → 调用页面 `window.__bnmCompatV2.setConfig` → 写 adapter app config `plugin.<slug>` / 更新 `alpha-results-v2.json` 的 config → 返回 `{ok,slug,config,loaded}`；未加载（disabled）时只持久化不触发 hook。
- adapter `plugin/bootstrap-v2.js`：v2 pluginResults 含 `config`、`configSchema` 等；`state.setConfig` 已会 merge、localStorage、onConfigChange、appConfigWrite。
- main `src/host/open-orpheus-host.mjs`：v2 overview row 暴露 `configSchema`/`config`/`hasConfig`；snapshot 带 config/configSchema；`runOpenOrpheusAction('set-plugin-config')` 转发到 adapter `/v1/actions/plugin-config`；capability 增 `pluginConfigSave`。
- main `src/main.mjs`：OO 模式且目标为 v2 的 `setPluginConfig` 改走上述 action；`/api/plugin-config` 路由 await。
- main `ui/src/App.jsx`：OO 模式仅对 v2 + configSchema 放开「保存配置」，v1 继续占位。

## 实机验证（本地 OO 0.22.4，5 v1 + theme-accent）

- 初始 config：`{"enabled":true,"accentColor":"#4263eb","backgroundColor":"#f3f5fa","buttonRadius":10,"playerStyle":"surface"}`。
- `POST /v1/actions/plugin-config {slug:'theme-accent',config:{enabled:true,accentColor:'#0f766e',...,buttonRadius:12}}` → 200 `{ok:true,result:{ok:true,slug:'theme-accent',config:{...},loaded:true}}`。
- `alpha-results-v2.json` 的 config 更新为 teal/#0f766e。
- 重启 OO 后重新注入：v2 results config 仍为 #0f766e / buttonRadius 12，截图确认强调色变 teal（theme-accent onConfigChange/持久化生效）。
- adapter `npm test`：**72 pass**（新增 v2 config control route 静态断言）；`npm run check` / `check:links` 通过。

## 仍未做

- v1/v2 主题冲突当时按 v2 优先落地；当前策略已改按启用顺序（见 [v2-theme-conflict-evidence.md](v2-theme-conflict-evidence.md)）。
- v2 config 的 secret 字段：manager 仍走 main /api/secrets；OO v2 ctx.secrets 尚未实现，故 OO 下 secret 字段应视为未支持。
- config.page / config.schema 的全控件的完整 UI E2E（本轮验证 theme-accent schema + 热更新 + manager-host HTTP E2E；浏览器 UI 点击 E2E 仍未跑，见 [v2-manager-e2e-evidence.md](v2-manager-e2e-evidence.md)）。

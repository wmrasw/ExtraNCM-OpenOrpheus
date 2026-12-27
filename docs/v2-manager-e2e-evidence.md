# Open Orpheus v2 真实 manager-host E2E（2026-12-27，0.2.0-alpha.1）

主仓 source host 用隔离 `LOCALAPPDATA` profile（`app.managerHostMode: open-orpheus`）启动；实际调用 manager host 的 HTTP API 走完 v2 安装→发现→配置→启停→卸载。

## 流程与结果

1. 初始 `GET /api/open-orpheus/snapshot`：5 个 v1 插件 loaded，`controlAvailable:true`。
2. `POST /api/open-orpheus/plugins/inspect-local-binary?filename=theme-accent-2.0.0.plugin`：200，返回 `apiVersion:2, manifestVersion:2, type:theme, slots:[theme], permissions:[]`。
3. `POST /api/open-orpheus/plugins/install-local-binary` → 安装成功（filePath 到 OO 用户插件目录）；`POST /api/open-orpheus/action {action:'reload'}` → 等待后 snapshot 出现 v2 row：`loaded:true, apiVersion:2, configSchema:true, slots:[theme], hasConfigPage:true, config:{...defaults}`；loaded = 5 v1 + theme-accent。
4. `POST /api/plugin-config {slug:'theme-accent', config:{accentColor:'#0f766e',buttonRadius:12,...}}`：200；snapshot 中 config 更新为 #0f766e；
5. `POST /api/open-orpheus/action {action:'set-plugin-enabled', enabled:false}` → 重载后 snapshot：`loaded:false, disabled:true`，loaded 总数回到 5；再 enable → loaded:true。
6. `POST /api/open-orpheus/plugins/uninstall {slug:'theme-accent', keepData:false}`：200，fileAction deleted，unpackedRemoved，cleanup unload true，removedKeys [config.betterncm.theme-accent]；随后 reload 后 adapter 回到 v1-only results，v2 results 清理。

## E2E 发现并修复的 bug

- 卸载后 adapter app config `plugin.theme-accent` 仍残留在 `%APPDATA%\open-orpheus\userdata\config.json`（页面 localStorage 的 config.betterncm 已清）。
- 修复：`controlUninstallPlugin` 的 v2 分支在 `keepData:false` 时对 `getAppConfigStore().write('plugin.'+slug, undefined)`（JSON 序列化会省略该 key）。
- 复测：先 `/v1/actions/plugin-config` 写入 → app config 有 `plugin.theme-accent` → uninstall → app config 该 key 消失；log `appConfigCleared:true`。

## 备注

- 这是 manager host HTTP API E2E，不是浏览器里实际点击 UI；
- host 无 manager/client 时会在 manager stale 后自动退出，E2E 需在窗口内完成（本次成功完成至 reload 后结果检查）；
- 测试后已移除 fixture、清理临时 profile 并重启 OO，恢复原 5 个 v1 插件。

# 0.1.0-alpha.6 — 2026-12-19

新增 **restart 控制动作**：主管理器 Open Orpheus 模式不再占位——详情里 `requireRestart` 插件的「重启客户端」会确认后让 Open Orpheus 通过 `app.relaunch()` 重启，并等待兼容层重新注入。

## 新增

- `plugin/control-server.mjs`：health `capabilities` 增加 `restart:true`；新路由 `POST /v1/actions/restart`。
- `plugin/main.mjs`：`controlRestartApp` 返回 `{restarting:true,pid}` 后 350ms 停 control bridge、`app.relaunch()`、`app.exit(0)`；保留原启动参数（实测 `--remote-debugging-port=9222` 重启后仍可访问）。
- 主管理器：provider 的 `CAPABILITIES.restart` 从 live health 读取（旧版仍为 false）；`runOpenOrpheusAction` allowlist 增加 `restart`。
- 主管理器 UI：详情「重启客户端」→ 确认 Modal「重启 Open Orpheus？」→ `POST /api/open-orpheus/action {action:"restart"}` → toast → 0.8/1.8/3.5/6/10/16/24/35s 刷新快照，直到新 control 注入并 loaded 6。capability 缺失时提示先去 Orpheus 页更新兼容层。

## 验证（2026-12-19）

- 适配器 `npm test`：10 pass；主仓库 `npm test`：227 pass、`npm run check`：158 文件 0 失败。
- 通过主管理器 Orpheus 页安装 alpha.6 后 health capability `restart:true`；重启后 `loaded 6 / error 0`。
- API：`POST /api/open-orpheus/action {action:"restart"}` → `{restarting:true,pid:27428}`；约 1s 内 control 断开 → 新 PID 30620、startedAt `2026-12-19T10:52:46.910Z`、injected:true、loaded 6、error 0。
- UI：日推本地记录30天（requireRestart）→ 重启客户端 → 确认「重启 Open Orpheus？」→ PID 30620→28332、startedAt `2026-12-19T10:53:30.818Z`；刷新后顶部「已注入」6/6，详情「已加载」。
- CDP 9222 在重启后仍返回 200；详见 [restart-evidence.md](restart-evidence.md)。

## 产物

- `dist/extrancm-openorheus-0.1.0-alpha.6.zip` + `.sha256` + `.manifest.json`（16 文件，54,624 B；sha256 `02e29e0d0fec8519d0ba832b5c16442a2f5bf52a7af221c16aa25a4d87846fb9`）；
- Release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.6

## 边界 / 已知限制

- restart 仅重载 Open Orpheus 进程，不修改 Open Orpheus 数据库；插件/配置仍需在 Open Orpheus 内启用。
- 兼容层安装/更新/卸载仍由主管理器 Orpheus 页发起；安装 zip 后仍须重启 Open Orpheus 才加载新 adapter 代码。
- alpha 仍不包含：配置编辑保存、市场集成到 Open Orpheus 原生页、v2、完整 v1 hijack 规则。

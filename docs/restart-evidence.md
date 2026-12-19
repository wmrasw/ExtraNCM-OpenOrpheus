# restart 动作验证（0.1.0-alpha.6，2026-12-19）

环境：Open Orpheus 0.22.3，六插件 loaded 6；主管理器本地 host 通过 `/api/open-orpheus/*` 鉴权调用。

## 通过 Orpheus 页安装 alpha.6

- `POST /api/open-orpheus/adapter/inspect-local-binary?filename=extrancm-openorheus-0.1.0-alpha.6.zip` → `{version:"0.1.0-alpha.6", currentVersion:"0.1.0-alpha.5", isUpdate:true}`。
- `POST .../install-local-binary` → `{version:"0.1.0-alpha.6", previousVersion:"0.1.0-alpha.5", preserved:8, restartRequired:true}`。
- 安装后旧进程仍在运行：overview `version:0.1.0-alpha.6`, `control:true`, `host.capabilities.restart:false`（旧 alpha.5 health）；重启 Open Orpheus 后 `version:0.1.0-alpha.6`, `control:true`, `injected:true`, `loaded:6`, `errors:0`, `restart:true`, PID 27428。

## API 重启

- 请求：`POST /api/open-orpheus/action` body `{"action":"restart"}`。
- 响应：`{"ok":true,"result":{"ok":true,"action":"restart","result":{"restarting":true,"pid":27428}}}`。
- 轮询 `GET /api/open-orpheus/overview`：约 1s 时 `control:false`（旧 control 已下线），随后 `control:true`, `pid:30620`, `startedAt:"2026-12-19T10:52:46.910Z"`, `injected:true`, `loaded:6`, `error:0`, `restart:true`。
- 重启后 `http://127.0.0.1:9222/json/version` 仍返回 200，确认 `app.relaunch()` 保留调试端口参数。

## 真实 UI 流程

- Open Orpheus 模式 → 插件列表 → 日推本地记录30天（`requireRestart:true`）→ 详情 → 点「重启客户端」。
- 确认框标题为「重启 Open Orpheus？」，说明「会重启 Open Orpheus 并等待兼容层重新注入；期间连接会短暂断开，未保存的播放状态可能会丢失。」。
- 点确定后，旧 PID 30620 → 新 PID 28332、startedAt `2026-12-19T10:53:30.818Z`、loaded 6、injected:true；调度刷新完成后顶部显示「已注入」6/6，详情「运行状态 已加载」。
- 提示：`已请求重启 Open Orpheus，等待重新注入…`。

## 回归

- adapter `npm test`：10 pass；main `npm test`：227 pass；`npm run check`：158 files 0 failed。
- 旧 alpha.5（无 restart capability）点击会先提示更新兼容层，不触发无效请求。

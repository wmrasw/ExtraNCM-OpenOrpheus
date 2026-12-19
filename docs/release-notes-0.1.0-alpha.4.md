# 0.1.0-alpha.4 — 2026-12-19

首个 **受 token 保护的 live control channel** 与基础写操作切片：主管理器可以读取 Open Orpheus 实时状态、重载主页面、启用/停用 v1 插件。配置编辑/安装/市场仍不支持。

## 新增

- `plugin/control-server.mjs`：仅监听 `127.0.0.1` 的临时端口 HTTP 控制通道；
  - 随机 24 字节 token（48 hex），写入 `control.json`（权限位 0600）；不进入 API 响应；
  - 请求必须带 `x-open-orpheus-control` header（timing-safe 比较）且 Host 为 loopback；
  - `GET /v1/health` → 适配器版本、pid、startedAt、capabilities、实时 `{active, injected, tickCount, activatedAt, mainPageUrl, mainPageLoading}`；
  - `POST /v1/actions/reload` → 重载 Open Orpheus 主页面；
  - `POST /v1/actions/plugin-enabled` `{slug, enabled}` → 经页面 `window.__bnmCompat` 切换 v1 插件启停并重载主页面；
  - 16 KiB body 上限、allowlist action/slug 校验、无 CORS；
- `plugin/main.mjs`：activate 时在 guard 后启动 control server；deactivate 时停止并删除 descriptor；新增 `controlReloadMain` / `controlSetPluginEnabled`。
- `scripts/pack.mjs` 纳入 `control-server.mjs`。

## 主仓库管理器联动（NextNCM）

- `GET /api/open-orpheus/overview` 现在以适配器 live control 为可选增强：`host.mode = "controlled"`, `control.state`, `plugins[].disabled`, `injection.disabled`；control 不可达时自动回退到 snapshot 的 read-only 视图与能力；
- 新增 token 鉴权 `POST /api/open-orpheus/action`：`{action:"reload"}` / `{action:"set-plugin-enabled", slug, enabled}`；
- 主管理器「Open Orpheus 宿主」视图：控制在线时显示「基础控制（实验）」、重载按钮、逐插件 启用/禁用；离线时保持只读提示与能力标签；
- 见 NextNCM 主仓 open-orpheus-host 文档与提交（多宿主第二阶段）。

## 验证（2026-12-19）

- 适配器 `node --test test/control-server.test.mjs`：1 pass（401/health/reload/toggle/校验/descriptor 清理）；
- alpha.4 源码 install-dev 后重启：`control server started {"port":49662,"pid":37552}`，`control.json` 存在，token length 48；
- 主管理器 provider 读取 live：`host.mode: controlled`，`pluginToggle:true` / `reload:true`，`control.state.injected:true`，6 插件；
- `reload` action → 5 秒后 `tickCount:1`、loaded 6、error 0、injection at 更新；
- 禁用 `ncm-comment-filter` → loaded 5 + `disabled:["ncm-comment-filter"]` + row disabled；再启用 → loaded 6 + disabled []；两次都自动 reload 并回到 injected:true；
- `npm run check`：19 files, 0 failed。

## 产物

- `dist/extrancm-openorheus-0.1.0-alpha.4.zip` + `.sha256` + `.manifest.json`（16 文件，54,098 B；sha256 `1127c078647b063099f1cb263b6f8abe52ddecb133ff07d7f0c7db2df14f8568`）；
- Release：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.4

## 安全边界 / 已知限制

- control 仅 loopback + token；token 落盘于 `control.json`，同用户进程可读——与主仓库 host token 同级本地信任；
- 仅支持 reload / pluginToggle 两项写操作；配置编辑、安装/卸载、市场、v2 仍不支持；
- 若控制通道不可达，主管理器会回退到 snapshot 的只读概览（不显示写按钮）；
- 沿用 alpha.3 的已知边界（RNP 1057px、TinyNCM 404、RNP×Apple conflict 等）。

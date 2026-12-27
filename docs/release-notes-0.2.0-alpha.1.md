# ExtraNCM OpenOrpheus 0.2.0-alpha.1（2026-12-27）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.1

**首个 Open Orpheus v2 兼容预览。** 仍然是同一个 OO 插件 `com.wmrasw.extrancm-openorpheus`；v1 loader 与 v1 插件行为保持原样。

## v2

- v2 源码进入既有 OO 插件：manifest_version:2 校验、独立 v2 bootstrap / results、v2 toggle/uninstall/config 状态、manager 的 v2 row / 本地 v2 .plugin 安装。
- `ctx.theme`、config.schema 保存与 onConfigChange 热更新、v1/v2 主题槽位冲突（v2 优先，自动停用已加载 v1 theme）。
- `ctx.events`（song-changed / playback-state / progress）与 `ctx.ncm`。
- 权限 host 服务（per-load capability ticket）：`files` → `ctx.fs` + pickFile、`net.fetch` → `ctx.http.fetch`、`local.net` → `ctx.local.fetch`、`secrets` → `ctx.secrets`；config.schema 的 secret 字段走 adapter 的 secrets 存储。
- `ctx.pages`（current / onChange / region / watchRegion / mount / back）与 `ctx.layers`；player-content 与 takeover 隔离。
- v2 卸载 keepData:false 会清 app config、plugin-data、secrets 命名空间。

## 验证

- adapter `npm test`：**72 pass**；main `npm test`：**285 pass**；`check` / `check:links` 通过。
- 实机 OO 0.22.4：5 v1 loaded baseline；v2 hello-v2 / theme-accent / perm-probe / pages-probe 均验证。
- 真实 manager host HTTP E2E + 管理器 UI 点击 E2E：本地安装 modal → v2 row → config schema + secret 保存 → 禁用/启用 → 详情 → 卸载清理。
- v2 pages 的 vinyl 打开 / `back()` 成功 / takeover 隔离已实机补测。

## 已知限制

- 其余权限（helper.overlay / audio.fft / process.spawn / market.sources / client.launch / client.hijack）仍 blocked。
- `config.page` 未接；`ctx.fs.pickFile` 的系统对话框未实机验证；`ctx.fs.writeFile` 经 base64 bridge（非流式）。
- 启用 v1 RefinedNowPlayingNext 时它会自绘播放页（原生 page:vinylPage 保持 closed），此时 `ctx.pages.current()` 仍为 main；fallback 页未实机验证。
- v2 config 的 secret 字段需插件声明 `secrets` 权限；capability 是 host 侧检查，不是沙箱。

## 资产

- `extrancm-openorheus-0.2.0-alpha.1.zip` — 120,557 B / 36 files / sha256 `5e6ef3ccca41aff214f8093bec340b84c4160f47bcf9fe22efbbfa64bb53938f`
- `extrancm-openorheus-0.2.0-alpha.1.zip.sha256`
- `extrancm-openorheus-0.2.0-alpha.1.manifest.json`

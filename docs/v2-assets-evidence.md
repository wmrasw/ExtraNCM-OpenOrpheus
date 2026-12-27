# Open Orpheus v2 ctx.assets.url（2026-12-27，0.2.0-alpha.2 WIP）

- 主仓 v2 `ctx.assets.url(file)` 的 OO 实现：同步返回 **capability-scoped loopback URL**：
  `http://127.0.0.1:<controlPort>/v1/assets/<capability>/<percent-encoded path>`
- `readV2Bootstrap` 的 input 新增 `assetBaseUrl`；每个 plugin 的 per-load capability 同时映射到 `pluginPath`（`v2CapabilityRoots`）。
- `plugin/v2-assets.mjs`：`resolvePluginAsset(root, rel)` 只允许 plugin package 内文件（拒绝 `..`、盘符、绝对路径、目录；64 MB 上限），`mimeForAsset` 覆盖图片/文本/字体/音视频。
- `control-server.mjs` 新增 GET/HEAD `/v1/assets/<32-hex-cap>/<path>`（host 校验仍生效，无需 manager control header；capability 本身就是票据），capability 增 `pluginAssets`；main host overview 同时透传 `pluginAssets`。
- bootstrap `ctx.assets.url(file)`：剥离前导 `/`、统一 `\`→`/`、按路径段 URI 编码；空 file 返回空串；无 control 时返回空串。无 permission 要求。

## 实机（OO 0.22.4 + assets-probe）

- plugin 内 `sample.png`（256×256），`ctx.assets.url('sample.png')` →
  `http://127.0.0.1:53423/v1/assets/<cap>/sample.png`，创建 `<img src=url>` 后 `naturalWidth=256`、loaded=true。
- `/v1/health.capabilities.pluginAssets = true`。
- 越界 `%2e%2e%2fmanifest.json` → 500 `asset path not allowed`（未泄露 manifest）；未知 capability → 500 `v2 插件资源票据无效`。
- 自动测试：`test/v2-assets.test.mjs` 3 条（resolver/path/mime；VM URL；control route）；adapter **75 pass**；main 285 pass。
- 清场后恢复 v1-only loaded5，无 v2 results。

## 限制

- URL 前缀与主仓 `/local/plugins/<slug>/` 不同；实际为 loopback host + capability 路径。
- 未验证 `fetch(ctx.assets.url(...))`（OO 页面 CSP connect-src 受限；`<img>` 已实测加载）。资源适合 `<img>` / CSS / 媒体标签。
- 不做目录列表；单文件 64 MB 上限；没设长缓存。
- 当前只是下一版 WIP，尚未 bump/发版。
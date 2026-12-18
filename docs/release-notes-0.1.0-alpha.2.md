# 0.1.0-alpha.2 — 2026-12-19

Alpha hotfix for the MaterialYou color-extraction issue. Scope and install flow are unchanged from 0.1.0-alpha.1 (see [install.md](install.md)).

## 修复

- MaterialYouTheme 1.0.4 的 `getImageData` SecurityError：原因不是插件逻辑 bug，而是宿主安全策略差异——旧 BetterNCM/chromatic 注入链在 CEF 启动参数里加了 `disable-web-security`，而 Open Orpheus 保持 Electron 默认 `webSecurity:true`，`orpheus://cache/?https://…music.126.net/…` 对页面是跨源，canvas 被 taint。
- 兼容层现在把 MaterialYou 的 5 个封面选择器从 `orpheus://cache/…` 解包为 `https://…music.126.net/…`，加载前设 `crossOrigin=anonymous`（该 CDN 返回 `Access-Control-Allow-Origin: *`）；插件求值前 await 初始封面，MutationObserver 与 `img.src`/`setAttribute` patch 处理换歌后的动态封面；CORS 加载失败会回退原 `orpheus://cache` src。未全局关闭 web security。

## 验证

- 用 alpha.2 zip 覆盖安装（`Expand-Archive -Force`），installed metadata 为 0.1.0-alpha.2；六个 in-scope 插件 `loadedPluginsAfter` = 6，`sourceErrors:[]`，`runtimeErrors:[]`，`coverCors` = `{candidates:10, rewritten:1, crossOriginSet:2, loaded:1, errors:[]}`。
- 3 插件集（含 MaterialYouTheme）验证：`mdCoverDominantColor` 有值、`#md-token-override` 存在，点击下一首后仍无 error。

## 产物

- `dist/extrancm-openorheus-0.1.0-alpha.2.zip` + `.sha256` + `.manifest.json`（由 `npm run pack:alpha` 生成；本次 sha256 `ec01ef695ca1bd86ea4cf986217d411d3af218cea2985ac9809b30f251aa10b0`，重建会因 zip 时间戳改变，以 `.sha256` 为准）。

## 已知问题（沿用 alpha.1）

- RNP 1057px 宽度裁切（150% DPI 下 CSS 视口宽度低于 RNP 1200 断点）；
- TinyNCM 旧 `skin.ls.css` 404（插件侧）；RNP × AppleNowPlaying 冲突（插件侧，manifest 未声明）；
- Open Orpheus 原生插件详情暂无 configuration 入口（BNM 配置在浮窗）；安装/更新后需完整重启。

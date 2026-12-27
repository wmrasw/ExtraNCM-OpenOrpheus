# ExtraNCM OpenOrpheus 0.2.0-alpha.2（2026-12-27）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.2

接续 0.2.0-alpha.1。仍是同一个 OO 插件 `com.wmrasw.extrancm-openorpheus`；需要配套 main **1.1.23** 的 config.page / pluginAssets / theme 冲突显示。

## 新增

- `ctx.assets.url(file)`：capability loopback 资源 URL（`/v1/assets/<capability>/<path>`）；只允许插件包内文件、拒绝越界/绝对路径、64MB 上限、MIME；asset route 带插件 CSP、CORS、HEAD/OPTIONS。main overview 透传 `pluginAssets`。
- `config.page`：v2 results 带 `configPageUrl`；OO 管理器在 capability sandbox iframe 加载自定义配置页（无 allow-same-origin、connect-src none）；init / ready / save → OO config + `onConfigChange`；reload 后 init 回填已保存 config。schema 与 page 同时声明时按主仓约定 schema 优先。

## 变更

- **主题槽位冲突改为「停用旧插件、启用新插件」**：显式启用记录 `bnm-compat.themeEnableOrder`，最近启用者胜出；无记录时按 name → slug 字典序兜底。落选 v2 theme 持久 disabled 并写 `conflictWinner`；main overview 的 `injection.disabled` 也纳入 v2 `state:'disabled'`。
- **清掉插件特判旧账**：移除 RNP 专属 cover selector、默认 `rnpDispatchHook` / `onProcessLyrics` 探针与计数、rnpDiag/rnpBottom 等旧诊断块、插件名 DOM 探针。
- **coverCors 改为 URL 驱动宿主差异垫片**：不再按 DOM selector 名单，而是任何 normalize 到 `*.music.126.net` / `orpheus://cache/?...` 的 `<img>` 都改 https + `crossOrigin=anonymous`（失败回退）。官方客户端没有该跨源问题，OO 的 cache URL 有；不再点名 RNP，但仍自然覆盖其封面。
- 管理器只对声明 `secrets` 权限的 v2 插件调用 `list-plugin-secrets`，消除未声明插件的 502 控制台噪音。

## 验证

- adapter **80 pass**；main **286 pass**；`check` / `check:links` 通过。
- 实机：`ctx.assets.url` `<img>` naturalWidth=256；config-page-probe 管理器 UI init/ready/save + reload 回填；theme 冲突 MaterialYouTheme ↔ theme-accent 双向切换 + 持久化；coverCors real cover naturalWidth=447。

## 已知限制

- 其余权限（helper.overlay / audio.fft / process.spawn / market.sources / client.launch / client.hijack）仍 blocked。
- `ctx.assets.url` 是 loopback capability URL，前缀与 official `/local/plugins` 不同；`fetch(ctx.assets.url(...))` 未验证（CSP connect-src 受限），img/CSS 已验证。
- `config.page` 的跨源 sandbox iframe 与主仓协议一致；只对 schema 为空/无 properties 时启用 page。
- RNP 歌词页仍不属于 `ctx.pages` 原生态（RNP 自绘页），框架不为其特判。
- 仍没有自动更新/完整性签名之外的安装器；这是 pre-release。

## 资产

- `extrancm-openorheus-0.2.0-alpha.2.zip` — 120,334 B / 37 files / sha256 `1bd585b57fe001f0b7298a774f898075433b4b206e5f14f4ee7d06a462af24f7`
- `extrancm-openorheus-0.2.0-alpha.2.zip.sha256`
- `extrancm-openorheus-0.2.0-alpha.2.manifest.json`

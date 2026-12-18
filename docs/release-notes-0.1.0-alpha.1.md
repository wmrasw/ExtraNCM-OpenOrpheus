# 0.1.0-alpha.1 — 2026-12-18

Experimental alpha. Scope is only Open Orpheus 0.22.3 / Electron 45.7.0 / Windows x64 / client payload 3.1.44.205670. No compatibility promise; not affiliated with NetEase, Open Orpheus or BetterNCM.

## 安装

见 [install.md](install.md)。简版：

1. `npm run pack:alpha` 生成 `dist/extrancm-openorheus-0.1.0-alpha.1.zip`（发布包也可直接下载；SHA-256 在 `.sha256` 文件）。
2. 完整退出 Open Orpheus；把 zip 解压到 `%APPDATA%\open-orpheus\plugins\`（顶层目录 `com.wmrasw.extrancm-openorheus/`）。
3. 启动 → Manage Open Orpheus → Plugin Manager → 启用 ExtraNCM OpenOrpheus。
4. 把自备的 BetterNCM v1 `.plugin` 放进 `%APPDATA%\open-orpheus\extrancm-openorheus\plugins\`（仓库不分发第三方插件）。

## 包含

- main/preload adapter、version guard、用户插件目录（`<data>/extrancm-openorheus/plugins`）、manifest 驱动 hijack + builtin、配置宿主/cleanup/依赖排序；
- 支持子集：MaterialYouTheme 1.0.4、advanced-playbar 1.3.0、ncm-comment-filter 0.2.5、BGEnhanced 0.3.8、TinyNCM 1.0.3、daily-recommend-history-30 2.2.1；
- RefinedNowPlayingNext 3.0.2（不同时启用 AppleNowPlaying）。

## 已验证

- 六插件 loaded 6，启用/停用/启用后 loaded 6；RNP now-playing `#rnp-view` + 55 行歌词（1057×654）；
- 启用时等待 preload `__bnmCompatBridge`（含 requestSync）；启用前自动刷新已加载主页面；
- 停用时清理 listener/定时器并自动刷新主页面，避免 reload 重注入。

## 已知问题

- MaterialYou 的 `getImageData` 跨域异常仍可能偶发（`runtimeErrors` 或 sourceError）；启用首轮缺失由启用前 reload 处理；
- RNP 1057px 宽度裁切；RNP core 规则无匹配；`onProcessLyrics` 未触发；
- TinyNCM `skin.ls.css` 404 等旧错未修；
- RNP × AppleNowPlaying 是实测冲突，两者 manifest 未声明，按主仓模型只在文档记录、不做核心拦截；
- Open Orpheus 原生插件详情里的「配置」为空：尚无 `configuration` 入口（BNM 配置仍在浮窗里）；
- Open Orpheus 在启动时扫描插件：安装/更新后必须完整重启。

## 未包含

第三方 BetterNCM 插件、安装器、自动更新、完整 v1 API、wrap-export、跨平台。

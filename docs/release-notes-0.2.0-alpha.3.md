# ExtraNCM OpenOrpheus 0.2.0-alpha.3（2026-12-28）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.3

接续 0.2.0-alpha.2。仍是同一个 OO 插件 `com.wmrasw.extrancm-openorpheus`；推荐搭配 main **1.1.24** 使用（自定义 HTML overlay、`ctx.host.overlay.showPage`、跨宿主一致）。

## 新增

- **自定义 HTML overlay 页面**：`ctx.host.overlay.showPage({page,x,y,width,height,opacity,clickThrough,data})` → `OverlayPageHandle`（`update / setBounds / setOpacity / setClickThrough / hide / show / close / onMessage`）；加载插件包内 HTML（capability asset URL），无边框透明置顶、不抢焦点、整窗点透；旧 `showText/update/hide/close` 仍保留。
- **page↔host**：页面 `window.extrancmOverlay.onData(fn)` 收 host 更新；`window.extrancmOverlay.postMessage(payload)` → 插件 `handle.onMessage(fn)`；早期消息缓存（最多 100 条）与 unsubscribe。
- **跨宿主一致**：与 main helper WebView2 对齐同一份页面契约与几何（720×230@150% 下 innerWidth/innerHeight/DPR/字体/titleRect 完全一致）；首开 722→720 的 Electron 初始宽度已用 setBounds 归一；WebView2 侧也关闭后台节流。
- `ctx.process.spawn` / `ctx.process.kill`（0.2.0-alpha.3 前一提交）：manifest binaries + sha256/platform/path、cwd/env/windowsHide、per-slug 生命周期；`exec` 仍 blocked。

## 验证

- adapter **90 pass**；main **292 pass**；`check` / `check:links` 通过。
- OO 0.22.4 实机：showPage、透明卡片、onData 更新、bounds/opacity/点透、hide/show/close、reload/disable 清理、postMessage → onMessage。
- main helper WebView2 + 官方客户端 3.1.44.205670 真机：showPage 720×230、helper stdout → main host → loader.evalPage → handle.onMessage 真实验通。
- 跨宿主几何对照见 main 仓 `docs/quality/overlay-parity-2026-12-28.md`。

## 已知限制

- overlay 单窗口/单 owner；不支持多窗口；混合 DPI 多屏只按系统 DPI；page→host 仅 JSON；不保证独占全屏 topmost。
- WebView2 runtime 缺失时 main helper 的 showPage reject（旧 showText 仍可用）；OO 不依赖 WebView2。
- 其余 blocked 权限：`audio.fft`、`market.sources`、`client.launch`、`client.hijack`（此前已支持的 files/net/local/secrets/process.spawn/helper.overlay 保持）。
- 仍为 alpha pre-release，无兼容承诺。

## 资产

- `extrancm-openorheus-0.2.0-alpha.3.zip` — 129,524 B / 40 files / sha256 `0a207f256adfdaf2ba304c3c95281c32414508df4de92982676fd8b9d2f9a493`
- `extrancm-openorheus-0.2.0-alpha.3.zip.sha256`
- `extrancm-openorheus-0.2.0-alpha.3.manifest.json`

# ExtraNCM OpenOrpheus 0.2.0-alpha.4（2026-12-28）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.4

接续 0.2.0-alpha.3。仍是同一个 OO 插件 `com.wmrasw.extrancm-openorpheus`；推荐搭配 main **1.1.25** 使用（overlay 生命周期 + 多窗口）。

## 新增

- **overlay 生命周期**：`handle.onReady(fn)` ← 页面 `window.extrancmOverlay.ready()`；`handle.onClosed(reason)`（`plugin` / `page` / `host` / `crashed`）；`handle.onError({message})`；`window.extrancmOverlay.close()` 主动关闭本页。ready/closed/error 状态粘性，注册前到达会立即补发；页面 close 走 `onClosed('page')` 并释放 owner（最后一个窗口）。
- **多窗口**：同一 owner 可同时打开最多 4 个 page overlay；每次 `showPage` 返回的 handle 带独立 `id`（`state.id` / `state.windowId`）。`update / setBounds / setOpacity / setClickThrough / hide / show / close` 与 `onMessage / onReady / onClosed / onError` 全部按窗口隔离。
- **owner 语义**：owner 仍按 slug 全局独占；`handle.close()` / 页面 close 只关当前窗口；只要还有任意 page 窗口存活 owner 不释放；最后一个窗口关闭才释放。`ctx.host.overlay.close()` 关全部。page 窗口与 legacy `showText` 不混用。
- helper 事件 `overlay.ready / overlay.closed / overlay.error` 带 `windowId` 与 `remaining`；`helperOwnership` 按 `remaining` 决定是否释放 owner。

## 验证

- adapter **95 pass**；main **297 pass**；`check` / `check:links` 通过。
- OO 0.22.4 实机：2 个 page 窗口 `w1/w2` 同时 ready；window-0 `postMessage` 只送 `w1`；`w1.close()` 后 target 剩 1、`w2.update` 仍生效；页面关 `w2` → `onClosed('page')`；全部关闭后可重新开 `w3`。
- helper 直连：`overlay.updatePage {id:w1}` 只投递 w1；`overlay.close {id:w1}` → `remaining:1`；w2 页面 close → `remaining:0`；`overlay.close {}` → `closedCount:2, remaining:0`。
- 单测覆盖：同 owner 4 窗口上限、page/text 互斥、无 id 多窗口 ambiguous、helperOwnership 非最终 close 保留 owner。

## 已知限制

- 同 owner 最多 4 个 page 窗口；owner 仍全局单实例。page 与 legacy `showText` 不混用。
- 混合 DPI 多屏仍只按系统 DPI；page→host 仅 JSON；不保证独占全屏 topmost。
- 其余 blocked 权限：`audio.fft`、`market.sources`、`client.launch`、`client.hijack`（此前已支持的 files/net/local/secrets/process.spawn/helper.overlay 保持）。
- 仍为 alpha pre-release，无兼容承诺。

## 资产

- `extrancm-openorheus-0.2.0-alpha.4.zip` — 130,768 B / 40 files / sha256 `32ae518d1d9228d4659e9ddda22eb411ce1e922bc39031bd9ffe9bd6bd3788df`
- `extrancm-openorheus-0.2.0-alpha.4.zip.sha256`
- `extrancm-openorheus-0.2.0-alpha.4.manifest.json`

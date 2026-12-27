# OO Electron 自定义 overlay 页面窗口（2026-12-28，0.2.0-alpha.3 WIP）

状态：**OO Electron 与 main helper WebView2 两端已实现并对齐，未发版。** 共享契约见 main 仓 `docs/plugin/overlay-window-proposal.md` / `docs/plugin/api-reference-v2.md`；main 端到端见 `docs/quality/helper-overlay-page-e2e-2026-12-28.md`。

## 做了什么

- `plugin/v2-overlay.mjs`：Electron `BrowserWindow` 服务
  - `showPage({page, x,y,width,height, opacity, clickThrough, data})`：无边框、transparent、无 shadow、skipTaskbar、alwaysOnTop、show:false；`sandbox:true/contextIsolation:true/nodeIntegration:false`；加载 capability asset 的 `overlay.html`；之后 `showInactive()`
  - 返回 handle：`update(data)` / `setBounds` / `setOpacity` / `setClickThrough` / `hide` / `show` / `close` / `onMessage(fn)`（page→host，返回 unsubscribe）
  - 旧 `showText/update/hide/close` 用同一窗口 + 内置文本模板，保持旧 v2 调用形状
  - 单实例 owner；主页面 reload/disable/uninstall/restart/deactivate/will-quit 会销毁窗口；另一个插件占用时拒绝
  - bounds 用 `screen` workArea 钳制；opacity 0.05–1
- `plugin/overlay-preload.cjs`：sandbox preload 只暴露 `window.extrancmOverlay.onData(fn)` / `ready()` / `postMessage(payload)`；缓存最后一条 init/update 数据；postMessage 经 IPC→main→`__extrancmV2OverlayDispatch[slug]`→handle.onMessage（未注册时按 100 条上限缓存）
- `bootstrap-v2.js`：`ctx.host.overlay.showPage` 返回 handle；旧四方法保持
- `OO_V2_SUPPORTED_PERMISSIONS` 加入 `helper.overlay`；`v2Overlay` bridge 用 capability ticket + permission
- `scripts/pack.mjs` 加入 `v2-overlay.mjs`、`overlay-preload.cjs`

## 实机（OO 0.22.4，overlay-probe fixture）

- manifest `permissions:['helper.overlay']`，plugin `onLoad` 调 `showPage`。
- v2 loaded [`overlay-probe`] / runtimeErrors []; CDP targets 出现
  `http://127.0.0.1:61759/v1/assets/<cap>/overlay.html` (title Overlay Probe)。
- `showPage({x:140,y:120,width:520,height:160,opacity:0.9,data:{lyric:'first from main'}})` 返回
  `{kind:'page',visible:true,x:140,y:120,width:522,height:162,opacity:0.9,clickThrough:false,hwnd:7278228}`
  （当时初次 BrowserWindow 实际 bounds 比请求多 2px；已修复：new BrowserWindow 后立刻 setBounds 归一，复测初始 100,100,720,230 精确）。
- overlay 页 `window.__overlayPage.received` = `[{lyric:'first from main'},{lyric:'second from main'}]`，DOM `#lyric` = `second from main`；`body` background 为 transparent。
- 桌面截图：在 127.0.0.1:3080 的浏览器前出现圆角半透明 “OVERLAY PROBE / second from main” 卡片。
- handle 控制：`setBounds({x:220,y:260,width:420,height:150})` → 420×150 @220,260；`setOpacity(0.55)`；`setClickThrough(true)` → then false；`hide()` visible:false / `show()` true；`close()` 后 CDP overlay target 消失。
- `showText('legacy text hello',{...fontSize:28})` → data URL 文本 template 显示；`update('legacy updated',{fontSize:32})` → text/fontSize 均更新。
- 再打开 page overlay → control disable 后 reload：overlay target 0、v2 loaded []、state disabled；清场后 v1 loaded5。
- 自动测试：adapter **90 pass**（`test/v2-overlay.test.mjs` 6 条 + 原 84）；main **292 pass**。

## 已知限制

- main helper WebView2 parity 已生产实现：`overlay.showPage/updatePage/setBounds/setOpacity` + 共享 onData shim + DIP/DWM，main host HTTP→helper→page 与独立宿主已验证；未发版。
- 以下限制两端共有：单窗口、混合 DPI 多屏仅系统 DPI、不保证独占全屏。
- page→host 已实现：`window.extrancmOverlay.postMessage(payload)` ↔ `handle.onMessage(fn)`（JSON-only；主页面 reload 会丢未送达监听）；`ready()` 只是可选信号。
- 初次 bounds 多 2px 已修（setBounds 归一）；跨宿主几何/字体对齐实测见 main 仓 `docs/quality/overlay-parity-2026-12-28.md`。
- 不保证压在独占全屏游戏上；borderless windowed 才可靠。
- 未用管理器 UI 操作验证；仅 demo fixture + CDP。
- 不改变 `docs/plugin` 的 stability 契约（草案仍在 main 仓 proposal 中）。
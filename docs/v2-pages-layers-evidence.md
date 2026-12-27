# Open Orpheus v2 ctx.pages / ctx.layers（2026-12-27，未发布）

- 移植主仓 1.1.21 `src/page/runtime/layers.js` → `plugin/v2-layers.js`（IIFE，挂 `window.__extrancmV2Layers`）。
- 移植主仓 `pages.js` + `pages-pure.js` → `plugin/v2-pages.js`（IIFE，挂 `window.__extrancmV2Pages`）；`getStore` 用 OO v1 的 React fiber `findDvaStore` 方案（OO store 有 `page:vinylPage` 与 `router`）。
- `readV2Bootstrap` 把两层源码一起注入；adapter pack allowlist 增加 `v2-layers.js` / `v2-pages.js`。
- bootstrap 的 `ctx` 增加：
  - `ctx.layers.mount(name,node)` / `ctx.layers.z(name)`；层级 underlay -1 / content 1000 / takeover 1500 / floating 10000 / overlay 20000 / modal 30000 / toast 40000；支持 takeover 隔离与 `player-content` 隔离（OO DOM 的 `page_pc_*`、`vinyl-page-container`、`page_pc_songplay` 与主仓一致）。
  - `ctx.pages.current() / onChange(fn) / region('content') / watchRegion('content',fn) / mount(node,{area:'content'|slot:'player-content'|layer,isolate}) / back()`；`onChange/watchRegion/mount` 的 off 随插件 unload 清理；页监控由 `__extrancmV2Pages.start()` 启动一次。

## 实机（OO 0.22.4 + pages-probe，files 权限）

- `ctx.pages.current()` → `{kind:'main', main:{id:'page_pc_home'}, player:{open:false,state:'closed',source:null}, route:{pathname:'/'}}`
- `ctx.pages.region('content')` → `{left:204,top:72,width:853,height:489,right:1057,bottom:561}`；`watchRegion` 立即回调同值。
- `ctx.layers.z('overlay')=20000` / `z('modal')=30000`；mount 后父节点 `extrancm-layer-overlay`、节点 pointer-events:auto；unmount 后节点移除。
- `ctx.pages.mount(content)` → 父 `extrancm-layer-content`，style 固定为 `left:204px;top:72px;width:853px;height:489px`；unmount 后移除。
- `ctx.pages.mount(player,{slot:'player-content'})` → 父 `vinyl-page-container`；`#page_pc_songplay` visibility hidden → unmount 后 visible。
- 未打开播放页时 `ctx.pages.back()` → `{ok:false,error:'播放页未打开',method:'none'}`。
- 测试：`v2-layers.test.mjs` 1 + `v2-pages.test.mjs` 1；adapter **72 pass**。

## 仍未实机验证 / 限制

- 播放页打开时的 `current()`（vinyl opening/opened/closing）、`back()` 成功路径、fallback 页检测尚未在 OO 实机触发（仅代码移植 + 单测/主页面 live）。
- `ctx.pages.mount(layer:'takeover')` 的 takeover 隔离在 OO 上未专门实机验证（DOM 与主仓同 id，代码已移植）。
- 页面状态依赖 OO 的 React fiber store 发现；OO 更新可能改变。
- `ctx.layers` 是 UI 约定，不是安全沙箱；`ctx.pages` 未新增权限。

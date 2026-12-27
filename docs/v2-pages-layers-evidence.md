# Open Orpheus v2 ctx.pages / ctx.layers（2026-12-27，0.2.0-alpha.1）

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

## 最终补测：vinyl 打开 / back 成功 / takeover（2026-12-27）

- 为触发原生 vinyl 页，临时通过 control 禁用 v1 `RefinedNowPlayingNext`（它自己的歌词页会接管，原生 `page:vinylPage` 仍 closed，详见下方限制），然后播放每日推荐一首歌并用真实 CDP 鼠标点底部迷你播放器 info：
  - `ctx.pages.current()` → `{kind:'player', player:{open:true,state:'opened',source:'vinyl',pageId:null,fullscreen:false,headerHidden:false,displayType:'lyric'}, main:{id:'page_pc_home'}, route:{pathname:'/'}}`
  - `region('content')` → `{left:0,top:72,width:1057,height:489,right:1057,bottom:561}`
  - `ctx.pages.mount(player-content)` 在打开态：节点进入 `vinyl-page-container`，`#page_pc_songplay` visibility hidden → unmount 后 visible。
  - `await ctx.pages.back()` → `{ok:true, method:'native-button'}`（约 479ms）；随后 `current()` 回到 `kind:'main'` / closed。
- takeover：`ctx.pages.mount(node,{layer:'takeover'})` → `extrancm-layer-takeover`；3 个主内容节点带 `data-extrancm-takeover-hidden="1"`，`page_pc_home` visibility hidden / aria-hidden=true / inert；unmount 后 hidden 0、visibility visible、aria/inert 清除、节点移除。
- 清洁：重新启用 RNP（5 v1 loaded）、卸载移除 hello-v2，恢复 v1-only loaded5 / 无 v2 results；关闭调试端口重启 OO。

## 仍未实机验证 / 限制

- fallback 页（`source:'page'`）检测/back 仍未在 OO 实机验证。
- **v1 RNP 共存限制**：启用 v1 `RefinedNowPlayingNext` 时，点歌/点底栏打开的是 RNP 自己的歌词页（body `rnp-lyric-page-open`），原生 `page:vinylPage` 保持 closed；此时 `ctx.pages.current()` 仍返回 `kind:'main'`。这是 v1 RNP 自绘页与 native page state 的边界；v2 pages 若要覆盖它需要专门适配。
- 页面状态依赖 OO 的 React fiber store 发现；OO 更新可能改变。
- `ctx.layers` 是 UI 约定，不是安全沙箱；`ctx.pages` 未新增权限。

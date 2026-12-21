# 多页面 injects（subApp）支持与实测

日期：2026-12-21；环境：ExtraNCM 1.1.7 + adapter 0.1.0-alpha.10（0.1.0-alpha.11 候选）+ Open Orpheus 0.22.3 / payload 3.1.44.205670。

## 问题

- `daily-recommend-history-30 2.2.1` manifest 同时声明 `injects.Main` 与 `injects["/pub/subApp.html"]`；OO adapter 原来只读 `manifest.injects.Main`，因此在 OO 的 subApp page 上没有执行该插件脚本。
- 官方 `injectFilesForPage()` 按 location.pathname 读取当前页的 injects 列表，支持任意 `orpheus://.../pub/*.html` page target 与 `subApp` 别名（`ctx.target` 标为 `subApp`），loader 每 3s 发现新 page target。

## 实现

- 新 `plugin/page-injects.mjs`：按官方顺序匹配 `Main`/`/pub/app.html` → pathname → href → 子串（含 `subApp` 别名）；过滤只接受 `orpheus://.../pub/*.html`，排除 crashrestore/devtools/main，拒绝越界与非法扩展名文件；已加入 `scripts/pack.mjs` 的 RUNTIME_FILES。
- `plugin/main.mjs`：`readBootstrap(pageUrl)` 对 extra page 只选匹配该页 injects 的插件与文件（多个文件按顺序合并到同一个 AsyncFunction）；input 加 `pagePath / pageTarget / epoch`。
- 新 extra 页发现：3s `webContents.getAllWebContents()` 扫描非 main 的 `/pub/*.html`；没有 runtime 时注入；结果写 `alpha-results-extra-<wc.id>.json`，不覆盖主 `alpha-results.json`。
- reload：`watchForReload` 更新 `pageEpoch`，旧 extra 页以 epoch 不匹配触发 reload → 按新插件清单重新注入；未匹配的 page 只记一次 no-match；`deactivate` 清 extraTimer。
- `plugin/bootstrap-multi.js`：输出 `pagePath/pageTarget/epoch`，每个 plugin context 增加 `plugin.target`（main / subApp / path）。

## 实测

- 用主页面 `window.channel.call("winhelper.launchWindow", cb, [url, geometry, opts])` 打开真实 `orpheus://orpheus/pub/subApp.html?route=subapp-smoke2...` target（测试 route，未覆盖真实 login/pet-desktop 业务入口）。
- 主 loaded6（含 daily）时，3s 扫描发现 subApp，注入 `daily-recommend-history-30`：在 subApp 页面 `__EXTRANCM_OPENORPHEUS_RESULTS__` 的 `pageTarget=subApp`、`loadedPluginsAfter=[daily-recommend-history-30]`、`runtimeErrors=0`；`window.loadedPlugins["daily-recommend-history-30"].target === "subApp"`。
- main reload（plugin 安装后）：epoch 1797852731109 → 1797852759600；日志 `extra page epoch changed; reloading`，随后重新注入成功。
- 卸载 daily + reload：epoch → 1797852783990；subApp reload 后 `page injects: no plugin entry for extra page`（一次），`has=false`、`loaded=null`。
- 关闭 subApp 窗口后仅余 app.html：loaded5、error0、hijackRuleApplied=1、commentFilter ready。

## 测试

- 新增 `test/page-injects.test.mjs` 5 条（pageInfo、isExtraPageUrl、injectFilesForPage、别名/安全过滤、wiring 静态断言）。
- `npm test` **35 pass**；`npm run check`、`npm run check:links` 通过。

## 未做 / 边界

- extra page 暂未单独套 startup hijack（hijack 仍只在主页面）；只做 manifest.injects 脚本的多页面注入。
- 未走真实 login / pet-desktop 业务入口，仅用 WindowHelper 的测试 route 验证注入管线。
- 已发布 0.1.0-alpha.11（2026-12-21T12:07:27Z，tag `v0.1.0-alpha.11` → `2ccaf7a`；zip 20 files / 67,815 B / sha256 `6540609804…`）。

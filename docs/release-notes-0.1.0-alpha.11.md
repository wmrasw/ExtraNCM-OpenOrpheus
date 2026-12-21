# ExtraNCM OpenOrpheus 0.1.0-alpha.11（2026-12-21）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.11

新增多页面 `manifest.injects` 支持：subApp 及任意 `orpheus://.../pub/*.html` page target 会按官方顺序匹配并注入；main reload 会刷新 extra pages。

## 多页面 injects：subApp / 其它 /pub/*.html

- 问题：`daily-recommend-history-30 2.2.1` 的 manifest 同时声明 `injects.Main` 与 `injects["/pub/subApp.html"]`；adapter 原来只读 `injects.Main`，OO 的 subApp page 没有执行该插件脚本。官方 `injectFilesForPage()` 按 location.pathname 读取当前页 injects 列表，支持任意 `orpheus://.../pub/*.html` target 与 `subApp` 别名，loader 3s 发现新 page target。
- 实现：新增 `plugin/page-injects.mjs`（官方顺序匹配、`orpheus://` + `/pub/*.html` 过滤、排除 crashrestore/devtools、拒绝越界/非 js 文件，已加入 pack）；`readBootstrap(pageUrl)` 对 extra page 只选匹配插件与文件；每 3s `webContents.getAllWebContents()` 扫描并注入，结果写 `alpha-results-extra-<wc.id>.json`；bootstrap 暴露 `pagePath/pageTarget/epoch` 与 `plugin.target`。
- reload：`watchForReload` 变更 `pageEpoch`，旧 extra page 自动 reload → 按新清单重注入；无匹配只记一次 no-match；`deactivate` 清 extraTimer。
- 实测：用 `window.channel.call("winhelper.launchWindow", cb, [url, geom, opts])` 打开真实 subApp target（测试 route `subapp-smoke2`）；loaded6 后注入 `daily-recommend-history-30`，`pageTarget=subApp`、`plugin.target=subApp`、`loadedPlugins=[daily]`、`runtimeErrors=0`；main reload 后 epoch 1797852731109→1797852759600 自动 reload/重注入；卸载 daily + reload 后 epoch→1797852783990、无匹配、`has=false`；关窗后 loaded5/error0/hijack1/cf ready。详见 [page-injects-evidence.md](page-injects-evidence.md)。

## 验证与升级

- 适配器：`npm test` **35 pass**；`npm run check`、`npm run check:links` 通过。
- 本机升级 smoke（2026-12-21）：alpha.10→alpha.11 zip 覆盖并重启 OO；adapter `0.1.0-alpha.11`、injected=true、loaded5/error0、hijack applied1、comment-filter ready、pendingHijackRestart=[]。
- 本机升级：解压 alpha.11 zip 覆盖 `%APPDATA%\open-orpheus\plugins\com.wmrasw.extrancm-openorpheus`，**完整重启 Open Orpheus**；配置页应显示 adapter `0.1.0-alpha.11`。
- 仍继承 alpha.10 的 disabled hijack 过滤、BetterMV 二进制 CORS fetch、app.readConfig/writeConfig；alpha.9 的 RNP 显示/reload hijack/comment-filter 修复。

## 仍未包含

- extra page 暂未单独套 startup hijack（hijack 仍只在主页面）；当前只做 manifest.injects 脚本的多页面注入。
- 未走真实 login / pet-desktop 业务入口（用 WindowHelper 测试 route 验证注入管线）。
- AppleNowPlaying 0.6.0 × RNP 3.0.2 同时安装的真实点击冲突仍为已知（建议二选一）；1057px RNP 长标题裁切、偶发 ResizeObserver 不变。

## 资产

- `dist/extrancm-openorheus-0.1.0-alpha.11.zip` — 67,815 bytes, 20 files, sha256 `654060980439d67d1f6e257fa9ad0a0635b16dbfb3cfd70236a7251dd47a30e7`。
- `dist/extrancm-openorheus-0.1.0-alpha.11.zip.sha256` / `.manifest.json`（`package.json` / `plugin/metadata.json` 均为 0.1.0-alpha.11）。

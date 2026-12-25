# Open Orpheus 0.22.4 兼容验证（2026-12-25）

## 变更

- `plugin/version-guard.mjs`：`SUPPORTED_HOST_VERSIONS = ['0.22.3', '0.22.4']`，仍然严格校验 Electron 45.7.0 / client 3.1.44.205670；未知主机仍 fail closed。
- 本机先用 `node scripts/install-dev.mjs --force` 把 patched adapter（当时仍 alpha.15）装到 OO 插件目录；验证通过后已随 **0.1.0-alpha.16** 发布（guard 内容相同，见 release notes）。
- 用官方 Open Orpheus 0.22.4 x64 Setup 升级：资产 sha256 `dd250f102ce10e77f7dadc407949da034c9359a8f723173d67ef3c2892e56114`，148,256,256 B，与 GitHub release 摘要一致。升级后 `AppData/Local/OpenOrpheus/app-0.22.3` 变为 `app-0.22.4`。

## 实机结果（升级后）

- `alpha-guard.json`：`ok:true`，actual:`0.22.4 / Electron 45.7.0 / client 3.1.44.205670`，errors:[]。
- `alpha.log` `activate`：pid 35128，app 0.22.4，electron 45.7.0，guard true；control server 64496；`injected:true`。
- 注入：pluginCount 5，loaded 5：MaterialYouTheme、RefinedNowPlayingNext、TinyNCM、advanced-playbar、ncm-comment-filter；loadOrder 相同；`runtimeErrors:[]`、`preloadErrors:[]`、`webpackHookError:null`。
- hijack：rulesSelected 2，applied 1（`RefinedNowPlayingNext::redux-dispatch-hook`），errors[]；`rnpDispatchHookCalls:5`。
- ExtraNCM 1.1.19 host `/api/open-orpheus/overview`：available true，guardOk true，hostVersion 0.22.4，control.state.active/injected true，injection.loadedCount 5，hijack.errors []。
- 升级后截图 `alpha-screen.png` 显示 0.22.4 主界面已正常绘制（无白屏/加载遮罩残留）。

## 测试

- `C:/Users/su/Documents/NextNCM-OpenOrpheus`：`npm test` 39 pass（含 0.22.3 与 0.22.4 两个 accepted host versions、未知 host fail closed）；`npm run check` / `check:links` 通过。
- `C:/Users/su/Documents/NextNCM`：`npm test` 273 pass；`check` / `check:links` 通过。
- 观察到的非阻塞噪声：bootstrap-multi 的自测固定尝试 mountFile `input.pluginPath + '/index.css'`；MaterialYouTheme 1.0.4 包里本来只有 main.js/manifest.json 没有 index.css → `mountFileTestError` / 一行 `bridge error`。不是 0.22.4 引入的 UI 错误，`runtimeErrors=[]`，5 插件 loaded。

## 发布

- 0.1.0-alpha.16 已发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.16（tag → `86addfb`，2026-12-25T16:06:17Z；zip 73,805 B / 22 files / sha256 `199c44f1…`）。

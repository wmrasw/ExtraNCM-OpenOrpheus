# ExtraNCM OpenOrpheus 0.1.0-alpha.9（2026-12-20）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.9

修复 RNP 在 Open Orpheus 下 now-playing 的歌词颜色/进度条与 reload hijack 问题，并修复 comment-filter 在 RNP hijack 下的黑名单接口识别。

## RNP now-playing：歌词颜色不对、进度条消失

- 对照官方客户端（同一首 `Clumsy thoughts`）：官方歌词色 `rgb(237,231,109)`、进度条 `.inner` = `rgba(237,231,109,0.22)`；OO 歌词是默认深色 `rgb(30,30,34)`，`.inner` / `.thumb` 透明。
- 根因：RNP 3.0.2 读取 `.n-single .cdimg img` 画 canvas 后 `getImageData` 取色，写 `--rnp-accent-color-shade-*`；OO 的 coverCors 选器没含该封面，`crossOrigin=null`，canvas 被 taint 抛 `SecurityError`，派生变量为空。歌词色和进度条 CSS 都依赖这些变量。
- 修复：`COVER_IMAGE_SELECTOR` 加入 `.n-single .cdimg img`，让 coverCors 用 `crossOrigin=anonymous` 的 https CDN 图重载。修复后 `crossOrigin=anonymous`、canvas 取色成功；同曲 OO accent `rgb(237,231,101)`（官方 `237,231,109`，同色系/量化差异），歌词同色，`.inner` 背景恢复 `rgba(...,0.22)`、thumb 可见。

## 普通 reload 后 RNP hijack 丢失

- 修了 reload 之后的第二个问题：成功启动后 `Page.addScriptToEvaluateOnNewDocument` 随 debugger detach 失效，但 `hijackStarted` 仍为 true，下一次 reload 不再 arm → `hijackRuleApplied:null`、RNP 又报 Hijack 错误。
- 修复：`watchForReload()` 的已注入 reload 分支在 `hijackConfig.enabled` 时把 `hijackStarted = false`，下一 tick 重新 attach → addScript → reload 一次。reload 后 `hijackRulesSelected=2`、`hijackRuleApplied=1`，无 Hijack 错误。

## comment-filter 在 hijack 下黑名单接口识别失败

- 启用 RNP hijack 重启后，`NCMCommentFilter` = `error`：`无法唯一识别网易云黑名单接口`；`captureWebpackRequire` 正常，但有 0 个 module factory 匹配 `/api/blacklist/get`。
- 根因：startup hijack 把所有 webpack factory 换成薄 wrapper（~2150–2163 个）；`Function.prototype.toString.call(factory)` 不再返回原模块源码，而 comment-filter 的 `findBlacklistBinding()` 正是按源码文本扫描。
- 修复：`startup-hijack-template.js` 给 wrapper 保留 `__ooOriginal = orig`，并加仅对带 `__ooOriginal` 的 wrapper 生效的 `Function.prototype.toString` 代理，让它返回原 factory 源码；其余函数仍走原生 toString。
- 实测：重启后 `__OO_HIJACK_ORIG_TOSTRING_CALLS__=4309`、匹配数 1、`cf {state:ready, accountId:4940968469, blacklistSize:0}`；再 reload 后仍 ready、errorCount=0。

## 验证与升级

- 适配器测试：`npm test` **22 pass**；`npm run check`、`npm run check:links` 通过；main CI / Windows build success。
- 本机升级：解压 alpha.9 zip 覆盖 `%APPDATA%\open-orpheus\plugins\com.wmrasw.extrancm-openorpheus`，**完整重启 Open Orpheus**；配置页应显示 adapter `0.1.0-alpha.9`。
- 首次安装带 `hijacks` 的插件仍需完整重启 OO（hijack config 只在 activate 时读取）；这是既有行为，尚未本次修。

## 仍未包含

- `app.readConfig` / `app.writeConfig`；`wrap-export` / 完整 v1 hijack；v2 支持不在本 alpha 承诺内。
- 1057px 宽下的 RNP 长标题裁切、`onProcessLyricsCalls=0`、偶发 `ResizeObserver loop ...` 均为已知/待查，不在本次修复范围。

## 资产

- `dist/extrancm-openorheus-0.1.0-alpha.9.zip` — 63,053 bytes, 18 files, sha256 `810d0c0c8598f3069fa3fc025e1d19bc4204e61a26297c7d80556f4ff1ddb8e8`。
- `dist/extrancm-openorheus-0.1.0-alpha.9.zip.sha256` / `.manifest.json`（`package.json` / `plugin/metadata.json` 均为 0.1.0-alpha.9）。

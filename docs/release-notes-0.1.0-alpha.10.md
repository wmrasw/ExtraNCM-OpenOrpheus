# ExtraNCM OpenOrpheus 0.1.0-alpha.10（2026-12-21）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.10

禁用 hijack 插件过滤、BetterMV 二进制 CORS fetch、`app.readConfig` / `app.writeConfig` 三项兼容修复。

## 禁用 hijack 插件后 reload 仍套用规则

- 现象：禁用 RNP 后 reload，`loaded` 4 但 `hijackRuleApplied=1` / RNP `redux-dispatch-hook` 仍应用（alpha.9 的 reload re-arm 牵出）。
- 修复：`collectManifestHijackRules(clientVersion, disabledSlugs)` 跳过 disabled 插件；`startStartupProbe` 先读 localStorage `bnm-compat.disabledPlugins.v1`。
- 实测：disable+restart → loaded4、selected0/applied0、skipped=`plugin-disabled`；enable → loaded5、selected2/applied1。`npm test` 23 pass。详见 [disabled-hijack-evidence.md](disabled-hijack-evidence.md)。

## BetterMV 490 MB 对齐包：二进制 CORS fetch

- 现象：BetterMV 1.2.0 点「下载（约 490 MB）」→「下载不完整，请重试」。根因：OO `network.fetch` 把响应当 UTF-8 文本，bootstrap `new Response(String(blob))` 字节数不符；官方直接 fetch 不受影响，属 OO 兼容缺口。
- 修复：main 新增 `netFetch`（Node fetch → bodyBase64），bootstrap 对 GET fallback 先 HEAD 看 content-type，二进制走 netFetch；channel GET content-length 不匹配也回退。bridge 日志改为 `summarizeBridgeResult`，避免 650 MB alpha.log。
- 实测：修后 464/464 MB，installed.json v2，6 个模型 size+sha256 全匹配；loaded 6、对齐包 已安装、重新检测通过；`npm test` 25 pass。详见 [bettermv-aligner-evidence.md](bettermv-aligner-evidence.md)。
- 插件侧另有未修缺陷：word 对齐 job 的 model 字段绕过 align.py `model_path()`，mms_fa.onnx 未合并；同一插件源码官方也适用，不加兼容层。

## `app.readConfig` / `app.writeConfig`

- 官方语义：host `dataDir/config.json` 对象；`readConfig(key, def)` own-key 否则 def（undefined→null）；`writeConfig(key, value)` 合并且返回 true。
- 实现：新 `plugin/app-config.mjs`（原子写）+ main `appConfigRead/appConfigWrite` bridge（`<userData>/config.json`）+ bootstrap `betterncm.app.readConfig/writeConfig`；pack 列表已加入。
- 真机：write/read 混合对象、缺省/假值/null 全部一致；reload 持久；AdvancedPlayBar 毛玻璃 5→12 后写 config，清 localStorage 再 reload 仍从 readConfig 读回 12；已恢复 baseline。`npm test` 30 pass。详见 [app-config-evidence.md](app-config-evidence.md)。

## 验证与升级

- 适配器：`npm test` **30 pass**；`npm run check`、`npm run check:links` 通过。
- 本机升级：解压 alpha.10 zip 覆盖 `%APPDATA%\open-orpheus\plugins\com.wmrasw.extrancm-openorpheus`，**完整重启 Open Orpheus**；配置页应显示 adapter `0.1.0-alpha.10`。
- 本机升级验证（2026-12-21）：alpha.9 → alpha.10 zip 覆盖并重启 OO；adapter `0.1.0-alpha.10`、`state.injected=true`、loaded5/error0、hijack applied1、comment-filter ready、`pendingHijackRestart=[]`（主仓 1.1.7）。
- 首次安装带 `hijacks` 的插件仍需完整重启 OO（hijack config 只在 activate 时读取）；主管理器会显示重启提示。

## 仍未包含

- `wrap-export` / 完整 v1 hijack；v2 支持不在本 alpha 承诺内。
- 1057px 宽下 RNP 长标题裁切、`onProcessLyricsCalls=0`、偶发 `ResizeObserver loop ...` 均为已知/待查。
- AppleNowPlaying 0.6.0 与 RNP 3.0.2 同时安装时，真实点击封面会两个 now-playing 页都进入 active（插件互斥冲突，非 OO 解析问题）；daily-recommend-history-30 的 `/pub/subApp.html` 注入未支持/未验证。

## 资产

- `dist/extrancm-openorheus-0.1.0-alpha.10.zip` — 65,364 bytes, 19 files, sha256 `4b0285902a446573e7f34f2dc0e30c91e10c71e6a7aaf87455a55739935c56d4`。
- `dist/extrancm-openorheus-0.1.0-alpha.10.zip.sha256` / `.manifest.json`（`package.json` / `plugin/metadata.json` 均为 0.1.0-alpha.10）。


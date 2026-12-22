# ExtraNCM OpenOrpheus 0.1.0-alpha.14（2026-12-22）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.14 （2026-12-22T08:29:54Z，tag `v0.1.0-alpha.14` → `f0d351d`）

新增 OO main 页面启动遮罩：首帧前深色加载遮罩 + `正在加载插件 n/N…`，在启动/重载时覆盖原生界面与主题生效之间的闪变。

## 新增

- `plugin/boot-mask.js`：`window.__OO_BOOT_MASK__`（show/setLabel/progress/hide/getState），默认背景 `#17181b`、文字 `#cfd2d6`、转圈 `#1db954`，20s 兜底释放。
- 通过 startup hijack 的 `Page.addScriptToEvaluateOnNewDocument` 在页面脚本前注入；无 startup hijack 时在 bootstrap 前幂等补装；只作用于 main 页面，extra page / pet-desktop 不显示。
- `bootstrap-multi.js` 在评估插件时更新 `正在加载插件 n/N…`；`main.mjs` 在注入成功或失败后 `hideBootMask(wc)`。
- `scripts/pack.mjs` RUNTIME_FILES 加入 `boot-mask.js`。

## 验证

- `npm test` **38 pass**；`npm run check` / `check:links` 通过；`node --check` 通过。
- 实机强制 reload：1.275s 看到遮罩（visible），history 0/5→1/5→…→5/5，3.411s 后 `hideReason=done` 且 DOM 移除；之后 loaded5。截图 `runtime/oo-compat/screens/oo-boot-mask.png`。
- 本机升级 smoke（主仓 1.1.10）：clean alpha.13 zip → loaded5 基线，覆盖 alpha.14 zip 并重启 OO → adapter `0.1.0-alpha.14`、loaded5/injected=true；boot mask history 0/5→5/5 且 hidden。

## 资产

- `dist/extrancm-openorheus-0.1.0-alpha.14.zip` — 71,102 bytes, 21 files, sha256 `b935fd599353ae744549d6b5a7b4d713897e1403eab1469cad13e207fa5c6e99`。
- `dist/extrancm-openorheus-0.1.0-alpha.14.zip.sha256` / `.manifest.json`。

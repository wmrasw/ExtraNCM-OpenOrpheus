> 历史记录：2026-12-27 WIP 已按“框架不为插件擦屁股”清理 RNP 专属 `.n-single .cdimg img` 选择器与 RNP 探针；随后把 coverCors 改为 **URL 驱动的 `img` 通用垫片**（只对 music.126.net/orpheus cache 图片改写），不再点名 RNP DOM，也重新覆盖了 RNP 的相同图片 URL。本页保留当时的验证细节，现行机制见 [plugin-specific-cleanup-2026-12-27.md](plugin-specific-cleanup-2026-12-27.md)。

# RNP 3.0.2 now-playing 显示修复证据（2026-12-20）

> 环境：Windows x64 · Open Orpheus 0.22.3 / Electron 45.7.0 · payload 3.1.44.205670 · ExtraNCM 1.1.5 · adapter 0.1.0-alpha.9。

## 现象（对照官方客户端）

- 同一首 `Clumsy thoughts`：OO 的歌词是默认深色 `rgb(30, 30, 34)`，官方是封面取色得到的黄色 `rgb(237, 231, 109)`。
- OO 的时间文字在（如 `1:45 / -2:50`），但进度条轨道/已播区完全透明：`.rnp-amll-progress-slider .inner` 的 computed `background-color` 为 `rgba(0, 0, 0, 0)`，`.thumb` 为透明；官方分别是 `rgba(237, 231, 109, 0.22)` 与 `rgb(237, 231, 109)`。
- 官方 `#rnp-view` 继承了 `--rnp-accent-color-shade-2: rgb(237, 231, 109)`；OO 的 `--rnp-accent-color-shade-2`、`--rnp-accent-color-shade-2-dark` 等派生变量为空。

## 根因

- RNP 3.0.2 在 now-playing 页读取 `.n-single .cdimg img`，画到 canvas 后 `getImageData` 量化取色，并写入 `--rnp-accent-color-*`（含 shade-1/shade-2/light/dark 等）。
- OO 页的该封面图 `crossOrigin` 为 `null`，直接 `getImageData` 抛 `SecurityError: The canvas has been tainted by cross-origin data`，派生变量没有写入。
- adapter 的 coverCors 适配（MaterialYou 用）只覆盖 `#page_pc_mini_bar img, #VINYL_COVER_ELEMENT_ID img, .cover-container-rotate img, .cover-area img, .TrackInfoContainer img`，不含 RNP 的 `.n-single .cdimg img`。
- 两个症状同源：歌词用 `--rnp-accent-color-shade-2`，进度条 CSS 是 `rgba(var(--rnp-accent-color-shade-2-rgb), 0.22)` / `var(--rnp-accent-color-shade-2)`；变量缺失后颜色回退到默认深色、进度条背景失效变透明。

## 修复

- `plugin/bootstrap-multi.js`：`COVER_IMAGE_SELECTOR` 追加 `.n-single .cdimg img`，让 coverCors 把 URL 换成 https CDN 并以 `crossOrigin=anonymous` 重载。
- `plugin/main.mjs`：`watchForReload()` 的已注入 reload 分支在 `hijackConfig.enabled` 时把 `hijackStarted = false`，下一 tick 重新走 startup hijack（addScript → reload → apply）。否则任何 reload / 插件启停后 CDP 的 `Page.addScriptToEvaluateOnNewDocument` 已随 debugger detach 失效，RNP 会重新出现 Hijack 错误（实测 `hijackRuleApplied:null`）。

## 实测（修复后）

- 重启 + 一次 `POST /api/open-orpheus/action {action:"reload"}` 后：`hijackRulesSelected=2`、`hijackRuleApplied=1`（`redux-dispatch-hook`: urlSeen=true/fromMatched=1/applied=1），`hijackRuleStats` 同旧结果；`runtimeErrors=[]`、errorCount=0；无 Hijack 错误。
- 封面：`.n-single .cdimg img` `crossOrigin="anonymous"`、naturalWidth=210；canvas `getImageData` 成功；`coverCors {candidates:104, rewritten:1, crossOriginSet:5, loaded:1, errors:[]}`。
- 同一首 `Clumsy thoughts`：OO `#rnp-view` `--rnp-accent-color-shade-2 = rgb(237, 231, 101)`（官方 `rgb(237, 231, 109)`，同色系，差异疑为 Chromium 图像解码/量化细微差别）；`.rnp-lyrics-line` color 同值；slider `.inner` = `rgba(237, 231, 101, 0.22)`、`.thumb` = `rgb(237, 231, 101)`（进度条恢复可见）。
- 切到 `On And On!!` 时取色为 `rgb(255, 255, 255)`，同源生效；切回 `Clumsy thoughts` 得到上述黄色。
- 截图：`runtime/oo-compat/screens/rnp-fixed-clumsy.png`（修复后同曲对照）；修复前 `rnp-oo-recheck.png` 可见暗色文字/无进度条。
- 测试：`npm run check` 通过，`npm test` **21 pass**（新增 2 项：coverCors selector 含 RNP 封面；reload 后重新 arm hijack）。

## 备注

- 第一次修复后重启注入时见过 1 条 `ResizeObserver loop completed with undelivered notifications.` runtimeError；随后 reload 与打开 RNP 页均 errorCount=0、runtimeErrors=[]。未判定来源，暂记录不掩盖。
- 已随 `0.1.0-alpha.9` 打包发布（含本修复）。

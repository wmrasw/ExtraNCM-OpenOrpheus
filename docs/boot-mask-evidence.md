# OO main boot mask 证据（2026-12-22）

- 目标：给 OO main 页面补官方同款加载遮罩；首帧前深色遮罩，加载期间显示 `正在加载插件 n/N…`，完成后淡出。
- 实现：`plugin/boot-mask.js`（独立 IIFE，`window.__OO_BOOT_MASK__`，20s 兜底）；`plugin/main.mjs` 把其追加到 startup hijack 的 `Page.addScriptToEvaluateOnNewDocument` source，并在 bootstrap 前幂等补装、注入成功/失败后 `hideBootMask(wc)`；`plugin/bootstrap-multi.js` 按插件评估进度调用 `progress(done,total)`。
- 打包：`scripts/pack.mjs` RUNTIME_FILES 加入 `boot-mask.js`。
- 实机：重启 OO 后 loaded5，mask hidden；强制 reload：1.275s 看到 `正在加载插件…`（visible），历史记录 0/5→1/5→2/5→3/5→4/5→5/5，3.411s 后 `hideReason=done` 并移除 DOM；之后 loaded5。截图 `runtime/oo-compat/screens/oo-boot-mask.png`。
- 测试：`npm run check` 通过；`npm test` 38 pass；新增 `test/boot-mask.test.mjs`。未 bump 版本 / 未重新打包。


## 后续（未发布，2026-12-22）：app.bootMask 设置

- OO `plugin/main.mjs` 从 `%LOCALAPPDATA%/ExtraNCM/config.json` 读 `app.bootMask`，以 `window.__OO_BOOT_MASK_SETTINGS__` 注入；`plugin/boot-mask-config.mjs` 归一化。
- 实机：自定义背景 #123456 / 文字 #ffffff / 转圈 #ff8800 / data 图 / Microsoft YaHei → 计算样式一致，history 0/5→5/5，3.4s 后 hidden；`enabled=false` 不创建遮罩（shownAt 0）；恢复默认后 visible→hidden、loaded5。详见主仓 `docs/boot-mask-settings-evidence.md` 与 `runtime/bootmask-settings-smoke-oo.json`。
- `npm test` 39 pass；未 bump 版本。


## 第二轮（未发布，2026-12-22）

- `app.bootMask` 新增 `spinnerImage`、`showSpinner`、`position`；`backgroundImage`/`spinnerImage` 支持本地绝对路径（≤8MB，转 data URL）。
- 初版误把「显示加载进度条」做成 n/N 文案开关（`showProgress`）；已按用户澄清改为 `showSpinner`：false 只隐藏转圈/动图，n/N 文案继续更新。
- OO 实机（`showSpinner:false` + spinnerImage 本地 GIF）：mask children=`STYLE,DIV`，无 img，history 0/5→5/5；1.2s visible、3.4s hidden、loaded5。官方实机（同设置）：children=`STYLE,DIV`，随后文本 `正在加载插件 0/2…`。
- 恢复默认后 config `showSpinner:true, position:center, spinnerImage:""`；OO 重载 children=`STYLE,DIV,DIV`（转圈恢复）并 hidden、loaded5。
- 截图 `runtime/oo-compat/screens/bootmask-settings-v2-preview.jpg`；证据 `runtime/bootmask-v3-smoke-oo.json` / `bootmask-v3-smoke-official.json`。
- 测试：adapter 39 pass。

## 第三轮（未发布，2026-12-22）

- 开关名「加载动画」；右下角改用 `flex-direction:row-reverse; justify-content:flex-start; align-items:flex-end`，文案在左、加载动画在最右并底对齐；新增 `scalePercent` 50–200%（默认100）缩放动画与文字。
- OO 150% + bottom-right：fontSize 19.5px、spinner rect x987,w42（右边 1029 = innerWidth1057-28），text x841,w131，底边对齐；scroll 0/5→5/5、hidden、loaded5。截图 `runtime/oo-compat/screens/bootmask-v4-bottomright-150.png`。官方 150% 捕获 `正在加载插件 2/2…`。
- 恢复默认 → scale 100、position center；config 验证通过。

## 第四轮（未发布，2026-12-22）

- bottom-right 用 content 行包裹（row-reverse）+ align-items:center 让文本与动画中轴对齐；mask justify/align flex-end。
- 新增 `backgroundBlur`（背景层 blur(14px)+scale(1.08)）与 `backgroundDim`（rgba(0,0,0,0.35)）开关。
- OO 150% 实机：spinner cy=607、text cy=607，bg filter=blur(14px), transform=matrix(1.08…), dim rgba(0,0,0,0.35)；截图 `runtime/oo-compat/screens/bootmask-v5-blur-dim-centered.png`。官方 cy=705 相同、content ai=center。
- 恢复默认后 backgroundBlur=false, backgroundDim=false, position=center, scalePercent=100。

## 第五轮（未发布，2026-12-22）

- `backgroundBlur` / `backgroundDim` 仅在有效 `backgroundImage` 时可为 true；adapter normalize 强制 gate，runtime dim layer 也检查 backgroundImage。
- 主仓 UI 实机：无背景图 → 两 switch disabled；输入背景路径 → 启用；清空背景 → 自动 checked=false + disabled（未保存）。主仓/ adapter tests 247 / 39 pass。

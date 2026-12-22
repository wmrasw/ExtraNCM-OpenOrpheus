# ExtraNCM OpenOrpheus 0.1.0-alpha.15（2026-12-22）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.15 （2026-12-22T12:48:28Z，tag `v0.1.0-alpha.15` → `7b8f4b1`）

OO main 启动遮罩接入 ExtraNCM 管理器的 `app.bootMask` 外观设置。

## 新增

- 读取 `app.bootMask`：enabled、背景 / 文字 / 转圈色、backgroundImage、spinnerImage、fontFamily、showSpinner、position、scalePercent、backgroundBlur、backgroundDim。
- 本地背景图 / 动图路径由 adapter 转 data URL 后随 pre-document source 注入；支持 PNG/JPG/WebP/GIF/BMP/APNG，≤8MB。
- 右下角模式：文案在左、加载动画在最右，text/animation 中轴对齐；缩放比例 50–200%；背景模糊 / 压暗仅在设置背景图后启用。
- 加载动画开关（showSpinner）只隐藏转圈 / 动图，n/N 文案照常显示。
- `plugin/boot-mask-config.mjs` 归一化与默认值；`scripts/pack.mjs` 已加入 RUNTIME_FILES。

## 验证

- `npm test` 39 pass；`npm run check` / `check:links` 通过。
- OO 实机：custom 150% + bottom-right → 文案/spinner 中轴对齐（cy=607），spinner 在文字右侧，n/N 0/5→5/5，hidden 后 loaded5；背景模糊 blur(14px) + 压暗 rgba(0,0,0,0.35)。
- 官方 + OO 实机：showSpinner=false 无转圈/无 img，n/N 继续更新；恢复默认后 spinner 恢复。
- 本机升级 smoke（主仓 1.1.11 candidate）：clean alpha.14 zip → loaded5 基线，覆盖 alpha.15 zip 并重启 OO → adapter 0.1.0-alpha.15、loaded5/injected=true；默认 boot mask history 0/5→5/5 hidden。

## 资产

- `dist/extrancm-openorheus-0.1.0-alpha.15.zip` — 73,684 bytes, 22 files, sha256 `4e95fd758ef33307ea0ab191fb92995c8b6d797cdbc548dd8910a2285e699df9`。
- `dist/extrancm-openorheus-0.1.0-alpha.15.zip.sha256` / `.manifest.json`。

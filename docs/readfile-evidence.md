# `betterncm.fs.readFile` 兼容修复证据（post-alpha.7，未发版）

> 日期：2026-12-20 20:05–20:12（Asia/Shanghai）
> 环境：Windows x64 · Open Orpheus 0.22.3 / Electron 45.7.0 · payload 3.1.44.205670 · ExtraNCM 1.1.5 · adapter source 0.1.0-alpha.7 + patch

## 问题

- `ncm-better-mv` 1.2.0 的设置页「场景」预览为空白灰块。
- 实测：修复前 132 个 `<img>` 的 `src` 都为空，部分 CSS 为 `url("undefined")`；插件用 `betterncm.fs.readFile(path).arrayBuffer()` 读 `previews/*.webp`。
- live 页面中 `typeof betterncm.fs.readFile === "undefined"`；`betterncm.fs.mountFile(previewPath)` 却已能返回 `data:image/webp;base64,…`（23,031 字符），且插件包有 48 个 `previews/*.webp`。

## 规范对照

- 官方 ExtraNCM v1 运行时：`src/page/runtime/betterncm.js` 的 `bt.fs.readFile` 调 `hostPost("/api/fs/readFileBase64")`，`atob` → `Uint8Array` → `new Blob([bytes])`；契约见 `docs/plugin/api-coverage.md`：`readFile` 返回 Blob，v1 允许任意绝对路径。
- 本轮未改 bridge 白名单：复用 OO 已有的 `mountFile` bridge（内部 `bridgePath` + `fs.promises.readFile` → data URL），在页面侧解 data URL 的 base64 并返回 `Blob`。

## 代码

- `plugin/bootstrap-multi.js`: 新增 `dataUrlToBlob(dataUrl)` 与 `fileSystem.readFile(p)`；`readFile(p)` = `bridgeRequest("mountFile", [String(p)]).then(dataUrlToBlob)`。
- `test/bootstrap-readfile.test.mjs`: 校验 bridge 接线 + data URL → Blob/bytes 解码（错误 data URL 报错）。
- 未改 main 进程；未添加 `writeFile` / `unzip` / `app.exec`。

## 实机验证

- 将修好的 `bootstrap-multi.js` 复制到已安装兼容层目录，调 `/api/open-orpheus/action {action:"reload"}`；overview 新注入 `at=2026-12-20T12:05:12.501Z`，loaded 5、`errorCount=0`、`runtimeErrors=[]`。
- live：`typeof betterncm.fs.readFile === "function"`；`await betterncm.fs.readFile(".../previews/aurora.webp")` → Blob 17,256 B；`arrayBuffer()` 首 4 字节 `82,73,70,70`（RIFF）。
- 打开 BetterMV 设置（`open-config`，`已加载 · 配置界面已挂载`）1.5s 后：131 个 `<img>` 中 62 个 `src` 为 `blob:`，130 个 `naturalWidth>0`；4 张场景封面已显示（截图 `runtime/oo-compat/screens/bettermv-config-after-readfile.png`）。修复前为 132 张全空。
- adapter `npm test` 14 pass（原 13 + 新 1）；`npm run check` 0 fail。

## 状态

- 源码已改并测试；**尚未 bump 版本、尚未打新 tag / 发新 zip**。本机已临时替换已安装兼容层目录的 `bootstrap-multi.js`。
- 仍待处理：`fs.writeFile` / `fs.unzip`（对齐包/模型二进制读写）与 `app.exec`（Python 对齐、OBS）仍是 undefined；`app.readConfig/writeConfig` 也未实现（AdvancedPlayBar 有 localStorage fallback，未失败）。

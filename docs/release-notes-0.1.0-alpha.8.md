# ExtraNCM OpenOrpheus 0.1.0-alpha.8（2026-12-20）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.8 · 发布于 2026-12-20T12:29:16Z

补齐 v1 常用 fs / app 兼容 API，并修复 BetterMV 在 OO 中场景预览空白。

## fs.readFile → BetterMV 场景预览

- 新增 `betterncm.fs.readFile(path)`：返回 `Promise<Blob>`；复用现有 `mountFile` bridge 的 data URL → `atob` → `Uint8Array` → `new Blob([bytes])`（对齐官方 `readFileBase64` → Blob 语义）。
- 修复 `ncm-better-mv 1.2.0` 设置页「场景」预览空白：修复前 DOM 132 个 `<img>` 全无 src、CSS 为 `url("undefined")`；修复后 131 个 img 中 62 个 `blob:` src、130 个 `naturalWidth>0`，4 张场景封面恢复。
- 实机：`fs.readFile(".../previews/aurora.webp")` 返回 17,256 B Blob，前 4 字节 `82,73,70,70`（RIFF）。

## fs.writeFile / fs.unzip / app.exec（按官方 ExtraNCM v1）

- **`fs.writeFile(p, c)`**：string → `writeFileText`；Blob / ArrayBuffer / ArrayBufferView → base64 bridge → main 临时文件 + rename；上限 768 MiB；自动创建父目录；无效内容返回 `false`。
- **`fs.unzip(zip, dest?)`**：默认目标 `<zip>_extracted/`；新增 `plugin/zip-utils.mjs`，`safeEntryRel` 拒绝绝对路径 / 盘符 / `..`；沿用官方上限 64 MiB 压缩包 / 4096 entries / 单文件 64 MiB / 解压总计 256 MiB。
- **`app.exec(cmd, elevate, showWindow)`**：`child_process.exec`、`windowsHide: !showWindow`、`maxBuffer` 1 MiB、stdout/stderr drain、无 timeout（后台 daemon）、spawn 成功返回 `true`、异常 `false`；`elevate` 与官方一样忽略。
- `writeFileText` 同步补上自动创建父目录，对齐官方 atomic write 的 mkdir 行为。

## 验证

- 实机：Open Orpheus 0.22.3 / Electron 45.7.0 / payload 3.1.44.205670 / ExtraNCM 1.1.5。restart 后 loaded 5、errorCount=0、runtimeErrors=[]。
- `writeFile`：string → `hello-string`；Blob → `1,2,3,250`；Uint8Array → `9,8,7`；ArrayBuffer → `4,5,6`；invalid → `false`；不存在嵌套目录自动创建。
- `unzip`：fixture 的 `hello.txt` 与 `nested/data.bin` 内容/字节正确；`../escape.txt` zip-slip 被拒。
- `app.exec`：`cmd /c echo exec-ok> …` 返回 true，700ms 后读回 `exec-ok\r\n`。
- adapter `npm test`：**19 pass**（新增 zip-utils 2 + bootstrap API/limit 3）；`npm run check` / `check:links` 通过。
- 修复后 5 插件隔离回归：5/5 单独 loaded 1/1、onConfig 5/5 挂载、最后恢复 loaded 5；快速连续 reload 10+ 次后出现的 3–6 条 `unhandledrejection` 是网易云首页接口 `405 操作频繁，请稍候再试` 的 `responseError`（外部限流），不是兼容层错误。

## 仍未包含 / 已知

- `app.readConfig` / `app.writeConfig` 仍未补（当前 5 插件没有因它失败；AdvancedPlayBar 有 localStorage fallback）。
- BetterMV「对齐包」真实 490 MB 下载流程未跑；本轮以 fixture 验证 writeFile / unzip / exec 语义。
- 无 `incompatibleWith` 提示；v2 不在 OO 支持范围。

## 资产

- `dist/extrancm-openorheus-0.1.0-alpha.8.zip` — 62,441 bytes, 18 files, sha256 `1a1df4484ecedc869595ee1413d8953f9ebbeb04c596c9db46542e53daeb200c`。
- `dist/extrancm-openorheus-0.1.0-alpha.8.zip.sha256` / `.manifest.json`（`package.json` / `plugin/metadata.json` 均为 0.1.0-alpha.8）。

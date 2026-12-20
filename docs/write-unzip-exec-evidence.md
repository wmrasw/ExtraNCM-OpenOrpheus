# `fs.writeFile` / `fs.unzip` / `app.exec` 兼容补全证据（post-alpha.7，未发版）

> 日期：2026-12-20 20:14–20:23（Asia/Shanghai）
> 环境：Windows x64 · Open Orpheus 0.22.3 / Electron 45.7.0 · payload 3.1.44.205670 · ExtraNCM 1.1.5 · adapter source 0.1.0-alpha.7 + patch

## 实现对照（参考官方 ExtraNCM v1）

- `fs.writeFile`：string → 现有 `writeFileText`；Blob / ArrayBuffer / ArrayBufferView → 页面侧 base64 → main bridge `writeFileBase64` → mkdir 父目录 → 临时文件写入 + rename；上限 768 MiB；无效内容返回 `false`；成功 `true`。
- `fs.unzip(zip, dest?)`：默认 `dest = zip + "_extracted/"`；新增 `plugin/zip-utils.mjs`（从 main 抽出 ZIP 解析并加安全校验）：`safeEntryRel` 拒绝绝对路径/盘符/`..`；上限沿用官方默认 64 MiB 压缩包 / 4096 entries / 单文件 64 MiB / 解压总计 256 MiB。
- `app.exec(cmd, elevate, showWindow)`：main `child_process.exec`；`windowsHide: !showWindow`；`maxBuffer: 1 MiB`；stdout/stderr drain；**无 timeout**（保留长驻 daemon）；spawn 即 `true`、异常 `false`；`elevate` 与官方一样忽略（不弹 UAC）。
- 未新增 v2 支持；这些是 v1 兼容 API。`app.readConfig/writeConfig` 本轮仍未补。

## 实机验证

- 更新本机已安装兼容层目录的 `main.mjs` / `bootstrap-multi.js` / `zip-utils.mjs`，调 `/api/open-orpheus/action {action:"restart"}`；最终注入 `at=2026-12-20T12:18:13.204Z`，loaded 5、`errorCount=0`、`runtimeErrors=[]`。
- 三个 API 均为 function。
- `fs.writeFile`：string → 读回 `hello-string`；Blob 4 字节 → 读回 `1,2,3,250`；Uint8Array → `9,8,7`；ArrayBuffer → 4,5,6；无效对象 → `false`；`writeFile` 对不存在的嵌套目录（`new/deep/n.txt`）自动创建父目录并读回 `nested-ok`（对齐官方 atomic write 的 mkdir 行为）。
- `fs.unzip`：测试 zip 的 `hello.txt` 与 `nested/data.bin` 正确写盘/读回；zip-slip `../escape.txt` 被拒（`压缩包包含非法路径: ../escape.txt`）；单元测试另覆盖大小/数量上限。
- `app.exec`：`cmd /c echo exec-ok> <smoke>/exec.txt` 返回 `true`，700 ms 后读回 `exec-ok
`。
- 临时 smoke 目录成功写入后已 `fs.remove`；所有 5 插件保持加载，`errorCount=0`。
- adapter `npm test` **19 pass**（新增 5 个：zip utils 2 + bootstrap API/limit 3）；`npm run check` 通过。

## 文件

- `plugin/zip-utils.mjs`（新；加入 `scripts/pack.mjs` RUNTIME_FILES）
- `plugin/main.mjs`：新增 bridge `writeFileBase64` / `unzip` / `exec`；原 main 内 `readZipEntries` 移到 zip-utils。
- `plugin/bootstrap-multi.js`：新增 `bytesToBase64` / `writeBytes`、`fs.writeFile`、`fs.unzip`、`app.exec`。
- `test/zip-utils.test.mjs`、`test/bootstrap-compat-apis.test.mjs`。

## 状态

- 源码完成并实机通过；**未 bump 版本 / 未重新打包 / 未发版**。本机已安装目录已临时覆盖。

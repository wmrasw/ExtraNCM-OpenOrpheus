# ExtraNCM OpenOrpheus 0.2.2（2026-12-30）

**0.2.1 的 v1 兼容修复补丁（非预发布）。**

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.2

接续 0.2.1；目标不变：Open Orpheus 0.22.3 / 0.22.4 / Electron 45.7.0 / Windows x64、payload 3.1.44.205670、v2 兼容基线 ExtraNCM 1.1.34。

## 变更

- **v1 fs bridge 数据根对齐**：async/sync `fs` 桥的相对路径统一按 `app.getPath('userData')`（即 `betterncm.app.getDataPath()`）解析，不再依赖 Electron cwd；绝对路径保持不变；`openFileDialog` 初始目录同样按数据根解析。新增纯模块 `plugin/v1-bridge.mjs`。
- **v1 `app.exec` 子进程环境**：注入 `BETTERNCM_PROFILE=<userData>`，让 skyline-lyric 等伴生程序与插件 `getDataPath()` 指向同一数据目录；同时补齐 Windows 平台变量 `SystemRoot`/`SystemDrive`/`ProgramData`（OO 插件进程环境缺少 `SystemRoot`/`SystemDrive`，缺失 `SystemRoot` 会使 WebView2 `overlay.exe` 启动失败；缺失 `SystemDrive` 会触发 `%SystemDrive%` 相对路径缓存目录问题）。新增纯模块 `plugin/platform-env.mjs`。
- **v2 `ctx.process.spawn` 环境白名单**：新增 `SystemDrive`/`ProgramData`，并复用 Windows 平台变量兜底；仍不继承其他环境变量或 `BETTERNCM_PROFILE`。
- **测试/打包**：新增 `test/v1-bridge.test.mjs`、扩展 `test/v2-process.test.mjs`（共 5 项新回归）；`scripts/pack.mjs` allowlist 纳入 `v1-bridge.mjs` 与 `platform-env.mjs`。
- 无新增权限/API；v2 baseline 保持 1.1.34；Open Orpheus/payload 目标不变。

## 安装 / 更新

通过 ExtraNCM 主管理器：设置 → 管理模式「Open Orpheus」→「兼容层」页；未安装用 「安装最新版本 v0.2.2」，旧版用 「更新到 v0.2.2」，或本地 zip。手动安装与卸载见 https://github.com/wmrasw/ExtraNCM-OpenOrpheus/blob/master/docs/install.md 。

## 验证

- adapter **109 pass**；`npm run check`（70 文件 0 失败）、`npm run check:links`（10 文件）；`npm run pack` 生成 0.2.2 资产。
- 0.2.2 zip：139,275 B / 43 files / sha256 `29e058083b75d3ba1adae91f40472e41dbf22a864217805cd8aed9e0f8e4dfc4`；manifest 4,511 B；`.zip.sha256` 96 B。
- **OO 0.22.4 真机**（Windows 11 x64，真实 OO 数据目录，补丁版 adapter + 临时加入 skyline-lyric 0.1.1，测试后清理）：guard ok（0.22.4 / Electron 45.7.0 / 3.1.44.205670）；v1 loaded 6（含 `skyline-lyric`），runtimeErrors `[]`；配置页点击「启动天际屏」→「已启动（端口 62378）」；`port.json` 与 `skyline.log` 位于 `%APPDATA%\open-orpheus\userdata\skyline-overlay\`，`/health` HTTP 200，`overlay.exe` 进程存活；`C:\betterncm` 与 OO cwd 均无残留，无 `%SystemDrive%` 目录；`app.exec` 子进程环境确认含 `SYSTEMROOT=C:\WINDOWS`、`SYSTEMDRIVE=C:`、`PROGRAMDATA`、`BETTERNCM_PROFILE=<userData>`。
- **已知上游限制**：skyline-lyric 0.1.1 的 `overlay.exe` 在收到插件心跳后会检查 `cloudmusic.exe`/`cloudmusicn.exe`；Open Orpheus 宿主为 `open-orpheus.exe`，因此 overlay 会在启动/连接成功后自行退出并移除 `port.json`（实机已复现，源码确认）。本次修复解决 bridge 数据根与子进程环境导致的启动/寻址问题；持久悬浮窗需上游插件放宽宿主进程检查，适配层不伪造网易云进程。
- 0.2.0 / 0.2.1 的既有验收继续适用；本版未重做全新 OS profile 的完整安装/卸载验收。

## 资产

- `extrancm-openorheus-0.2.2.zip` — 139,275 B / 43 files / sha256 `29e058083b75d3ba1adae91f40472e41dbf22a864217805cd8aed9e0f8e4dfc4`
- `extrancm-openorheus-0.2.2.zip.sha256`
- `extrancm-openorheus-0.2.2.manifest.json`

## 发布后

- GitHub release `v0.2.2`：isPrerelease=false / isDraft=false / latest=true；tag → `549a8c9`；publishedAt `2026-12-30T09:17:51Z`。
- 资产：zip 139,275 B / sha256 `29e05808…`；manifest 4,511 B / sha256 `f4ac0ab4…`；sha256 文件 96 B / sha256 `9912a5fe…`；下载复核一致。

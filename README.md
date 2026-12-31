<div align="center">

# ExtraNCM-OpenOrpheus

**Open Orpheus 上的 ExtraNCM 兼容层（v1 + v2）— 0.3.0**

独立兼容层仓 · [0.3.0 release](https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.3.0) · 不进入 ExtraNCM 1.x 主线

[主仓库](https://github.com/wmrasw/ExtraNCM) · [文档索引](docs/README.md)

</div>

> [!IMPORTANT]
> 这是主仓库 ExtraNCM 的独立兼容层仓，不是网易云音乐官方客户端版 ExtraNCM 的发行物。**0.2.0 是首个非预发布版本；当前 0.3.0 为 Open Orpheus 启动计数与配置页版本（启动遮罩计数含 v2、配置页 6/6 与 GitHub 仓库按钮；v2 基线仍为 ExtraNCM 1.1.45；2027-01-01 发布）；0.2.5 为 v2 音频版本（`ctx.audio.openFFT`/`openStream`，v2 基线 ExtraNCM 1.1.45；2026-12-31 发布）；0.2.4 为 overlay 多 owner 对齐（v2 基线 1.1.44）**：支持范围限定 Open Orpheus 0.22.3/0.22.4、Windows x64、payload 3.1.44.205670；不承诺 1.x 全量 BetterNCM 兼容。安装、更新与插件市场走 ExtraNCM 主管理器的 Open Orpheus 模式（本仓不单独发 installer）。0.3.0 依赖主仓 ExtraNCM 1.1.45+（`audio.stream` 权限）；建议主仓 1.2.2+（兼容性预检已识别 0.3.0 基线 1.1.45）。

## 这是什么

把 ExtraNCM 的 BetterNCM v1/v2 兼容思路带到 **Open Orpheus** 这个 Electron 新宿主的独立兼容层。主仓库保留研究记录与 PoC 归档；本仓库承接兼容层的版本化发布，但不把适配器并回 ExtraNCM 1.x 主线。

## 当前状态

| 项 | 状态 |
| --- | --- |
| 阶段 | **0.3.0**（2027-01-01：启动遮罩进度计数含 v2（5 个 v1 + 1 个 v2 → `x/6`）、配置页「已加载插件」聚合 v1+v2（6/6）并列出 v2 插件与错误、配置页右上角 GitHub 仓库按钮；无额外启动等待；v2 基线保持 ExtraNCM 1.1.45）；上一版 **0.2.5**（v2 音频 `openFFT`/`openStream`、`audio.stream`，基线 1.1.45，2026-12-31） |
| v2 兼容 | v2 loader / ctx.theme / ctx.menu / config.schema / config.page / ctx.assets.url / events+ncm / 权限 host / secrets / pages+layers / overlay（多 owner page + 旧文本共存）/ process（限定支持）/ `ctx.audio.openFFT`+`openStream`（默认 `source:'netease'` 走 OO Player PCM honeypot 只取 OO 自身音频；`source:'system'` 走系统 loopback；`audio.fft`/`audio.stream` 已支持；限制见 [0.2.5 release notes](docs/release-notes-0.2.5.md)）；0.3.0 未改 v2 API/权限/基线 |
| 目标宿主 | Open Orpheus 0.22.3 / 0.22.4 / Electron 45.7.0 / Windows x64 |
| 目标页面 payload | 3.1.44.205670 |
| 可安装产物 | `dist/extrancm-openorheus-0.3.0.zip`（`npm run pack`；有 sha256 + manifest）；dev 脚本仍保留 |
| 安装/更新 | ExtraNCM 主管理器 → 设置 → 管理模式「Open Orpheus」→「兼容层」页：本地 zip 或 GitHub release 检查更新；OO 插件市场/插件页复用主管理器。本仓不单独发 installer。当前 release 为 0.3.0；声明 `audio.stream` 的插件需主仓 ExtraNCM 1.1.45+（已发布），建议管理器 1.2.2+（兼容性预检识别 0.3.0） |
| 支持承诺 | 0.2.x/0.3.x 限定支持：OO 0.22.3/0.22.4 + Windows x64 + payload 3.1.44.205670；范围与已知边界见 [docs/scope.md](docs/scope.md)，不是 1.x 全量承诺。0.3.0 不改变 v2 基线（1.1.45），仅修正 OO 启动计数与配置页；0.2.5 音频依赖 OO 0.22.x 内部 `window.channel`/`audioplayer.*` 与主仓 ExtraNCM 1.1.45 |

## 安装 / 更新

在 ExtraNCM 主管理器里：设置 → 管理模式「Open Orpheus」→「兼容层」页。

- 点「检查更新」只会查询最新 release，不会开始安装；
- 未安装时用「安装最新版本 v0.3.0」；已有旧版时用「更新到 v0.3.0」；也可用「从本地 ZIP 安装…」选择 zip；
- 0.3.0 依赖主仓 ExtraNCM 1.1.45+（2026-12-31 已发布）识别 `audio.stream` 权限；建议主管理器 1.2.2+（2027-01-01，兼容性预检已识别 0.3.0 基线 1.1.45）；1.1.44 管理器会拒绝声明 `audio.stream` 权限的 v2 插件；
- 安装/更新/卸载后需完整退出并重启 Open Orpheus；
- 手动解压 zip 的备选方式会绕过主管理器校验，只在管理器不可用时使用。

完整步骤、用户插件目录与版本守卫见 [docs/install.md](docs/install.md)。

## 环境探测（v1）

v1 插件可读取只读快照 `betterncm.env`：

```js
{
  framework: 'extrancm',
  frameworkVersion: '0.3.0', // 本仓适配层版本
  host: 'open-orpheus',
  hostVersion: '0.22.4',
  adapterVersion: '0.3.0'
}
```

对象 `Object.freeze`；官方 ExtraNCM 的 `betterncm.env` 为同样形状，但 `host: 'ncm'`、`hostVersion` 为客户端版本。用于宿主差异分支，不替代能力 feature-detect。

## 能力概览

- v1：`betterncm` 基线、ncm、fs/fetch 桥、多插件加载/生命周期、配置宿主、cleanup、依赖排序；hijack（startup pre-script + webpackJsonp accessor、manifest 版本门/URL 前缀/动作、builtin 展开）；RNP now-playing + 55 行歌词；多页面 injects、extra page startup hijack、boot mask；`betterncm.env`；`app.readConfig`；v1 fs 相对路径按 `app.getDataPath()` 数据根解析，`app.exec` 子进程注入 `BETTERNCM_PROFILE` 并补齐 Windows 平台变量 / `app.writeConfig` 等 v1 API 补齐。
- v2：独立 manifest 校验与 loader（`manifest_version: 2`、严格 semver、`engines.extrancm` 基线 **1.1.45**）；`ctx.theme`、`ctx.menu`、`config.schema`、`config.page`、`ctx.assets.url`、`ctx.events` / `ctx.ncm`、`ctx.pages` / `ctx.layers`、overlay（page 多 owner + 旧文本单实例共存）、process 与权限 host（`files` / `net.fetch` / `local.net` / `secrets` / `process.spawn` / `helper.overlay` / `audio.fft` / `audio.stream`）、`ctx.audio.openFFT` / `openStream`（OO 音频；默认 `source:'netease'` 只取 OO Player 自身，`source:'system'` 抓全系统；详见 [0.2.5 release notes](docs/release-notes-0.2.5.md)）。
- v1 `incompatibleWith`（含旧 `incompatible`）作者声明已由主管理器在 Open Orpheus 模式显示为提示，不阻止启用/禁用。

更早的 alpha 里程碑、逐项证据与验收记录已移入内部归档，不随仓库发布；`docs/` 只保留公开文档（见 [docs/README.md](docs/README.md)）。

## 控制通道与主管理器

兼容层激活后在 Open Orpheus 内启动带随机 token 的 loopback control channel（`plugin/control-server.mjs`），提供：

- 健康与状态：`GET /v1/health`（含 capabilities）；
- 页面/生命周期动作：reload、pluginToggle（`/v1/actions/plugin-enabled`）、open-config（打开兼容层配置宿主）、restart（重启 Open Orpheus）；
- v2 数据面：`pluginConfigSave`（`POST /v1/actions/plugin-config`，配置保存）、`pluginSecrets`（`/v1/actions/plugin-secrets`）、`pluginAssets`（`/v1/assets/<capability>/<path>`）、`pluginStorageCleanup`（`/v1/actions/cleanup-storage-keys`）、`pluginUninstall`（`/v1/actions/uninstall-plugin`，卸载清理）。

`/v1/health` 的 `capabilities` 会报告 `reload` / `pluginToggle` / `pluginConfig`（open-config）/ `pluginConfigSave` / `pluginSecrets` / `pluginAssets` / `pluginUninstall` / `pluginStorageCleanup` / `restart`。

主 ExtraNCM 管理器通过此 control channel 调用配置保存与卸载清理等动作。本地 zip 的检查/安装、版本检查、OO 插件市场与插件管理由主管理器的 Open Orpheus 模式 API 负责，不经过 control channel；control 不可达时回退只读快照。

## 版本记录

- **0.3.0（2027-01-01，OO 启动计数与配置页）**：启动遮罩进度总数改为 v1 + v2（原只按 v1 计算，6 个插件显示 `5/5` → 现在 `x/6`，v2 完成后 `6/6`）；v1 与 v2 均为内嵌源码同步加载，不增加等待（实测 `0/6→5/6` 约 0.62s，等待无意义）；配置页「已加载插件」聚合 v1+v2（`5/5` → `6/6`），插件列表与「待处理问题」纳入 v2 插件/错误；配置页右上角新增 GitHub 仓库图标按钮（`open-repo` → `shell.openExternal`，仅接受 `https://github.com/<owner>/<repo>` 形式的 `metadata.homepage`，否则回退本仓）；未加 i 关于按钮（详情外壳与配置页头部已有名称/版本/作者/简介）；v2 基线/权限/API 不变。详见 [0.3.0 release notes](docs/release-notes-0.3.0.md)。
- **0.2.5（2026-12-31，v2 音频）**
- **0.2.4（2026-12-31，overlay 多 owner 对齐）**：Electron overlay 对齐主仓 ExtraNCM 1.1.44 语义——page 多 owner 并存（每 owner ≤4、全局 ≤8）、page 与旧文本 overlay 共存（旧文本仍单实例、按 owner 校验/关闭）、无文本 `hide()/setClickThrough()` no-op、`update()` 无文本可创建并占用、owner 精确关闭与跨 owner 拒绝；v2 兼容基线 1.1.34 → **1.1.44**；`audio.fft` / 网易云进程 loopback 仍未支持。详见 [0.2.4 release notes](docs/release-notes-0.2.4.md)。
- **0.2.3（2026-12-30，插件卡图标补丁）**：为适配器补充 ExtraNCM 图标（`plugin/assets/icon.png`，metadata `icon` 字段，打包白名单纳入）；Open Orpheus 插件管理页不再显示默认方块图标。无运行时行为变化；详见 [0.2.3 release notes](docs/release-notes-0.2.3.md)。
- **0.2.2（2026-12-30，v1 兼容修复）**：v1 fs 相对路径按 `app.getDataPath()` 数据根解析；`app.exec` 注入 `BETTERNCM_PROFILE` 并补齐 `SystemRoot`/`SystemDrive`/`ProgramData`；v2 `process.spawn` 环境白名单补 `SystemDrive`/`ProgramData` 与平台变量兜底；详见 [0.2.2 release notes](docs/release-notes-0.2.2.md)。
- **0.2.1（2026-12-29，维护补丁）**：同步 main 1.1.35 的 `ctx.menu.setIconColor(null)` 清除修复；非 alpha metadata 描述/文档整理；详见 [0.2.1 release notes](docs/release-notes-0.2.1.md)。
- **0.2.0（2026-12-28，首个非预发布）**：v2 `engines.extrancm` 兼容基线 1.1.25 → **1.1.34**（含 ctx.menu / overlay / 1.1.32–1.1.34 收口）；自 0.2.0-alpha.1 起的全部 v2 能力汇入本版。详见 [0.2.0 release notes](docs/release-notes-0.2.0.md)。
- 0.1.0-alpha.1 – 0.1.0-alpha.18、0.2.0-alpha.1 – 0.2.0-alpha.10 的历史发布说明、验收与证据在内部归档（不随仓库发布）；已发布 tag 与资产仍见 [Releases](https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases)。

## 已知边界

- Hijack 依赖 startup reload + `webpackJsonp.push` accessor + 当前 payload，版本变化可能失效；
- 本仓不单独构建 installer / 市场 / 自动更新器；这些由主 ExtraNCM 管理器提供：安装器可选 Open Orpheus 宿主，设置 → 管理模式「Open Orpheus」→「兼容层」页支持本地 zip 与 GitHub release 检查更新，插件/市场页复用。Open Orpheus 只在启动时扫描插件，安装/更新后需完整重启；无 dry-run/回滚；完整 v1 hijacks 规则未实现；
- `wrap-export` 未做；RNP core 规则无匹配；`onProcessLyrics` 未触发；1057px 宽下 RNP 版面裁切；
- 0.2.0 验收是已有 profile 的覆盖升级；0.2.1 沿用同基线；0.2.3 仅新增插件卡图标；0.2.4 对齐 overlay 多 owner/共存语义并提升 v2 基线到 1.1.44（单元/VM 覆盖 + OO 0.22.4 隔离 profile 真机：overlay-board 双 page 与第二 owner page、legacy 文本共存，owner 精确关闭；沿用 0.2.2 v1 bridge/子进程环境修复与 OO 0.22.4 skyline-lyric 启动/连接/健康实机验证）；0.2.5 完成 v2 音频单元/VM 覆盖与 OO 0.22.4 隔离 profile 真机（OO-only netease 源与外部 440Hz 隔离、system 源、多订阅、source 冲突、禁用清理；见 [0.2.5 release notes](docs/release-notes-0.2.5.md)）；未重做完整 OS profile 验收；全新 OS profile 的安装/卸载全流程未做（见 [docs/scope.md](docs/scope.md) 验收项）；
- 0.2.5 音频边界：不打包 helper、无进程树 loopback（`source:'netease'` 只取 OO Player 自身，不是 `cloudmusic.exe` 进程树）；依赖 OO 内部 `window.channel`/`audioplayer.*`/`pcm-honeypot`（0.22.4 验证，未来 OO 升级可能变化）；honeypot 固定 3200 帧/块（约 66.7ms，`chunkMs` 为目标、FFT 实际约 15Hz 上限），`source:'system'` 为全系统输出；`meta.at` 为接收时间；`audio.stream` 需主仓 1.1.45+ 管理器；详见 [0.2.5 release notes](docs/release-notes-0.2.5.md)；
- v1 插件若强依赖网易云进程（如 **skyline-lyric 0.1.1** 的 `overlay.exe` 会检查 `cloudmusic.exe`/`cloudmusicn.exe`），在 OO 下 bridge/数据目录/health 已对齐、可启动并连接，但 overlay 收到心跳后会因找不到网易云进程而自行退出；适配层不伪造网易云进程，持久桌面歌词需上游插件适配；
- 已知旧错：TinyNCM `skin.ls.css` 404；MaterialYou / RNP 跨域 `getImageData` 已通过封面 CORS 适配修复（2026-12-19；2026-12-20 扩到 RNP `.n-single .cdimg img`，修复歌词颜色与进度条）；
- 启用时先 reload 已加载主页面、再等 preload bridge 就绪后注入；停用时清 listener/timer 并 reload 主页面（已实测）；已注入后的 reload 会重新走 hijack 启动 reload；
- 无官方关系：与 NetEase、Open Orpheus、BetterNCM/chromatic 均无隶属或背书。

## 仓库结构

```
plugin/    兼容层运行时源码（0.3.0 zip 的唯一内容来源）
docs/      公开文档（安装、范围、v2 范围、发布说明）
scripts/   check / check:links / install-dev / pack
test/      node --test 单测
.github/   CI
```

用户插件从 `<Open Orpheus data>/extrancm-openorheus/plugins/*.plugin` 读取（默认 `%APPDATA%\open-orpheus\extrancm-openorheus\plugins`，见 [docs/install.md](docs/install.md)）；仓库不包含第三方插件包。PoC 全量源码与证据已移入内部归档。

## 与主仓库的关系

- [ExtraNCM](https://github.com/wmrasw/ExtraNCM)：Windows 官方客户端主线，保持 1.x；
- 本仓库：Open Orpheus 兼容层，独立 issue / CI / 版本节奏；
- 早期 PoC 资料在仓外内部归档中，不属于本仓的运行时依赖；
- 内部开发资料（STATUS、roadmap、evidence、旧 alpha 发布说明）在仓外内部归档，不随仓库发布。

## 许可证

代码 Apache-2.0（见 [LICENSE](LICENSE)）；文档 CC BY 4.0（见 [LICENSE-DOCS](LICENSE-DOCS)）。提交需 DCO 签署（`git commit -s`）。

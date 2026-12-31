# 0.2.x / 0.3.x 支持范围（当前 0.3.0）

目标：一个**可安装、可禁用、可回退**的 Open Orpheus 兼容层 0.2.x（0.2.0 首个非预发布；0.2.1 为维护补丁；0.2.2 为 v1 bridge/子进程环境修复补丁；0.2.3 为插件卡图标补丁；0.2.4 为 overlay 多 owner 对齐补丁；0.2.5 为 v2 音频 `openFFT`/`openStream`；0.3.0 为启动遮罩计数含 v2、配置页 6/6 与 GitHub 仓库按钮），而不是全量 BetterNCM 承诺。

> 安装、更新与插件市场走 ExtraNCM 主管理器的 Open Orpheus 模式：安装器可选 Open Orpheus 宿主；设置 → 管理模式 →「兼容层」页支持本地 zip / GitHub release 更新；OO 插件页与市场复用主管理器。本仓只发布兼容层 zip。

## In scope

- Open Orpheus 0.22.3 / 0.22.4 / Electron 45.7.0 / Windows x64；
- 外部 main-realm 插件（现有 `plugin/` 基线）；
- 0.2.x 最新验收的 v1 插件子集（loaded5）：MaterialYouTheme 1.0.4、RefinedNowPlayingNext 3.0.2、TinyNCM 1.0.3、advanced-playbar 1.3.0、ncm-comment-filter 0.2.5；
  - 更早 M1/alpha 阶段还加载过 BGEnhanced 0.3.8、daily-recommend-history-30 2.2.1（曾 loaded6）；它们不在 0.2.x 最新验收中，只作历史 PoC 证据，不是 0.2.0 验收承诺；
- RefinedNowPlayingNext 3.0.2：只有在未启用 AppleNowPlaying 时（实测冲突；两者 manifest 未声明对方，按主仓模型不由框架兜底）；
- 主管理器提供的兼容层安装/更新/卸载、v1/v2 插件启停/配置与 OO 插件市场；版本守卫、可回退开关；
- v2 `engines.extrancm` 兼容基线 **1.1.45**（0.3.0 保持不变；0.2.5 随主仓 1.1.45 的 `audio.stream` 权限与 `openStream`/共享采集契约对齐；旧范围 `>=1.1.34`/`>=1.1.44` 仍满足）；
- v2 音频（0.2.5，页面侧）：`ctx.audio.openFFT` / `ctx.audio.openStream`，权限 `audio.fft` / `audio.stream`；默认 `source:'netease'` 通过 OO `window.channel` + Player PCM honeypot **只取 OO 自身音频**（外部应用被排除；不可用时回退 system loopback 并如实上报 `sourceUsed`/`fallback`），`source:'system'` 走 `getDisplayMedia` loopback + `MediaStreamTrackProcessor` 抓全系统；不打包 helper；详见 [release-notes-0.2.5.md](release-notes-0.2.5.md)。
- v1 manifest 的 `incompatibleWith`（含旧 `incompatible`）作者声明由主管理器在 Open Orpheus 模式显示为提示，不阻止启用/禁用。

## Out of scope

- 全部 BetterNCM 插件 / 完整 v1 API 覆盖；
- wrap-export、完整 hijacks 规则引擎、dry-run/回滚诊断；
- 跨平台；本仓不单独构建 installer / 市场 / 自动更新器（这些由主 ExtraNCM 管理器提供）；
- 自动冲突裁决/强制互斥；框架只透传作者 `incompatibleWith` 声明（不阻止启用/禁用）；
- 改动客户端/宿主本体、绕过签名/DRM/会员；
- 网易云客户端进程树 loopback / 按进程过滤（helper 进程 loopback）：OO 0.2.5 **不打包 helper**，`source:'netease'` 的语义是 OO Player 自身音频，不是 `cloudmusic.exe` 进程树，也不提供“只抓其它某进程”的过滤；`source:'system'` 为全系统输出；
- v2 音频的高级保证不在范围：Av3a 后端切换、自动重绑、seek/切歌检测、重采样、低延迟连续采样保证、多页面共享采集、系统 loopback 在 OO 最小化/隐藏窗口下的行为验证；依赖 OO 0.22.x 内部 `window.channel`/`audioplayer.*`/`pcm-honeypot`（非公开稳定插件 API，OO 升级可能变化；不可用时回退/报错）；
- `audio.stream` 权限需要主仓 ExtraNCM **1.1.45+** 管理器识别（主仓 1.1.45 已于 2026-12-31 发布，含 `audio.stream`）；
- 需要宿主进程存活检测的 v1 伴生程序：例如 skyline-lyric 0.1.1 的 `overlay.exe` 会检查 `cloudmusic.exe`/`cloudmusicn.exe`，OO 下 bridge/数据目录/health 已对齐并可启动，但 overlay 收到心跳后会自行退出；适配层不伪造网易云进程，持久桌面歌词需上游适配。

## 0.2.x / 0.3.x 验收（0.2.0 基线，0.2.1/0.2.2/0.2.3/0.2.4/0.2.5/0.3.0 沿用）

- [ ] 干净 profile 下按文档安装、启用、禁用、卸载后无残留 —— **未完成**：0.2.0 验收是已有 profile 上 0.2.0-alpha.10 → 0.2.0 覆盖升级，全新 OS profile 未做；
- [x] 不匹配的 Open Orpheus/payload 被拒绝且不会破坏宿主；
- [x] 支持插件子集加载成功，无新增 runtimeErrors（0.2.0 验收 loaded5，runtimeErrors []；早期 MaterialYou getImageData 问题已由封面 CORS 修复，不是豁免项）；
- [x] RNP now-playing 流程（Apple 未启用时）通过；
- [x] 一条回退路径：停用适配器后宿主仍正常；
- [x] 0.3.0 启动计数与配置页：启动遮罩总数 = v1 + v2（5+1 → `x/6`，v2 完成后 `6/6`；无额外等待；OO 0.22.4 隔离 profile 实测 0/6→1/6→…→5/6→6/6）；配置页「已加载插件」6/6、插件列表含 v2、「待处理问题」计入 v2 错误；右上角 GitHub 按钮（`open-repo`，homepage 白名单校验/回退）；adapter **130 pass** / check 73 文件；v2 基线保持 1.1.45；
- [x] 0.2.5 v2 音频：`plugin/v2-audio.js` + `ctx.audio.openFFT`/`openStream` + 权限 `audio.fft`/`audio.stream` + 基线 1.1.45；`test/v2-audio.test.mjs` 11 条 + 全量 **124 pass / 0 fail / 0 skipped**；OO 0.22.4 隔离 profile 真机通过：`netease` 只取 OO（外部 440Hz 同时播放时 OO 暂停 → FFT/PCM max=0；system 源抓到外部音 max≈0.28；OO 播放时 netease max≈0.48）、多订阅/节流、source 冲突、close/禁用清理、runtimeErrors `[]`；已发布 2026-12-31（前置主仓 ExtraNCM 1.1.45 已发布；证据见 [release-notes-0.2.5.md](release-notes-0.2.5.md) 与内部 `0.2.5-evidence/`）；
- [x] 0.2.4 overlay 多 owner 对齐：page 多 owner 并存（每 owner ≤4、全局 ≤8）；page 与 legacy 文本共存（文本仍单实例/按 owner 校验）；无文本 `hide()/setClickThrough()` no-op；`update()` 无文本可创建并占用；owner 精确 close / 跨 owner 拒绝；v2 基线提升 1.1.44；adapter **113 pass**；OO 0.22.4 隔离 profile 真机通过（3 个 page overlay + 1 个 legacy 文本共存、跨 owner 窗口不受关闭影响）；`audio.fft` 仍未支持（0.2.5 候选起支持 OO 侧音频）；
- [x] 0.2.3 插件卡图标：新增 `plugin/assets/icon.png` 与 metadata `icon`，打包白名单纳入；Open Orpheus 0.22.4 插件管理页显示 ExtraNCM 图标；无运行时行为变化；
- [x] 0.2.2 v1 bridge/子进程环境：async/sync fs 相对路径按 `getDataPath()` 数据根解析、`app.exec` 注入 `BETTERNCM_PROFILE` 与 Windows 平台变量、v2 spawn 平台变量兜底；OO 0.22.4 真机 skyline-lyric 0.1.1 加载/启动 overlay/`/health` 200；overlay 常驻受其自身 `cloudmusic.exe` 检查限制（见 Out of scope）。

# ExtraNCM OpenOrpheus 0.2.5（2026-12-31）

**0.2.4 之后的 v2 音频版本（非预发布）。**

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.5

接续 0.2.4；目标不变：Open Orpheus 0.22.3 / 0.22.4 / Electron 45.7.0 / Windows x64、payload 3.1.44.205670；v2 兼容基线 ExtraNCM 1.1.44 → **1.1.45**（前置主仓 ExtraNCM 1.1.45 已于 2026-12-31 发布，含 `audio.stream` 权限与 `ctx.audio.openStream`/共享采集契约）。

## 变更

- **v2 音频 API**：`ctx.audio.openFFT(options)` 与 `ctx.audio.openStream(options)` 在 Open Orpheus 适配器内实现，插件页直接订阅 OO 音频；新增权限 `audio.fft`、`audio.stream`（`v2-host-services` 支持权限与 `v2-validate` 白名单同步；此前音频插件会因权限暂未支持被 blocked）。
- **新增 `plugin/v2-audio.js`**：页面级单例共享采集（FFT/PCM 跨插件共享）、DSP、订阅与生命周期；`main.mjs` 将其注入页面，`scripts/pack.mjs` 纳入打包白名单。
- **v2 兼容基线**：`V2_EXTRA_BASELINE` 1.1.44 → **1.1.45**（0.2.5 起按 1.1.45 判定；旧插件 `>=1.1.34` / `>=1.1.44` 仍满足，`>=1.1.46` 被拒绝）。
- **权限校验**：`bootstrap-v2.js` 的 `ctx.audio.openFFT`/`openStream` 在调用时校验 manifest 权限；未声明对应权限 reject（`插件未声明权限: audio.fft` / `插件未声明权限: audio.stream`）；页面未加载音频运行时 reject `audio 运行时未加载`。`ctx.audio` 与主仓一致始终存在，便于插件 feature-detect。

## 安装 / 更新

通过 ExtraNCM 主管理器：设置 → 管理模式「Open Orpheus」→「兼容层」页；未安装用「安装最新版本 v0.2.5」，旧版用「更新到 v0.2.5」，或本地 zip。手动安装与卸载见 [install.md](install.md)。

需主管理器/主仓 ExtraNCM **1.1.45+**（识别 `audio.stream` 权限并具备同版本音频契约；1.1.44 管理器会拒绝声明 `audio.stream` 的 v2 插件）；安装/更新后需完整退出并重启 Open Orpheus。

## 采集源与语义

### `source: 'netease'`（默认，OO-only）

- OO 的 Player 位于 preload 世界（`@preload/Player` / `@preload/audioplayer`），页面主世界无其 WebAudio 图。OO 在页面主世界暴露了 `window.channel`（`contextBridge`），并提供内置 `pcm-honeypot` worklet 与 `audioplayer.enableAudioData` / `audioplayer.onAudioData` 原生回调。
- 适配器使用：
  - `window.channel.registerCall('audioplayer.onAudioData', handler)` 接收 PCM；
  - `window.channel.call('audioplayer.enableAudioData', cb, [1])` 开启、`[0]` 关闭；
  - 数据为 **Int16LE 立体声交错**，每块 **3200 帧 × 2ch × 2B = 12,800 B**（约 **66.7ms @ 48kHz**），`pts` 为播放时间轴毫秒（约每 66/67ms 递增）。
- 取的是 Player `sourceNode`（`AudioEffectManager` 之前）的原始 PCM：**只包含 OO 自己的播放音频，不混入其它应用**；暂停时仍持续收到静音帧；不受音量/音效影响；无需 helper/Native 进程。
- 结果带 `source:'netease'`、`sourceUsed:'netease'`、`fallback:false`、`sampleRate`（由 `pts`/帧数估算，典型 48000）、`channels:2`、`captureChannels:2`。

### `source: 'system'`（全系统 loopback）

- `navigator.mediaDevices.getDisplayMedia({ audio: { autoGainControl:false, echoCancellation:false, noiseSuppression:false, channelCount:2 }, video:true })`（随后停掉视频轨）+ `MediaStreamTrackProcessor`（`AudioData` f32-planar）读取连续 PCM。
- 包含系统全部输出（包括外部应用）；OO 0.22.4 主进程已配置 loopback 处理器，页面无需用户手势；结果 `sourceUsed:'system'`、`fallback:false`。
- 不使用 `restrictOwnAudio:true`（实测 OO 下该约束会切到 `loopbackWithoutChrome` 并把 OO 自身排除，不适合本用途）；不使用页面 WebAudio hook / AudioWorklet / ScriptProcessor（OO 播放器不在页面主世界图内；blob worklet 被 CSP 拒；ScriptProcessor 丢帧）。

### 回退与冲突

- `source:'netease'` 在 `window.channel` 不可用、`enableAudioData` 失败/超时（1.5s）等情况下自动回退系统 loopback：返回 `source:'netease'`、`sourceUsed:'system'`、`fallback:true`、`fallbackReason`（包含 honeypot 失败原因）；两者都失败时 resolve `{ available:false, error, getSnapshot(), close() }`。
- 逻辑 source 跨 FFT/PCM 统一仲裁：已有采集以逻辑 source X 运行时，新订阅请求不同 source 返回 `{ available:false, error:'audio.fft|audio.stream 正在以 X 模式采集；请使用相同 source 或等待当前订阅结束', activeSource:'X', close }`（`netease` 已回退 `system` 时请求 `system` 仍冲突）；相同 source 加入共享采集。
- 仅最后一个订阅关闭时停止后端（honeypot 发送 `enableAudioData(0)`；system 停止轨道/取消 reader）。

## API 行为（与主仓契约对齐）

- **openFFT**：`bins` 8–256（默认 64）、`fps` 1–30（默认 20）、`source` 仅 `'netease'|'system'`（其它 reject）；`onData(bins, meta)`、`onError(error)`、`onClosed(reason)`；返回 `{ available, streamId, bins, fps, source, sourceUsed, fallback, fallbackReason, sampleRate, channels, getSnapshot(), close() }`。
  - DSP 与 helper 对齐：1024 点 Hann 窗、40Hz–min(16kHz, sampleRate/2) 对数分带、每带 max 幅度、`log10(1+mag*20)/2.5` 截断到 0..1；多订阅取 max bins/max fps 共享计算，每订阅按自身 bins 平均降采样、按 fps 节流。
  - `meta`：`{ at, sentAt, receivedAt, streamId, seq, sampleRate, channels, sourceUsed, fallback, fallbackReason }`。
  - `getSnapshot()` 返回最近一帧 `{ bins, meta }` 副本（无帧/不可用为 null）。
- **openStream**：`channels` 1（mono 下混）或 2（交错，默认 1；其它 reject）、`chunkMs` 20–250（默认 40）、`source` 同上；`onData(pcm, meta)`；返回 `{ available, streamId, channels, chunkMs, format:'f32le', sampleRate, captureChannels, source, sourceUsed, fallback, fallbackReason, getSnapshot(), close() }`。
  - `pcm` 为 `Float32Array`（-1..1，单声道或交错立体声）；`frames = round(sampleRate * chunkMs / 1000)`，`meta`：`{ at, sentAt, receivedAt, streamId, seq, sampleRate, channels, frames, sourceUsed, fallback }`；`seq` 为每订阅递增块序号。
  - `getSnapshot()` 返回最近一块 `{ pcm, meta }` 副本。
- **生命周期**：`close()` 幂等并触发一次 `onClosed('plugin')`；采集错误/中断触发一次 `onError(error)` 后 `onClosed('error')`；插件卸载/禁用自动 `closeSlug`；页面 `pagehide` 自动 dispose；回调异常隔离，不打断其他订阅。
- **字段语义（OO 实现与主仓 helper 的差异）**：
  - `meta.at` 使用帧/块的**接收时间**（`Date.now()`），不是 helper 采集帧时间戳；`pts` 仅用于 honeypot 采样率估算，不直接暴露；`sentAt`/`receivedAt` 同为本机接收链路时间；
  - FFT `meta.seq` 为 capture 级 FFT 帧序号（从 1 递增，各 FFT 订阅共享同一帧序号）；PCM `meta.seq` 为订阅级块序号；
  - FFT `meta.sampleRate`/`channels` 为采集级参数（典型 48000/2）；PCM 的 `channels` 是订阅适配后的声道数、`captureChannels` 为采集声道数；
  - 不重采样；请按 `meta.sampleRate` 处理。

## 与主仓 helper 实现的差异 / 已知限制

- **不打包 helper / 无进程树 loopback**：0.2.5 不需要 `extrancm-helper.exe` 或 NAudio；`source:'netease'` 在 OO 的语义是“OO Player 自身音频”，不是 `cloudmusic.exe` 进程树，也不要求 Windows 10 build 20348+。若插件需要“除 OO 外某特定进程”的隔离，OO 0.2.5 不提供。
- **依赖 OO 内部能力**：`window.channel`、`audioplayer.enableAudioData` / `onAudioData`、内置 `pcm-honeypot` worklet 是 OO 0.22.x 内部实现，不是公开稳定插件 API；当前按 OO 0.22.3/0.22.4 验证并做能力探测，OO 升级后可能变化；不可用时自动回退 system loopback。
- **`registerCall` 覆盖语义**：`channel.registerCall('audioplayer.onAudioData', fn)` 会覆盖同名原生回调且无 unregister API；页面内只应有一个 audio service（bootstrap 已做全局单例）。当前未发现 OO 自身占用该回调；与其他使用该回调的代码不保证共存。
- **honeypot 粒度**：PCM 固定 3200 帧/块（约 66.7ms @48k）；`chunkMs` 是分块目标，实际数据到达约 15Hz，块在收到后成批补齐/发出（例如 40ms 目标在 66.7ms 内通常发出 1–2 块）；FFT 实际刷新也受此粒度限制（`fps` 配置仍按订阅 max/节流，但 honeypot 源上通常约 15Hz，无法保证 30Hz）。
- **后端范围**：honeypot 连接当前 `_backend.sourceNode`；标准媒体播放路径已验证；切换 Av3a 后端（罕见）未验证，可能需要重新 `openFFT`/`openStream`。
- **系统源**：`source:'system'` 捕获全系统输出（含外部应用，可能包含敏感/受版权保护音频）；`restrictOwnAudio` 未采用；受保护/独占流可能无法捕获；系统 loopback 在 OO 最小化/隐藏窗口下的行为未单独验证。
- **未实现**：FFT 快照/重连的自动重绑、seek/切歌检测、音效/音量后（post-effect）采集、按进程过滤、重采样、多页面音频共享（当前仅 OO 主页面）。
- **主仓依赖**：`audio.stream` 是 1.1.45 新增权限；ExtraNCM **1.1.44 管理器**不认识 `audio.stream`，安装/加载声明该权限的 v2 插件前需主仓 **1.1.45+**。0.2.5 的 `V2_EXTRA_BASELINE` 已设为 1.1.45。

## 验证

- **单测**：新增 `test/v2-audio.test.mjs` **11 条**（另有 manifest/权限/打包/基线测试更新）：DSP（440Hz/880Hz 峰值、静音、分带钳制、降采样）；honeypot 共享 FFT+PCM、多订阅与 fps 节流、快照/副本/关闭重开；mono 下混与 `chunkMs` 分块；逻辑 source 冲突与 system loopback；无 channel / enable 失败回退；loopback 错误/音轨 ended 的 onError/onClosed 与重开；`closeSlug` 隔离、回调异常隔离、pagehide/dispose；参数校验、不可用结果、默认 `deps.now`；bootstrap 权限拒绝/共享采集/禁用清理；音频运行时缺失；manifest 权限校验。
- **全量**：`npm test` **124 pass / 0 fail / 0 skipped**；`npm run check` **72 文件 0 失败**；`npm run check:links` **14 文件**；`npm run pack` 产出本版资产（见下）。
- **Open Orpheus 0.22.4 真机实测通过**（隔离 profile：`OPEN_ORPHEUS_CUSTOM_DATA_DIR=<temp>/data` + CDP 9340，adapter 0.2.5 发布 zip + 探针插件 `oo-audio-probe`，权限 `audio.fft` + `audio.stream`）：
  - 加载：`loadedPluginsAfter:['oo-audio-probe']`，`runtimeErrors:[]`，`errors:[]`；`ctx.env.frameworkVersion='0.2.5'`；`fftOpen`/`pcmOpen` available，`source:'netease'`、`sourceUsed:'netease'`、`fallback:false`、`sampleRate:48000`、`channels:2`。
  - OO 播放：FFT 95 帧、max=1；PCM 186 块、max≈0.488、rms≈0.195、每块 1920 帧（3840 floats）；`seq`/`at` 递增；MediaEngine 正常播放 `songId 1956777299`（320kbps，缓存 3,883,188 B）。
  - **只取 OO（真实外部 440Hz 同时播放）**：外部音通过 winmm `PlaySound` 循环播放，OO 暂停；`system` 源 FFT max=1、PCM max≈0.280/rms≈0.198（确认外部音在输出）；同一时段 `netease` 源 FFT 30 帧 max=0、PCM 50 块 max=0/rms=0。OO 恢复播放后 `netease` FFT max=1、PCM max≈0.483/rms≈0.211。
  - 多订阅：netease 活跃时 `fft2`（bins 16/fps 5）约每 200ms 一帧、`pcm2`（mono/20ms）`frames=960`；主 FFT/PCM 持续收到数据；跨 source 请求（system）分别返回 `audio.fft`/`audio.stream 正在以 netease 模式采集…`、`activeSource:'netease'`；system 活跃时反向请求返回 `...正在以 system 模式采集…`、`activeSource:'system'`。
  - 关闭/禁用：`close()` 后 `onClosed('plugin')`、主订阅关闭后后端停止；`disablePlugin('oo-audio-probe')` 后 `netFft:plugin`/`netPcm:plugin`、`loadedPlugins` 为空，1.5s 内计数保持 61/101 不变、`errors:[]`；无未捕获异常。
  - 日志：OO 无音频相关错误；仅见 OO 自带的 `storage.execsql web_cloud_track` no such table 启动期错误与 `audioplayer.isDeviceMute` / `setAudioStrategy` 未实现日志（与 0.2.5 音频无关）。证据：内部归档 `NextNCM-OpenOrpheus/docs/0.2.5-evidence/`。
  - 未覆盖（保留）：真实 OO 上 `window.channel` 不存在/失败的回退路径（单测覆盖）；Av3a 后端；seek/切歌；页面 reload（禁用清理已测）；OO 最小化时的 loopback；多音频设备/独占模式；完整客户端 + 真实插件页的 1.1.45 `openStream` smoke（主仓侧）。
  - 测试后清理：临时 profile 已删除；真实 OO profile 的 adapter 仍为 0.2.3；未改动安装版 ExtraNCM/helper。

## 资产

- `dist/extrancm-openorheus-0.2.5.zip` — **165,645 B / 45 files / sha256 `d228e18c9f065672f277949d935e5b7f9ac607663bf296b40dfe02e8a84c56a2`**
- `dist/extrancm-openorheus-0.2.5.zip.sha256` — 96 B（内容为上述 sha256 + 文件名）
- `dist/extrancm-openorheus-0.2.5.manifest.json` — **4,705 B / sha256 `809bb31a9e91d5aeb8feb9d80cfcd6ce4948682fd1f23d2e0304a996b78de8fb`**
- 注意：`dist/` 被 gitignore，不提交；本版资产由上述本地 pack 生成并随 GitHub Release `v0.2.5` 发布。如需重新 pack，zip 内时间戳会变化导致 hash/大小改变，需同步本文件与内部记录。

## 升级/兼容

- 旧 v2 插件：`engines.extrancm` 兼容基线从 1.1.44 提升到 1.1.45；`>=1.1.44`/`>=1.1.34` 等旧范围仍满足；`>=1.1.46` 被拒绝。
- 无音频权限的插件行为不变；此前因 `audio.fft` 权限被 blocked 的插件现在会加载，但需自行处理 OO 音频语义/限制（见上）。
- 0.2.4 发布资产与说明不变；0.2.5 依赖已发布的主仓 ExtraNCM **1.1.45**（2026-12-31，含 helper 0.6.0 / `audio.stream`）。

## 权限与安全提示

- `audio.fft`：只传输频谱（0..1 bins）；`audio.stream`：传输 Float32 PCM（原始或处理后音频，可能包含受版权/隐私保护的内容）；两者分开授权，`audio.stream` 需额外确认插件可信。
- `source:'system'` 捕获全系统输出，包含其它应用声音；`source:'netease'` 只取 OO Player 自身但仍可能播放受保护内容；不绕过 DRM/会员/受保护流（可能输出静音或不可捕获）。
- 适配器不新增 native helper/后台进程；音频采集仅发生在 OO 页面内，随插件卸载/禁用/页面关闭清理。

## 发布后

- GitHub release `v0.2.5`：isPrerelease=false / isDraft=false / latest=true；tag → `6af2402`（lightweight）；publishedAt `2026-12-31T12:35:25Z`。
- 资产：zip 165,645 B / 45 files / sha256 `d228e18c9f065672f277949d935e5b7f9ac607663bf296b40dfe02e8a84c56a2`；manifest 4,705 B / sha256 `809bb31a9e91d5aeb8feb9d80cfcd6ce4948682fd1f23d2e0304a996b78de8fb`；sha256 文件 96 B / sha256 `45791a4ef30650746a8e2dfc0a5d4872049819b3c7f9c1ec1509c8364b0defcb`；从 GitHub 下载复核一致；zip 45 文件、metadata 0.2.5、v2 baseline 1.1.45、`plugin/v2-audio.js` 与 `ctx.audio.openFFT`/`openStream` 注入标记均在包内。

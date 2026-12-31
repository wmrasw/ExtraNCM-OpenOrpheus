# Open Orpheus v2 兼容适配 · Phase 0 范围与架构

> **历史文档（Phase 0，2026-12-27）**：以下范围、阻塞项与 M1 边界是 v2 首切前的原始判断，**不是当前 0.2.x 的现行状态**。M1–M3 后续已落地（hello-v2 / ctx.theme / config.schema / config.page / events+ncm / pages+layers / ctx.menu / overlay / process / 权限 host 等）；现行支持范围以 [scope.md](scope.md) 为准，逐项证据在内部归档（`v2-*-evidence.md`）。本文保留设计理由，并就地标注已解决项。
> 现行发布 `0.3.0`（2027-01-01，启动遮罩计数含 v2、配置页 6/6 与 GitHub 仓库按钮；v2 基线保持 1.1.45；0.2.5 v2 音频 `openFFT`/`openStream`）；v2 随 0.2.0-alpha.1 首次预览、0.2.0-alpha.2 补齐 assets/config.page 等。
> 基线：Open Orpheus 0.22.4 / Electron 45.7.0 / payload 3.1.44.205670 / Windows x64；对照主仓 ExtraNCM 1.1.45、v2 API 2.0。

## 结论

- **不把主仓 `build/runtime.js` 直接注入 OO。** 采用 OO 原生的精简 v2 loader，继续走现有的 preload 桥（`__bnmCompatBridge`）；v1 路径保持原样。
- **只在现有兼容层插件内加能力。** Open Orpheus 始终只安装 `com.wmrasw.extrancm-openorheus` 一个插件（一份 `metadata.json`、一个 main/preload realm）；v2 是同一插件的新 loader，不是第二个 OO 插件。
- **v1 / v2 并行，不合流。** v1 扫描、`bootstrap-multi.js`、hijack、`window.__bnmCompat`、结果文件结构都不改；v2 使用独立的 manifest 记录、bootstrap 和 loaded 表。
- **先做 `hello-v2` 最小闭环，再做 `theme-accent`。** 两者都不需要权限。权限 host 服务现已接 `files` / `net.fetch` / `local.net` / `secrets` / `process.spawn` / `helper.overlay`；0.2.5 起页面侧支持 `audio.fft` / `audio.stream`（其余权限仍拒绝；证据见内部归档 `v2-host-permissions-evidence.md`、`v2-process-evidence.md`）。
- **Windows-only。** 不做跨平台 fallback；可以直接用 Electron / Node API 与 Windows 路径习惯，不引入跨平台抽象。

## 1. 为什么不能直接复用主仓 v2 runtime

主仓 `build/runtime.js`（181 KB）是「主仓 host + page runtime」的耦合一半，不是独立库：

1. 它需要 `window.__EXTRANCM_CONFIG__` 的 `hostUrl` / `token` / `bootId`，并直接 `fetch` 主仓 45 个 `/api/*` 端点（`/api/plugins`、`/api/plugin-source`、`/api/plugin-config`、`/api/runtime/actions` 等）；OO 现有 bootstrap 没有这些，也不是这个数据形状。
2. OO 主页面 CSP 的 `connect-src` 不含 `http://127.0.0.1`（Phase 0 当时实测 `alpha-results.json` 的 `cspMeta`：`connect-src orpheus://orpheus/style/res/ orpheus://localmusic/lyric`）。直接循环 HTTP 会被 CSP 挡；要么改 CSP（不碰 OO 本体），要么额外写 fetch/EventSource shim。
3. 它会一并启动主仓的 boot mask、DOM 面板、store/pages monitor、NCM 查询、store 轮询 等；与 OO 已有 v1 bootstrap 的全局 `betterncm`、`loadedPlugins`、cleanup tracker 冲突。
4. 它把 `ctx.env.host` 写死为 `ncm`、`frameworkVersion` 为主仓 `1.1.21`；OO 需要 `host:'open-orpheus'` 与 `adapterVersion`（spec-v2 §3）。
5. 它要做的是「完整 v2 parity」；Phase 0 当时的首要目标是先让 v2 在 OO 正常加载，不值得先背上整套 host/server/manager 兼容层。

因此：**复用主仓的纯函数/规范作为参考或拷贝（manifest 校验、排序、v2 compat guard、theme 实现），运行环境自己写。** 不做 loopback HTTP host、不把 host token 放进页面。

## 2. Phase 0 当时阻塞（源码事实；均已解除）

> 2026-12-29 注：以下 6 条是 Phase 0（2026-12-27）的源码事实，均已在 M1–M3 解除；原文与判断保留作设计背景。

- ~~OO 只接受 `manifest_version === 1`：`plugin/main.mjs` 的 `readPluginInput()`；v2 manifest 会被 `not a BetterNCM manifest v1 package` 拒绝。~~ → **已解决（M1）**：v1 扫描遇到 v2 直接跳过；新增 `readV2PluginInput()` / `v2-manifest.mjs` 独立校验与加载。
- ~~所有 v1 record 被强制 `apiVersion = 1`、`manifest_version: 1`：`plugin/bootstrap-multi.js` 的 `makePluginRecord()`。~~ → **已解决（M1）**：v2 走独立 record（`apiVersion: 2`、`manifestVersion: 2`）与 `bootstrap-v2.js`，不改 v1 record。
- ~~OO 的 manifest 读取只取第一份 `injects.Main`，没有 slug/semver/权限/slot/engine 等 v2 校验，ZIP 路径也没走 `ZIP_LIMITS`。~~ → **已解决（M1）**：`v2-validate.mjs` / `v2-semver.mjs` / `v2-slots.mjs` 校验，ZIP 走 `zip-utils.mjs` 的 `ZIP_LIMITS`。
- ~~无 per-plugin 配置存储、无 `config.schema` 默认值或配置热更新、无 `ctx.theme` 注册表；旧 `onConfig` 宿主遇到 `apiVersion === 2` 明确拒绝（这是正确行为，保留）。~~ → **已解决（M2/M3）**：config.schema 默认值/保存/`onConfigChange`、config.page、ctx.theme 已接；旧 `onConfig` 对 `apiVersion === 2` 的拒绝保留。
- ~~v1 的 `collectManifestHijackRules()` 会扫描所有 package；v2 的 `hijacks` 不能未经许可进入这条路径（M1 一律跳过并记 unsupported）。~~ → **已解决（M1）**：v1 规则收集只读 v1 扫描结果，v2 不进入；v2 `hijacks` 当前仍不支持（需 `client.hijack` 权限，该权限未开放），也不借用 v1 startup reload。
- ~~OO 结果文件 / `config-status.mjs` 只认识 v1 的 `pluginResults`，没有 `apiVersion` / v2 状态字段。~~ → **已解决（M1）**：新增独立的 `alpha-results-v2.json` 与 v2 状态字段（`v2Results`），v1 `alpha-results.json` 形状不变。

## 3. 目标架构（M1）

### 3.1 文件接缝

| 文件 | 职责 |
| --- | --- |
| `plugin/v2-manifest.mjs`（新） | `manifest_version:2` 读取/严格校验/normalize；返回 v2 record（slug/name/version/apiVersion:2/manifest/entries/injects；先仅主页面）；调用 ZIP 限制；与 v1 scanner 分离。 |
| `plugin/main.mjs` | 扫描时按 manifest_version 分流：1 走原 `readPluginInput`，2 走 v2 module；新增 `readV2Bootstrap()`；tick 在 v1 bootstrap 成功后注入 v2 bootstrap；新增 v2 启用/停用/卸载 dispatch；`collectManifestHijackRules` 忽略 v2。 |
| `plugin/bootstrap-v2.js`（新） | 页面内 v2 loader：ctx、lifecycle、cleanup、v2 compat guard、loaded 表；不修改 `bootstrap-multi.js` 的 v1 数据流。 |
| `plugin/v2-compat-guard.js`（新，移植） | v2 的 `betterncm` 词法守卫：拦 `app.exec` / native fs / host 等高风险 v1 入口，安全能力保留。 |
| `plugin/v2-config.mjs`（新） | `plugin.<slug>` 配置默认值、校验与写回；M1 先从 adapter 的 config store 读，config UI 之后做。**（未单独建该文件；配置逻辑落在 `main.mjs` / `bootstrap-v2.js`）** |
| `plugin/config-status.mjs` / `main.mjs` results | 增加 v2 的独立计数/状态；v1 `pluginCount` 字段语义不变。 |
| `scripts/pack.mjs` | 把新增 v2 文件加入 RUNTIME_FILES。 |

### 3.2 v2 页面运行时最小 ctx

- **身份/环境**：`ctx.slug`、`apiVersion: 2`、`ctx.ctx`、`ctx.manifest`、`ctx.target`、`ctx.env`（保持 OO 现有 `betterncm.env` 形状：`host:'open-orpheus'`、`frameworkVersion`=adapterVersion、`adapterVersion`）
- **生命周期**：`plugin.onLoad(ctx)`（只等待/跟踪 onLoad，3s 上限）；`onAllPluginsLoaded(ctx)`、`onConfigChange(ctx, next)`、`onUnload`/`onDisable`、`onUninstall`、`ctx.dispose(fn)`。
- **最小状态**：`ctx.storage.{get,set,remove}`（baseline，不需要 permission）、`ctx.config` 快照及 `getConfig/setConfig/saveConfig`。
- **安全**：`ctx.hasPermission(name)`；Phase 0/M1 当时只允许 `permissions: []`。2026-12-27 起已接 `files` / `net.fetch` / `local.net` / `secrets` / `process.spawn` / `helper.overlay`；0.2.5 起 `audio.fft` / `audio.stream` 放行（页面侧实现），其余权限仍 blocked（证据见内部归档 `v2-host-permissions-evidence.md`、`v2-process-evidence.md`）。
- **不提供的成员保持 absent**：插件必须 feature-detect；不要造空壳 stub 让它误以为能用。Phase 0/M1 时 `ctx.events` / `ctx.ncm` / `ctx.pages` / `ctx.layers` / `ctx.theme` 等尚不提供，后续 M1–M3 已补（见 §4）；仍未提供的成员继续缺席。

### 3.3 重要策略（Phase 0 决定）

- **`engines.extrancm`**：OO v2 loader 的兼容基线为 **ExtraNCM 1.1.45**（0.2.5 随主仓 1.1.45 的 `audio.stream` 权限与 `openStream`/共享采集契约上调；0.2.4 为 1.1.44 并随主仓 1.1.44 overlay 多 owner/page 与旧文本共存对齐；此前 0.2.0 为 1.1.34，`1.x` 语义；0.2.0 随主仓 ctx.menu 与 1.1.32–1.1.34 收口对齐上调：overlay 生命周期、ctx.menu、onClick appMode、theme 顺序、throw 重入/channel rehook），`engines.api` 对照 `2.0`，`engines.ncm` 对照 OO 实际 payload `3.1.44.205670`。`ctx.env.frameworkVersion` 仍报 adapter 版本，不把两件事混在一起；`hello-v2` / `theme-accent` 的 `>=1.0.0` 会通过。
- **权限**：Phase 0/M1 当时没有 ticket 绑定的 host 服务，所以只接受 `permissions: []`。2026-12-27 起：在既有 IPC 通道新增 v2-only ops，调用必须带 per-load random capability → slug → manifest 权限的 host 端检查；已支持 `files` / `net.fetch` / `local.net` / `secrets` / `process.spawn` / `helper.overlay`；0.2.5 起支持页面侧 `audio.fft` / `audio.stream`（`bootstrap-v2.js` 调用时校验 manifest 权限；不经过 host helper）；不是沙箱（旧 bridge 仍对页面可见）。
- **v2 guard**：必须给 v2 插件传入被遮蔽的 `betterncm` / `betterncm_native` / `betterncmFetch`；直接 `window.betterncm` 仍可绕过，文档明确这是契约不是 sandbox。
- **hijack**：M1 的 v2 manifest 若有 `hijacks`：不应用，记录 `unsupported`；不要让它走 v1 的 startup reload 路径。**现状（2026-12-29）仍不支持 v2 hijacks**：声明 `hijacks` 必须带 `client.hijack` 权限，而该权限尚未开放，插件会因不支持的权限被 blocked，不会进入 v1 路径。
- **配置**：M1 只读 config 初始值（`plugin.<slug>` 或 schema 默认）；`onConfigChange` 订阅存在；M2 已接 `config.schema` 编辑/热更新（见 §4）。
- **结果文件**：写 `alpha-results-v2.json`（或明确 `v2` 字段），保持 `alpha-results.json` v1 字段与现状快照兼容。

## 4. 分阶段范围

### M1：v2 最小闭环（`0.2.0-alpha.1` 起）

验收：

- [x] `hello-v2`（注意：0 permissions；`ctx.config` 默认值、`onLoad`、`onConfigChange`、`ctx.dispose`、DOM）在 OO 主页面加载：DOM 插入 `#ncm-hello-v2`（domAdded 1；示例无 z-index，OO 底栏会遮住，见 evidence）。
- [x] `onLoad` 异步可在 3s 内等待；`ctx.dispose` / disable / 卸载移除 DOM 与监听；重新启用再加载（控制通道实机 disable→reload→enable→unload）。
- [x] 现有 5 个 v1 插件仍 loaded5 / 同错误 / v1 results 形状不变；`hello-v2` 不影响 `window.betterncm` v1 行为。
- [ ] 非法 v2 manifest（slug/version/entry/permission/slots）被拒绝且不影响其它插件；重复 slug 有明确错误。
- [x] OO 主页面无新增 `runtimeErrors`；无 loopback HTTP、无 host token。

明确不做（M1 当时边界；后续已补 theme / events / ncm / config UI / files / net / local / secrets / process / pages / layers）：其余 permission host 服务、extra page v2 注入。

### M2：theme-accent + config.schema 最小闭环

- [x] 移植 `ctx.theme`：`registerStyle/update/remove`、`isActive()`、`onOwnerChange(fn)`；托管 style 属性与清理；v2 theme slot 单例冲突（v2 内）按主仓规则处理。
- [x] `theme-accent` 默认浅色：强调色/背景/圆角/播放栏变量生效（实机截图）；use ctx.theme update/unload 清理在 VM 通过；v1/v2 theme 冲突已按启用顺序处理（新启用者胜出，name/slug 兜底；见内部归档 `v2-theme-conflict-evidence.md`）；`enabled:false` 未单独验证。
- [x] 配置：`config.schema` 默认值、manager schema 表单/保存经控制通道触发 `ctx.config` 更新与 `onConfigChange`；见内部归档 `v2-config-hotupdate-evidence.md`。
- [x] v1 主题（例：MaterialYouTheme）与 v2 theme 同时存在：按启用顺序停旧启新（无记录 name/slug 兜底）；main overview/snapshot 反映为 loaded:false / disabled:true；见内部归档 `v2-theme-conflict-evidence.md`。

### M3 及以后（先不展开）

- [x] capability-ticket host 服务：`ctx.fs`（`plugin-data/<slug>` + 路径约束）、`ctx.http.fetch`（HTTPS 公网）、`ctx.local.fetch`、`ctx.secrets`；见内部归档 `v2-host-permissions-evidence.md`。
- [x] `process.spawn` + `ctx.process.spawn` / `kill`：manifest binaries、sha256/platform/path、cwd/env/windowsHide、per-slug 生命周期；实机 ping.exe 验证；见内部归档 `v2-process-evidence.md`。
- [x] 自定义 HTML overlay 页面窗口：`ctx.host.overlay.showPage` + handle（update/setBounds/setOpacity/setClickThrough/show/hide/close）、旧 showText 模板；main helper WebView2 parity 已实现；0.2.4 对齐主仓 1.1.44：page 多 owner（每 owner ≤4、全局 ≤8）、page 与旧文本共存（旧文本单实例）、owner 校验/精确关闭、无文本 `hide()/setClickThrough()` no-op、`update()` 无文本可创建并占用；见内部归档 `v2-overlay-window-evidence.md`。
- [x] 0.3.0：启动遮罩计数把 v2 计入总数（v1+v2 → 6，`x/6`→`6/6`，无等待）；配置页「已加载插件」聚合 v1+v2（6/6）、列出 v2 插件/错误；右上角 GitHub 仓库按钮；v2 API/权限/基线（1.1.45）不变；adapter **130 pass**；
- [x] 0.2.5：页面侧音频 `ctx.audio.openFFT` / `ctx.audio.openStream`（`plugin/v2-audio.js`）与权限 `audio.fft` / `audio.stream`——`source:'netease'` 默认通过 OO `window.channel` + Player PCM honeypot 只取 OO 自身音频（外部应用被排除；`enable` 失败/无 channel 时回退 system loopback 并如实标 `sourceUsed:'system'`/`fallback:true`），`source:'system'` 走 `getDisplayMedia` loopback + `MediaStreamTrackProcessor`；多订阅共享采集、逻辑 source 冲突、close/onError/onClosed/快照与主仓契约对齐；无 helper；依赖 OO 0.22.x 内部能力；差异/限制见 [release-notes-0.2.5.md](release-notes-0.2.5.md)。
- [ ] 其余权限：`market.sources` / `client.launch` / `client.hijack` / `exec`（`audio.fft`/`audio.stream` 已在 0.2.5 支持；0.2.4 时仍未支持 `audio.fft` / 网易云进程 loopback）。
- [x] 初版 `ctx.events` / `ctx.ncm`：用 OO 既有 v1 ncm snapshot helpers 500ms 轮询；见内部归档 `v2-events-ncm-evidence.md`。
- [x] `ctx.pages` / `ctx.layers`：移植主仓实现；OO DOM id 与 store `page:vinylPage` 兼容，主页面 current/region/watchRegion/content mount/player-content 隔离实机；见内部归档 `v2-pages-layers-evidence.md`。
- [x] `ctx.menu`：payload-only `winhelper.popupMenu` 改写（onOpen/hide/update/add/iconColor/setIconColor/onClick pc-new 监听），v2 任意插件可用；VM 与主仓 3.1.44 实机验证记录已随内部资料归档。
- [x] `ctx.assets.url`：capability loopback URL（`/v1/assets/<cap>/<path>`）；见内部归档 `v2-assets-evidence.md`。
- [x] `config.page`：OO 管理器自定义配置页（capability iframe，init/ready/save）；见内部归档 `v2-config-page-evidence.md`。
- `ctx.market` / `ctx.library` / `client.hijack` 等（`ctx.audio.openFFT`/`openStream` 已在 0.2.5 落地）。

## 5. 验证矩阵

| 层级 | M1 | M2 |
| --- | --- | --- |
| 纯逻辑 | `v2-manifest` 接受 hello-v2/theme-accent；坏 manifest 拒绝；v1 不变 | slot/theme registry 单测（移植 `theme-accent.test.mjs` 的场景） |
| 页面 VM | 用 mock ctx / 独立 VM 跑 hello-v2：load→node→dispose→re-enable | theme-accent：style→config update→owner off/on→disable→cleanup |
| adapter 集成 | `bootstrap-v2.js` 语法与 source contract；未注入 v2 时 v1 5 插件不受影响 | results/config-status 能显示 v2 条目的 apiVersion / loaded |
| 真机 OO | 现有 v1 loaded5；hello-v2 DOM 插入（domAdded1）；disable/reload 清理 | theme 默认生效；disable 恢复原生；无重复 style |

## 6. 第一刀（实现顺序）

1. `v2-manifest.mjs` + tests（只解析/校验，不接入 loader）；用 `hello-v2` 与 `theme-accent` 的 manifest 作为 fixture。
2. `bootstrap-v2.js` 最小 ctx + 独立 VM 测试；先不碰 `main.mjs` 注入。
3. 接入扫描分流、`readV2Bootstrap()`、`tick` 注入；v1 regression。
4. 真机 OO：hello-v2 可见、disable 清理；写 evidence。
5. 再开始 M2 的 `ctx.theme` 移植与 theme-accent。

## 7. 仍需验证的假设（Phase 0 记录）

> 2026-12-29 注：以下为 Phase 0 的待验证假设。`ctx.theme` 与 v1 主题注入的交互已在 M2 验证并处理，其余仍作为设计约束保留。

- 页面 fetch CSP 已确认不含 loopback；如未来改用主仓 runtime，需要 fetch/EventSource shim 的额外设计。本方案不依赖它。
- v2 `ctx.theme` 的样式是否与 OO 现有主题注入/清理互不影响，需在 M2 干净插件目录验证。
- 现有 v1 cleanup tracker 与 v2 的 `ctx.dispose` 是两套记录；不要让 v2 注册进 v1 tracker，避免双份清理或卸载误判。
- `window.__bnmCompat.*` 的 v1 控制动作仍与 v2 分支并存；v2 toggle/uninstall、主管理器 v2 行/本地 v2 安装（main `eed17a5`）与 config.schema 保存已接（内部归档 `v2-config-hotupdate-evidence.md`）。

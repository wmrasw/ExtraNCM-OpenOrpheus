# 架构基线（来自 PoC）

这是对 main 仓库 PoC 归档的简述，不是最终设计。源码在 `plugin/`。

## 组件

- `plugin/metadata.json`：Open Orpheus plugin manifest（main/preload realms）；
- `plugin/main.mjs`：main realm；找主窗口、等页面加载、注入/重新注入 bootstrap、写 `alpha-results.json` 与 `alpha.log`（`alpha-guard.json` 记录版本守卫）；
- `plugin/preload.cjs`：通过 `runtime.mainWorld.expose` 提供 `__bnmCompatBridge`；
- `plugin/plugin-manager.cjs`：plugin-manager realm，经 `runtime.mainWorld.mount("extrancmOpenOrpheus", {getStatus, runAction})` 给原生配置页供数；
- `plugin/assets/configuration/index.mjs` + `config.css`：原生配置页（只读状态 MVP）；
- `plugin/config-status.mjs`：配置页视图模型（alpha-results / alpha-guard / 文件列表）；
- `plugin/control-server.mjs`：loopback + token 的 live control channel（health / reload / plugin-enabled / open-config / restart）；descriptor 为 adapter 目录下 `control.json`（activate 写、deactivate 删）；
- `plugin/bootstrap-multi.js`：页面主世界运行时（`betterncm` API、多插件加载/生命周期、配置宿主、cleanup、依赖排序）；
- `plugin/config-host.css`：页内配置宿主样式；
- `plugin/adapter-paths.mjs`：用户插件目录/解包目录（默认 `<Open Orpheus data>/extrancm-openorheus/`，支持 `OPEN_ORPHEUS_CUSTOM_DATA_DIR`）；
- `plugin/hijack-builtins.json`：manifest hijack 的 builtin 规则数据；
- `plugin/startup-hijack-template.js`：通过 `Page.addScriptToEvaluateOnNewDocument` 在页面脚本前运行的 hijack；
- `plugin/boot-mask.js`：OO main 页面启动遮罩（`window.__OO_BOOT_MASK__`），随 startup hijack pre-document 源一起注入，bootstrap 按插件进度更新并在注入后释放；
- 历史 PoC 记录/证据：主仓库 `docs/archive/open-orpheus-bnm-compat-2026-12/`。

## Hijack 机制（PoC 结论）

1. CDP `Debugger.setScriptSource` 在当前 V8 已不可用（`setScriptSource functionality no longer available`）；
2. 改用 `Page.addScriptToEvaluateOnNewDocument` 注入 startup 脚本；
3. 用 `Object.defineProperty(webpackJsonp, "push", {get,set})` 截获 runtime 的 `t.push = d` 赋值，包装 module factory 后再调原 callback；
4. 聚合版本门后的 manifest rules：URL 前缀、replace/regex/prepend/append、builtin 展开；
5. 需要一次 reload；`getSucceededHijacks()` 返回 applied key 以通过 RNP 的检查。

## 停用/回退（M1）

- `activate()` 设 `active` gate 并监听 `did-finish-load`；`tick()` 在 `active=false` 时立即返回。
- `deactivate()` 清除 timer、移除 `did-finish-load` listener、重置状态、`unregisterBridge()`，并在曾激活时 `wc.reload()` 主页面 —— 否则重载会按旧 `injected` 再次注入。
- 停用后用 UI「启用」会重新 `activate`（含 manifest hijack 的 startup reload）并再次加载 7 插件。

## 关键假设 / 风险

- webpackJsonp 结构、chunk 哈希、`document.currentScript.src`、页面 store 等内部细节随宿主更新变化；
- M0-c 已移除 lifecycle/ui 测试钩子，插件从用户插件目录（`<data>/extrancm-openorheus/plugins/*.plugin`）加载；仍有 PoC 诊断代码和未定义的发布包；
- 两个 now-playing 替代插件（RNP、AppleNowPlaying）实测有 capture click 冲突；两者 manifest 都未声明对方（RNP 只声明 Apple-Musiclike-lyrics）——按主仓模型不作核心拦截，只在文档记录；
- 无官方关系。

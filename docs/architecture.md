# 架构基线（来自 PoC）

这是对 main 仓库 PoC 归档的简述，不是最终设计。源码在 `plugin/`。

## 组件

- `plugin/metadata.json`：Open Orpheus plugin manifest（main/preload realms）；
- `plugin/main.mjs`：main realm；找主窗口、等页面加载、注入/重新注入 bootstrap、写 `alpha-results.json` 与 `alpha.log`（`alpha-guard.json` 记录版本守卫）；
- `plugin/preload.cjs`：通过 `runtime.mainWorld.expose` 提供 `__bnmCompatBridge`；
- `plugin/bootstrap-multi.js`：页面主世界运行时（`betterncm` API、多插件加载/生命周期、配置宿主、cleanup、依赖排序）；
- `plugin/config-host.css`：页内配置宿主样式；
- `plugin/startup-hijack-template.js`：通过 `Page.addScriptToEvaluateOnNewDocument` 在页面脚本前运行的 hijack；
- 历史 PoC 记录/证据：主仓库 `docs/archive/open-orpheus-bnm-compat-2026-12/`。

## Hijack 机制（PoC 结论）

1. CDP `Debugger.setScriptSource` 在当前 V8 已不可用（`setScriptSource functionality no longer available`）；
2. 改用 `Page.addScriptToEvaluateOnNewDocument` 注入 startup 脚本；
3. 用 `Object.defineProperty(webpackJsonp, "push", {get,set})` 截获 runtime 的 `t.push = d` 赋值，包装 module factory 后再调原 callback；
4. 聚合版本门后的 manifest rules：URL 前缀、replace/regex/prepend/append、builtin 展开；
5. 需要一次 reload；`getSucceededHijacks()` 返回 applied key 以通过 RNP 的检查。

## 关键假设 / 风险

- webpackJsonp 结构、chunk 哈希、`document.currentScript.src`、页面 store 等内部细节随宿主更新变化；
- `plugin/` 仍含未清理的 fixture/PoC 测试钩子；M0 已加 version-guard 与 dev 安装脚本；真实发布包仍未定义；
- 两个 now-playing 替代插件（RNP、AppleNowPlaying）实测有 capture click 冲突；两者 manifest 都未声明对方（RNP 只声明 Apple-Musiclike-lyrics）——按主仓模型不作核心拦截，只在文档记录；
- 无官方关系。

# comment-filter 在 RNP hijack 下黑名单接口识别失败（2026-12-20）

> 环境：Windows x64 · Open Orpheus 0.22.3 / Electron 45.7.0 · payload 3.1.44.205670 · adapter 0.1.0-alpha.8 源码 + 8c8ffd4 / 本修复。

## 现象

- 启用 RNP hijack 并重启后，`NCMCommentFilter.getState()` 为 `error`，`accountId=null`，面板报 `读取黑名单不可用：无法唯一识别网易云黑名单接口；请刷新重试，仍失败时反馈适配`。
- 调用 `NCMCommentFilter.refresh()` 无效。hijack 未生效时（此前 reload）它曾是 ready。
- 实测 `captureWebpackRequire(window)` 正常（`require.m` 2156 项、`require.c` 1861 项），但 `findBlacklistBinding(require.m)` 在 0 个 factory 的 `Function.prototype.toString` 里找到 `/api/blacklist/get`。

## 根因

- `plugin/startup-hijack-template.js` 会把已 push 的每个 webpack module factory 换成薄 wrapper（`hijackModuleWrapped` 约 2150–2163 个）；wrapper 的 `Function.prototype.toString` 不再是原模块源码，只有外层探针函数体。
- `ncm-comment-filter 0.2.5` 的 `findBlacklistBinding()` 通过 `Function.prototype.toString.call(factory)` 扫描模块文本找 `/api/blacklist/get`，因此在 hijack 生效后匹配数变为 0（此前未 hijack 时是 1）。
- 这是 hijack wrapper 与插件“按源码文本找内部 API”模式的兼容冲突；不是黑名单接口本身变了。

## 修复

- `startup-hijack-template.js`：wrapper 上保留 `wrapped.__ooOriginal = orig`；并在页面上安装窄范围的 `Function.prototype.toString` 代理：仅当 `this.__ooOriginal` 存在时返回原 factory 的 `toString`，其余全部走原生实现。
- 效果：comment-filter 扫到原源码并匹配 1 个 blacklist binding，恢复 `state=ready` / `accountId=4940968469` / `blacklistSize=0`。

## 实测

- 重启（加载新 template）后：`hijackRuleApplied=1`、`__OO_HIJACK_ORIG_TOSTRING_CALLS__=4309`、`hijackModuleWrapped=2163`，`require.m` 中匹配数=1，`cf {state:ready, accountId:4940968469, blacklistSize:0}`，无 Hijack 错误。
- 再做一次普通 reload（验证 8c8ffd4 的 hijack re-arm）：`hijackRuleApplied=1`、`__OO_HIJACK_ORIG_TOSTRING_CALLS__=2153`、`hijackModuleWrapped=2162`，`cf` 仍 `ready`，errorCount=0，无 Hijack 错误。
- 测试：`npm run check` 通过；`npm test` **22 pass**（新增 hijack wrapper 保留原源码断言）。

# Open Orpheus v2 M1 首切证据：hello-v2 在主页面加载（2026-12-27，0.2.0-alpha.1）

- 仍在**同一个** Open Orpheus 插件 `com.wmrasw.extrancm-openorheus` 内；没有第二个 OO 插件、没有新 metadata / 新包。
- v1 路径保持不变；v2 走新 scanner + 新 bootstrap，独立 results `alpha-results-v2.json`。

## 已实现（M1 第一刀）

- `plugin/v2-manifest.mjs`：`manifest_version:2` ZIP 读取（`ZIP_LIMITS`）、validate/normalize、config schema 默认值、`engines`
  基线（ExtraNCM 1.1.21 / API 2.0 / 实际 OO payload）。
- `plugin/v2-validate.mjs`、`v2-semver.mjs`、`v2-slots.mjs`、`v2-launch-args.mjs`、`v2-incompatible.mjs`：从主仓 1.1.21 对应纯模块拷贝并注来源。
- `plugin/bootstrap-v2.js`：独立 v2 页面 runtime；identity/env/logger、ctx.config/getConfig/setConfig/saveConfig、ctx.storage、ctx.hasPermission、ctx.dispose、onLoad/onAllPluginsLoaded/onConfigChange/onUnload/onUninstall、最小 cleanup；
  权限仅允许 `permissions: []`（非空 → blockedError 不 eval）。
- `plugin/v2-compat-guard.js`：从主仓 `src/page/runtime/v2-compat-guard.js` 移植的 v2 词法 guard。
- `plugin/main.mjs`：v1 scanner 遇到 manifest_version2 返回 null（不报错、不进入 hijack）；新增 readV2PluginInputs / readV2Bootstrap；v1 bootstrap 成功后执行 v2 bootstrap，写 `alpha-results-v2.json` 与 `alpha-results-v2-runN.json`；无 v2 插件时清理旧 v2 results。
- `scripts/pack.mjs`：加入上述 v2 文件，仍由同一个 adapter 插件分发。

## 自动测试

- `npm test`：**57 pass / 0 fail**（加入 M2 ctx.theme 的 3 条后，全量 72 pass）（新增 10 条 v2/config-status 测试：`v2-manifest` 4、`v2-bootstrap` 2、`v2-main-wiring` 3、config-status v2 1）。
- `npm run check` / `check:links` 通过。
- test/v2-bootstrap 用真实 hello-v2 代码 + fake DOM：onLoad 后 #ncm-hello-v2 存在，config 默认文本 Hello ExtraNCM；setConfig 触发 onConfigChange 更新 text；disable 后节点移除；带 permissions 的插件 blocked 不 eval。

## 实机 OO 0.22.4（本地 dev install）

- 临时把 `hello-v2-1.0.0.plugin` 放入用户 v1 插件目录，5 个 v1 插件仍在：
  - v1 log `multi summary {pluginCount:5, loadedPlugins:[...5], runtimeErrors:[]}` —— v1 无回归。
  - `v2 plugin inputs {count:1, blocked:null}` → `v2 results written` → `v2 summary {pluginCount:1, loadedPluginsAfter:['hello-v2'], runtimeErrors:[]}`。
  - `alpha-results-v2.json`：state loaded，domAdded 1。
- 移除 hello-v2 后重启：先前的 `alpha-results-v2.json` 被清理，回到 v1-only loaded5 / runtimeErrors[]。

## M1 收口：控制通道 toggle/uninstall/status

- control server `/v1/actions/plugin-enabled` + `/v1/actions/uninstall-plugin` 现可识别 `alpha-results-v2.json` 中的 v2 slug：走 `window.__bnmCompatV2.enablePlugin/disablePlugin/uninstallPlugin`，随后按现有 reload 流程重新注入；v1 分支不变。
- 实机（本地 OO + 5 v1 + hello-v2）：
  - `plugin-enabled {slug:hello-v2,enabled:false}` → 200；重载后 `alpha-results-v2.json`：state=`disabled`, loaded=[]；v1 仍 loaded5。
  - `plugin-enabled {slug:hello-v2,enabled:true}` → 200；重载后 loaded=[hello-v2], state=`loaded`。
  - `uninstall-plugin {slug:hello-v2,keepData:false}` → 200 `{ok:true, unloaded:true, uninstallHookCount:0, removedKeys:[]}`；`window.__bnmCompatV2.uninstallPlugin` 跑 uninstall hooks/清理并移除 loaded 表。
- `configStatusSnapshot()`/`buildConfigStatus()` 增加可选 `v2` 摘要（loaded / plugins[apiVersion:2] / runtimeErrors / resultMtime）；旧 v1 `injection` 字段不变。
- 移除 fixture 并重启后：v2 results 被清理，v1-only loaded5 / runtimeErrors[]。

## 尚未做（M1 收口 / M2）

- 管理主仓已接 v2：main `eed17a5` 合并 `alpha-results-v2.json` 并允许本地 v2 `.plugin` 校验安装（manager OO 列表可显示 v2 行）；后续 config.schema 保存已接，见 [v2-config-hotupdate-evidence.md](v2-config-hotupdate-evidence.md)。
- config.schema 表单/热更新已接（[v2-config-hotupdate-evidence.md](v2-config-hotupdate-evidence.md)）；secret 字段与 config.page 仍未支持。
- extra page v2、hijacks、ctx.theme/events/ncm/pages/layers、files/net 等 host 服务未做。
- hello-v2 示例 badge 在 OO 截图上没有明显可见（示例无 z-index，疑被底部播放栏盖住；domAdded=1 证明确实插入 DOM）。M1 验收以加载与 DOM 插入为准。

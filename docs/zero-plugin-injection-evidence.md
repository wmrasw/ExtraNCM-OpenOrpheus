# 空 v1 插件目录不应阻断兼容层注入（2026-12-27）

- 现象：全新 OO 安装、v1 插件目录为空 → alpha.log 每 10s 报 `readBootstrap ... no valid BetterNCM v1 .plugin ...: []`，无 alpha-results，管理器和配置页显示「等待主页注入」/ 0/0。
- 根因：`readBootstrap` 把 `!loaded.list.length` 当致命错误；实际 0 个 v1 插件也是合法状态，启用了兼容层就应该注入框架。
- 修复：`plugin/main.mjs` 移除该 throw；`first = sortedPlugins[0] || null`，`pluginPath` 为空字符串；空列表仍执行 bootstrap-multi（pluginInputs=0）。
- 实机：临时把 `%APPDATA%\open-orpheus\extrancm-openorheus\plugins` 清空 → 重启 OO → `plugin inputs count0` → `inject start` → `injection resolved` → `multi summary {pluginCount:0, loadedPlugins:[], runtimeErrors:[]}`；`alpha-results.json` 生成。恢复5插件并重启 → loaded5。
- 回归：`test/bootstrap-compat-apis.test.mjs` 新增 zero-plugin fresh install 测试；adapter 46 pass。

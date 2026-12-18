# M0 evidence（2026-12-18）

> 本轮是在本机临时验证（测试后已清理）；不是 CI 真机验证。

## 单元

`npm test` 覆盖 `plugin/version-guard.mjs`：4 tests / 4 pass。`npm run check` 覆盖 10 个 JS/CJS/MJS 文件。

## 宿主 smoke（通过）

- 用 `node scripts/install-dev.mjs --force` 复制插件到
  `%APPDATA%\open-orpheus\plugins\com.wmrasw.extrancm-openorpheus`；
- 测试时把主仓 PoC 归档里的 4 个基线 fixture 临时复制到已安装插件的 `fixture/plugins`（**不在仓库中**）；
- 为在无人操作 Plugin Manager UI 的情况下触发宿主 activation，测试临时把 `com.wmrasw.extrancm-openorpheus` 写进 `plugins.enabled`（**仅测试用；install-dev 脚本不改 DB**）；
- 启动后：

  ```json
  {"ok": true, "actual": {"hostVersion":"0.22.3","electronVersion":"45.7.0","clientVersion":"3.1.44.205670"}, "errors":[]}
  ```

  → `alpha.log` 含 `guard:true`，`alpha-results.json` 显示 loaded 4（MaterialYouTheme / advanced-playbar / ncm-comment-filter / bnm-lifecycle-probe），runtimeErrors=[]。

## 版本守卫 fail-closed（通过）

把临时安装副本里的 `hostVersion` 期望改为 `0.22.4` 后重启：

```json
{"ok": false, "errors": ["hostVersion: expected 0.22.4, got 0.22.3"]}
```

→ `alpha.log` 有 `activation refused: unsupported environment` 与 `deactivate`；没有生成新的 `alpha-results.json`（未注入）。

## 版本来源

初始守卫用 `app.getAppPath()/versions.json` 读取客户端版本失败（该文件不存在，得到空字符串 → 正确被 fail-closed 拒绝）。修正为从 `app.getAppPath()/.vite/build/versions-*.js`（asar 内，`version:"3.1.44"` / `build:"205670"`）解析后通过。没有用恒定的 fallback 绕过守卫。

## 清理

- 关闭 Open Orpheus；`node scripts/uninstall-dev.mjs` 删除临时安装目录；
- 测试临时加的 `plugins.enabled` 行已删除（为 null）；
- 主仓 PoC 的 `fixture/plugins` 仍是 4 个基线插件。

## Plugin Manager UI（cua，2026-12-18）

- 用 cua 打开已运行的 Open Orpheus；为进入 Manage 窗口，在**临时安装副本**的 `activate()` 中加了测试用钩子：`runtime.registry.load('@main/windows/manage')` → `default()`。该钩子没有进仓库。
- Manage 窗口点「插件管理器」→「插件管理」窗口显示「ExtraNCM OpenOrpheus / wmrasw / v0.0.1 / 运行中」。运行中 2 个插件（另一个为内置更新拦截）。
- cua invoke「停用」→ 运行中 2→1、已停用 2→3；`plugins.enabled` 变为 `enabled:false,revision:4`；`alpha.log` 出现 `deactivate`。
- cua invoke「启用」→ 运行中 1→2、已停用 3→2；新 `activate`（guard true），`alpha-results.json` loaded 4；`plugins.enabled` enabled true。
- 再 invoke「停用」→ 运行中 2→1、已停用 2→3；`alpha.log` 再次 `deactivate`；state false。
- 初始 enabled 是测试前临时写入 settings row，用来启动并让测试钩子打开 Manage 窗口；随后 UI 真实完成了「停用 → 启用 → 停用」。
- 清理时发现一个此前拼写错误遗留目录 `com.wmrasw.extrancm-openorpleus`，它让 Plugin Manager 显示 1 个不可用项；已删除。
- 卸载：Plugin Manager 没有卸载按钮（官方文档称 no installer）；测后关闭 Open Orpheus，用 `uninstall-dev` 删除目录，再清除测试 settings row。

## 尚未验证

- 卸载后的宿主重启/插件管理器状态未再逐项确认；
- 禁用后的 DOM/监听清理没有逐项量化（只看到 `deactivate` 与状态翻转）；
- CI 中真机验证。

## M0-c — 用户插件目录 / 清钩子 / manifest hijack（2026-12-18）

- `node scripts/install-dev.mjs --force` 创建并报告 `C:\Users\su\AppData\Roaming\open-orpheus\extrancm-openorheus\plugins`（在 metadata id 的安装目录之外，安装/卸载插件不会碰它）。
- 把 4 个基线 `.plugin` 放入该目录，临时 settings row 启用后启动：`alpha.log` 的 `plugin inputs.directory` 为新目录，loaded 4；有 1 条已知 MaterialYou 跨域 `getImageData` SecurityError。
- 加入 `05-RefinedNowPlayingNext-3.0.2.plugin` 并重启：`hijack config {mode:'startup',manifestRules:true,rules:2}`，`hijackRuleStats` 选中 2 条、applied 1（redux-dispatch-hook）；loaded 5，runtimeErrors 0。没有 `hijack-test.json`。
- 空目录重试：移走 `.plugin` 并重启，`alpha.log` 每约 10 秒出现 `read plugin inputs/bootstrap failed ... []`，插件不退出；把 5 个文件复制回目录（不重启）后下一次 tick 读到并注入，loaded 4（MaterialYouTheme 这次报已知 SecurityError），证明不再因空目录永久放弃。
- `grep -n 'uiTest|lifecycleTest|fixture|hijack-test' plugin/main.mjs plugin/bootstrap-multi.js` 无结果；lifecycle/ui 测试块已删除，hijack 配置由 manifest 生成。
- 本轮启用仍是测试临时写 settings row（未走 UI toggle；UI toggle 证据见上一节）。
